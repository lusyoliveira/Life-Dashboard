import api, { urlBase } from "../../servicos/metodoApi.js";
import Contato from "./contatoModel.js";
import { ehAniversarioNoDia, obterNomeCompleto } from "./contatosUI.js";

export class ContatosViewModel {
    constructor(endpoint = "contatos") {
        this.endpoint = endpoint;
        this.contatos = [];
    }

    async obterContatos() {
        const resposta = await api.buscarDados(this.endpoint);
        const lista = Array.isArray(resposta)
            ? resposta
            : Array.isArray(resposta?.dados)
            ? resposta.dados
            : Array.isArray(resposta?.contatos)
            ? resposta.contatos
            : [];

        this.contatos = lista
            .map((item) => new Contato(item))
            .sort((a, b) =>
                obterNomeCompleto(a).localeCompare(obterNomeCompleto(b), "pt-BR", {
                    sensitivity: "base"
                })
            );
        return this.contatos;
    }

    async obterContatoPorId(id) {
        const resposta = await api.buscarDadosPorId(id, this.endpoint);
        if (!resposta || resposta.error) return null;
        return new Contato(resposta);
    }

    async salvarContato(dadosContato) {
        const modelo = dadosContato instanceof Contato ? dadosContato : new Contato(dadosContato);
        const payload = modelo.toPayload();
        let salvo;

        if (payload.id) {
            salvo = await api.atualizarDados(payload, this.endpoint);
        } else {
            salvo = await api.salvarDados(payload, this.endpoint);
        }

        // Controller.js do API-Life-Dashboard retorna:
        // - POST: { message: "...", registro: { ... } }
        // - PUT:  { message: "..." }
        const registro = salvo?.registro || salvo?.data || (salvo?.id ? salvo : null);
        const contatoFinal = registro
            ? new Contato(registro)
            : new Contato({ ...payload, id: payload.id ?? null });

        await this.obterContatos();
        return contatoFinal;
    }

    async importarContatos(listaContatos, { ignorarDuplicados = true } = {}) {
        const payloads = listaContatos
            .map((item) => new Contato(item).toPayload())
            .filter((p) => p.nome || p.sobrenome || p.email || p.telefone);

        // Tenta endpoint em lote apenas se o backend suportar (no API-Life-Dashboard padrão não existe /importar)
        let usarFallbackIndividual = false;
        try {
            const response = await fetch(`${urlBase}/${this.endpoint}/importar`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contatos: payloads,
                    ignorarDuplicados
                })
            });

            if (response.ok) {
                const resultado = await response.json();
                await this.obterContatos();
                return {
                    importados: Number(resultado.importados) || 0,
                    ignorados: Number(resultado.ignorados) || 0,
                    falhas: 0,
                    erros: []
                };
            }

            if (response.status === 404 || response.status === 405) {
                usarFallbackIndividual = true;
            } else {
                const texto = await response.text().catch(() => "");
                throw new Error(texto || `Falha no servidor (${response.status})`);
            }
        } catch (erro) {
            if (!usarFallbackIndividual) {
                usarFallbackIndividual = true;
            }
        }

        // Importa via POST /:endpoint um por um (compatível com API-Life-Dashboard)
        await this.obterContatos();
        const existentes = [...this.contatos];
        let importados = 0;
        let ignorados = 0;
        const erros = [];

        for (const payload of payloads) {
            if (ignorarDuplicados) {
                const nomeNovo = `${payload.nome || ""} ${payload.sobrenome || ""}`.trim().toLowerCase();
                const emailNovo = String(payload.email || "").trim().toLowerCase();

                const duplicado = existentes.some((c) => {
                    const nomeExist = `${c.nome || ""} ${c.sobrenome || ""}`.trim().toLowerCase();
                    const emailExist = String(c.email || "").trim().toLowerCase();
                    if (emailNovo && emailExist && emailNovo === emailExist) return true;
                    if (nomeNovo && nomeExist && nomeNovo === nomeExist) return true;
                    return false;
                });

                if (duplicado) {
                    ignorados++;
                    continue;
                }
            }

            try {
                const salvo = await api.salvarDados(payload, this.endpoint);
                const registro = salvo?.registro || salvo?.data || (salvo?.id ? salvo : null);
                existentes.push(new Contato(registro || payload));
                importados++;
            } catch (erroItem) {
                erros.push(`${payload.nome || payload.email || "Contato"}: ${erroItem.message}`);
            }
        }

        await this.obterContatos();
        return {
            importados,
            ignorados,
            falhas: erros.length,
            erros
        };
    }

    async excluirContato(id) {
        await api.excluirDados(id, this.endpoint);
        return this.obterContatos();
    }

    filtrarContatos({ termo = "", grupo = "todos", somenteFavoritos = false } = {}) {
        const q = String(termo || "").trim().toLowerCase();

        return this.contatos.filter((contato) => {
            if (somenteFavoritos && !contato.favorito) return false;
            if (grupo && grupo !== "todos" && contato.grupo !== grupo) return false;

            if (!q) return true;

            const alvo = [
                contato.nome,
                contato.sobrenome,
                contato.apelido,
                contato.email,
                contato.telefone,
                contato.telefoneSecundario,
                contato.empresa,
                contato.cargo,
                contato.grupo,
                contato.cidade
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return alvo.includes(q);
        });
    }

    obterAniversariantesDoDia(dia, mesZeroBased, ano) {
        return this.contatos.filter((contato) =>
            ehAniversarioNoDia(contato.dataNascimento, dia, mesZeroBased, ano)
        );
    }
}
