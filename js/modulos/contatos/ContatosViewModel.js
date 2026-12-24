import api from "../../servicos/metodoApi.js";
import Contato from "./contatoModel.js";
import { ehAniversarioNoDia, obterNomeCompleto } from "./contatosUI.js";

export class ContatosViewModel {
    constructor(endpoint = "contatos") {
        this.endpoint = endpoint;
        this.contatos = [];
    }

    async obterContatos() {
        const resposta = await api.buscarDados(this.endpoint);
        const lista = Array.isArray(resposta) ? resposta : [];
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
        return new Contato(salvo);
    }

    async importarContatos(listaContatos, { ignorarDuplicados = true } = {}) {
        const response = await fetch(`/api/${this.endpoint}/importar`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contatos: listaContatos,
                ignorarDuplicados
            })
        });

        if (!response.ok) {
            const texto = await response.text();
            throw new Error(texto || "Erro ao importar contatos.");
        }

        const resultado = await response.json();
        await this.obterContatos();
        return resultado;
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
