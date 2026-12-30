import api from "../../servicos/metodoApi.js";
import DiarioEntrada, { gerarSlug } from "./diarioModel.js";
import { EtiquetasViewModel } from "../etiquetas/EtiquetasViewModel.js";

function ordenarEntradas(lista) {
    return [...lista].sort((a, b) => {
        const dataA = String(a.dataOcorrido || "").slice(0, 10);
        const dataB = String(b.dataOcorrido || "").slice(0, 10);
        if (dataA !== dataB) return dataB.localeCompare(dataA);
        const criacaoA = String(a.dataCriacao || "");
        const criacaoB = String(b.dataCriacao || "");
        if (criacaoA !== criacaoB) return criacaoB.localeCompare(criacaoA);
        return Number(b.id) - Number(a.id);
    });
}

export class DiarioViewModel {
    constructor(endpoint = "diario") {
        this.endpoint = endpoint;
        this.etiquetasVM = new EtiquetasViewModel();
        this.entradas = [];
        this.etiquetas = [];
        this.etiquetasCatalogo = [];
        this.arquivo = [];
    }

    async obterEtiquetas() {
        try {
            this.etiquetasCatalogo = await this.etiquetasVM.obterEtiquetas();
        } catch {
            this.etiquetasCatalogo = [];
        }
        return this.etiquetasCatalogo;
    }

    async salvarEtiqueta(dados) {
        const salvo = await this.etiquetasVM.salvarEtiqueta(dados);
        await this.obterEntradas();
        return salvo;
    }

    async excluirEtiqueta(id) {
        await this.etiquetasVM.excluirEtiqueta(id);
        await this.obterEntradas();
    }

    async obterEntradas() {
        const [resposta] = await Promise.all([
            api.buscarDados(this.endpoint),
            this.obterEtiquetas()
        ]);
        const lista = Array.isArray(resposta) ? resposta : [];
        this.entradas = ordenarEntradas(lista.map((item) => new DiarioEntrada(item)));
        this.recalcularMetadadosLocais();
        return this.entradas;
    }

    async obterEntradaPorId(id) {
        const resposta = await api.buscarDadosPorId(id, this.endpoint);
        if (!resposta || resposta.error) return null;
        return new DiarioEntrada(resposta);
    }

    recalcularMetadadosLocais() {
        const mapaEtiquetas = new Map();
        const mapaArquivo = new Map();

        const catalogoPorSlug = new Map();
        (this.etiquetasCatalogo || []).forEach((cat) => {
            const slug = cat.Slug || gerarSlug(cat.Nome);
            if (!slug) return;
            catalogoPorSlug.set(slug, cat);
            mapaEtiquetas.set(slug, {
                id: cat.id ?? null,
                nome: cat.Nome,
                slug,
                cor: cat.Cor ?? null,
                icone: cat.Icone ?? null,
                quantidade: 0
            });
        });

        this.entradas.forEach((entrada) => {
            const tagsUnicas = new Set();
            (entrada.etiquetas || []).forEach((tag) => {
                const slug = tag.slug || gerarSlug(tag.nome);
                if (!slug) return;
                const cat = catalogoPorSlug.get(slug);
                if (cat) {
                    tag.id = tag.id ?? cat.id ?? null;
                    tag.cor = cat.Cor ?? tag.cor ?? null;
                    tag.icone = cat.Icone ?? tag.icone ?? null;
                }
                if (tagsUnicas.has(slug)) return;
                tagsUnicas.add(slug);

                if (!mapaEtiquetas.has(slug)) {
                    mapaEtiquetas.set(slug, {
                        id: tag.id ?? null,
                        nome: tag.nome,
                        slug,
                        cor: tag.cor ?? null,
                        icone: tag.icone ?? null,
                        quantidade: 0
                    });
                }
                mapaEtiquetas.get(slug).quantidade++;
            });

            const match = String(entrada.dataOcorrido || "").match(/^(\d{4})-(\d{2})/);
            if (match) {
                const ano = Number(match[1]);
                const mes = Number(match[2]);
                const chave = `${ano}-${String(mes).padStart(2, "0")}`;
                if (!mapaArquivo.has(chave)) {
                    mapaArquivo.set(chave, { ano, mes, chave, quantidade: 0 });
                }
                mapaArquivo.get(chave).quantidade++;
            }
        });

        this.etiquetas = Array.from(mapaEtiquetas.values()).sort((a, b) => {
            if (b.quantidade !== a.quantidade) return b.quantidade - a.quantidade;
            return a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" });
        });

        this.arquivo = Array.from(mapaArquivo.values()).sort((a, b) => {
            if (b.ano !== a.ano) return b.ano - a.ano;
            return b.mes - a.mes;
        });
    }

    async salvarEntrada(dadosEntrada) {
        const modelo =
            dadosEntrada instanceof DiarioEntrada ? dadosEntrada : new DiarioEntrada(dadosEntrada);
        const payload = modelo.toPayload();

        if (!payload.titulo) {
            throw new Error("Informe o título da entrada.");
        }
        if (!payload.dataOcorrido) {
            throw new Error("Informe a data do ocorrido.");
        }
        if (!payload.conteudo) {
            throw new Error("Escreva o texto do diário.");
        }

        let salvo;
        if (payload.id !== undefined && payload.id !== null && payload.id !== "") {
            salvo = await api.atualizarDados(payload, this.endpoint);
        } else {
            salvo = await api.salvarDados(payload, this.endpoint);
        }

        await this.obterEntradas();
        const registro = salvo?.registro || (salvo?.id ? salvo : null);
        return registro ? new DiarioEntrada(registro) : null;
    }

    async removerEntrada(id) {
        await api.excluirDados(id, this.endpoint);
        await this.obterEntradas();
    }

    obterUltimaEntrada() {
        return this.entradas[0] || null;
    }

    filtrarEntradas({ etiqueta = "", ano = null, mes = null, busca = "" } = {}) {
        const slugFiltro = etiqueta ? gerarSlug(etiqueta) : "";
        const termo = String(busca || "").trim().toLowerCase();

        return this.entradas.filter((entrada) => {
            if (slugFiltro) {
                const possuiTag = (entrada.etiquetas || []).some(
                    (tag) => (tag.slug || gerarSlug(tag.nome)) === slugFiltro
                );
                if (!possuiTag) return false;
            }

            if (ano && mes) {
                const prefixo = `${Number(ano)}-${String(Number(mes)).padStart(2, "0")}`;
                if (!String(entrada.dataOcorrido || "").startsWith(prefixo)) return false;
            }

            if (termo) {
                const textoEtiquetas = (entrada.etiquetas || []).map((t) => t.nome).join(" ");
                const alvo = `${entrada.titulo} ${entrada.conteudo} ${textoEtiquetas}`.toLowerCase();
                if (!alvo.includes(termo)) return false;
            }

            return true;
        });
    }
}