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

        await this.obterContatos();
        return new Contato(salvo || payload);
    }

    async importarContatos(listaContatos, { ignorarDuplicados = true } = {}) {
        const payloads = listaContatos
            .map((item) => new Contato(item).toPayload())
            .filter((p) => p.nome || p.sobrenome || p.email || p.telefone);

        // Tenta endpoint em lote usando urlBase configurado em metodoApi.js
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

            // Se o backend externo não possuir rota /importar (404/405), segue para fallback individual
            if (response.status !== 404 && response.status !== 405) {
                const texto = await response.text().catch(() => "");
                throw new Error(texto || `Falha no servidor (${response.status})`);
            }
        } catch (erro) {
            // Se falhou por rede ou CORS, deixa propagar apenas se não for ausência de rota em lote
            if (erro && !/404|405/.test(String(erro.message || ""))) {
                console.warn("Endpoint em lote indisponível, importando individualmente:", erro.message);
            }
        }

        // Fallback universal: importa via POST /:endpoint um por um (compatível com qualquer API REST)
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
                existentes.push(new Contato(salvo || payload));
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
