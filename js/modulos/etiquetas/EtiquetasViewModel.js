import api from "../../servicos/metodoApi.js";
import Etiqueta from "./etiquetaModel.js";
import { COR_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

export class EtiquetasViewModel {
    constructor(endpoint = "etiquetas") {
        this.endpoint = endpoint;
        this.etiquetas = [];
    }

    mapear(item = {}) {
        return new Etiqueta(
            item.id,
            item.nome ?? item.Nome ?? "",
            item.slug ?? "",
            item.tipo ?? item.Tipo ?? "Diario",
            item.cor ?? item.Cor ?? COR_PADRAO,
            item.icone ?? item.Icone ?? "bi-tag"
        );
    }

    async obterEtiquetas(tipo = "") {
        try {
            const resposta = await api.buscarDados(this.endpoint);
            const lista = Array.isArray(resposta) ? resposta : [];
            const tipoNorm = String(tipo || "").trim().toLowerCase();
            this.etiquetas = lista
                .filter((item) => !tipoNorm || String(item.tipo ?? item.Tipo ?? "Diario").trim().toLowerCase() === tipoNorm)
                .map((item) => this.mapear(item))
                .filter((e) => e.Nome)
                .sort((a, b) => a.Nome.localeCompare(b.Nome, "pt-BR", { sensitivity: "base" }));
        } catch (erro) {
            console.error("Erro ao obter etiquetas:", erro);
            this.etiquetas = [];
        }
        return this.etiquetas;
    }

    async salvarEtiqueta(dados) {
        const nome = String(dados.nome ?? dados.Nome ?? "").trim();
        if (!nome) throw new Error("Informe o nome da etiqueta.");

        const payload = {
            id: dados.id || undefined,
            nome,
            tipo: String(dados.tipo ?? dados.Tipo ?? "Diario").trim() || "Diario",
            cor: normalizarCor(dados.cor ?? dados.Cor ?? COR_PADRAO),
            icone: normalizarIcone(dados.icone ?? dados.Icone ?? "bi-tag", "bi-tag")
        };

        if (dados.id) {
            await api.atualizarDados(payload, this.endpoint);
        } else {
            delete payload.id;
            await api.salvarDados(payload, this.endpoint);
        }

        return this.obterEtiquetas(payload.tipo);
    }

    async excluirEtiqueta(id, tipo = "") {
        await api.excluirDados(id, this.endpoint);
        return this.obterEtiquetas(tipo);
    }
}
