import api from "../../servicos/metodoApi.js";
import Contato from "./contatoModel.js";
import { GrupoViewModel } from "../grupos/GruposViewModel.js";
import { ehAniversarioNoDia, obterNomeCompleto } from "./contatosUI.js";

function extrairErroResposta(resposta) {
    if (!resposta || typeof resposta !== "object") {
        return null;
    }

    if (Array.isArray(resposta.errors) && resposta.errors.length > 0) {
        return resposta.errors
            .map((e) => e?.message || e?.msg || String(e))
            .filter(Boolean)
            .join(" · ");
    }

    if (resposta.error || resposta.erro) {
        return String(resposta.error || resposta.erro);
    }

    if (
        resposta.message &&
        !resposta.registro &&
        !resposta.id &&
        /erro|obrigatóri|inválid|não encontrado|falha|branco/i.test(String(resposta.message))
    ) {
        return String(resposta.message);
    }

    return null;
}

export class ContatosViewModel {
    constructor(endpoint = "contatos", endpointGrupos = "grupos") {
        this.endpoint = endpoint;
        this.grupoVM = new GrupoViewModel(endpointGrupos);
        this.contatos = [];
        this.grupos = [];
    }

    async obterGrupos() {
        try {
            this.grupos = await this.grupoVM.obterGrupos("Contatos");
        } catch (erro) {
            console.error("Erro ao obter grupos de contatos:", erro);
            this.grupos = [];
        }
        return this.grupos;
    }

    async salvarGrupo(dadosGrupo) {
        this.grupos = await this.grupoVM.salvarGrupo(
            {
                ...dadosGrupo,
                tipo: dadosGrupo.tipo || dadosGrupo.Tipo || "Contatos"
            },
            "Contatos"
        );
        this.enriquecerContatos();
        return this.grupos;
    }

    async excluirGrupo(id) {
        this.grupos = await this.grupoVM.excluirGrupo(id, "Contatos");
        await this.obterContatos();
        return this.grupos;
    }

    obterGrupoDoContato(contato) {
        if (!contato) return null;
        if (contato.grupoId !== null && contato.grupoId !== undefined && contato.grupoId !== "") {
            const porId = this.grupos.find((g) => String(g.id) === String(contato.grupoId));
            if (porId) return porId;
        }
        const nomeGrupo = String(contato.grupo || "").trim().toLowerCase();
        if (nomeGrupo) {
            const porNome = this.grupos.find((g) => String(g.Nome || "").trim().toLowerCase() === nomeGrupo);
            if (porNome) return porNome;
        }
        return null;
    }

    enriquecerContatos() {
        this.contatos.forEach((c) => {
            const grupoObj = this.obterGrupoDoContato(c);
            if (grupoObj) {
                c.grupoId = grupoObj.id;
                c.grupo = grupoObj.Nome;
                c.grupoCor = grupoObj.Cor;
                c.grupoIcone = grupoObj.Icone;
            }
        });
    }

    async obterContatos() {
        if (!this.grupos.length) {
            await this.obterGrupos();
        }
        const resposta = await api.buscarDados(this.endpoint);
        const lista = Array.isArray(resposta) ? resposta : [];

        this.contatos = lista
            .map((item) => new Contato(item))
            .sort((a, b) =>
                obterNomeCompleto(a).localeCompare(obterNomeCompleto(b), "pt-BR", {
                    sensitivity: "base"
                })
            );
        this.enriquecerContatos();
        return this.contatos;
    }

    async obterContatoPorId(id) {
        const resposta = await api.buscarDadosPorId(id, this.endpoint);
        if (!resposta || resposta.error) return null;
        const contato = new Contato(resposta);
        const grupoObj = this.obterGrupoDoContato(contato);
        if (grupoObj) {
            contato.grupoId = grupoObj.id;
            contato.grupo = grupoObj.Nome;
            contato.grupoCor = grupoObj.Cor;
            contato.grupoIcone = grupoObj.Icone;
        }
        return contato;
    }

    async salvarContato(dadosContato) {
        const modelo = dadosContato instanceof Contato ? dadosContato : new Contato(dadosContato);
        const payload = modelo.toPayload();
        let salvo;

        if (payload.id) {
            salvo = await api.atualizarDados(payload, this.endpoint);
        } else {
            salvo = await api.salvarDados(payload, this.endpoint);
            const erro = extrairErroResposta(salvo);
            if (erro) {
                throw new Error(erro);
            }
        }

        // Controller.js do API-Life-Dashboard retorna:
        // - POST: { message: "...", registro: { ... } }
        // - PUT:  { message: "..." }
        const registro = salvo?.registro || (salvo?.id ? salvo : null);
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
                const erro = extrairErroResposta(salvo);
                if (erro) {
                    erros.push(`${payload.nome || payload.email || "Contato"}: ${erro}`);
                    continue;
                }

                const registro = salvo?.registro || (salvo?.id ? salvo : null);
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
            if (grupo && grupo !== "todos") {
                if (grupo === "sem-grupo") {
                    const temGrupoId = contato.grupoId !== null && contato.grupoId !== undefined && contato.grupoId !== "";
                    const temGrupoNome = Boolean(String(contato.grupo || "").trim());
                    if (temGrupoId || temGrupoNome) return false;
                } else if (String(grupo).startsWith("legacy:")) {
                    const nomeLegado = String(grupo).slice(7).trim().toLowerCase();
                    if (String(contato.grupo || "").trim().toLowerCase() !== nomeLegado) return false;
                } else {
                    const grupoObj = this.obterGrupoDoContato(contato);
                    const idEfetivo = grupoObj?.id ?? contato.grupoId;
                    const bateuId = idEfetivo !== null && idEfetivo !== undefined && String(idEfetivo) === String(grupo);
                    const bateuNome = String(contato.grupo || "").trim().toLowerCase() === String(grupo).trim().toLowerCase();
                    if (!bateuId && !bateuNome) return false;
                }
            }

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
