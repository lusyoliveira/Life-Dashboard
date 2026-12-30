import api from "../../servicos/metodoApi.js";
import Unidade from "./unidadeModel.js";

export class UnidadesViewModel {
    constructor(endpoint = "unidade") {
        this.endpoint = endpoint;
        this.unidades = [];
    }

    mapear(item = {}) {
        return new Unidade(
            item.id,
            item.sigla ?? item.Sigla ?? "",
            item.descricao ?? item.Descricao ?? "",
            item.permiteFracionado ?? item.permite_fracionado ?? true,
            item.ativo ?? true
        );
    }

    async obterUnidades({ apenasAtivas = false } = {}) {
        const dados = await api.buscarDados(this.endpoint);
        if (!Array.isArray(dados)) {
            this.unidades = [];
            return this.unidades;
        }

        this.unidades = dados
            .map((item) => this.mapear(item))
            .filter((u) => u.Descricao && (!apenasAtivas || u.Ativo))
            .sort((a, b) => a.Descricao.localeCompare(b.Descricao, "pt-BR", { sensitivity: "base" }));

        return this.unidades;
    }

    async obterUnidadePorID(id) {
        const item = await api.buscarDadosPorId(id, this.endpoint);
        if (!item || !item.id) return null;
        return this.mapear(item);
    }

    async salvarUnidade(dados) {
        const sigla = String(dados.sigla ?? dados.Sigla ?? "").trim().slice(0, 3);
        const descricao = String(dados.descricao ?? dados.Descricao ?? "").trim().slice(0, 60);
        if (!sigla) throw new Error("Informe a sigla da unidade (até 3 caracteres).");
        if (!descricao) throw new Error("Informe a descrição da unidade.");

        const payload = {
            id: dados.id || undefined,
            sigla,
            descricao,
            permiteFracionado: Boolean(dados.permiteFracionado ?? true),
            ativo: dados.ativo !== false
        };

        if (dados.id) {
            await api.atualizarDados(payload, this.endpoint);
        } else {
            delete payload.id;
            await api.salvarDados(payload, this.endpoint);
        }

        return this.obterUnidades();
    }

    async excluirUnidade(id) {
        await api.excluirDados(id, this.endpoint);
        return this.obterUnidades();
    }
}
