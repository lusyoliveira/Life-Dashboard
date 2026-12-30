import api from "../../servicos/metodoApi.js";
import Grupo from "./grupoModel.js";
import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

export class GrupoViewModel {
    constructor(endpoint = "grupos") {
        this.endpoint = endpoint;
        this.grupos = [];
    }

    mapearGrupo(item = {}) {
        return new Grupo(
            item.id,
            item.nome ?? item.Nome ?? item.descricao ?? item.Descricao ?? "",
            item.tipo ?? item.Tipo ?? "",
            item.cor ?? item.Cor ?? COR_PADRAO,
            item.icone ?? item.Icone ?? ICONE_PADRAO
        );
    }

    async obterGrupos(tipo = "") {
        const dados = await api.buscarDados(this.endpoint);
        if (!Array.isArray(dados)) {
            this.grupos = [];
            return this.grupos;
        }

        const tipoNormalizado = String(tipo || "").trim().toLowerCase();
        this.grupos = dados
            .filter((item) => {
                if (!tipoNormalizado) return true;
                const tipoItem = String(item.tipo ?? item.Tipo ?? "").trim().toLowerCase();
                // Permite registros com tipo "Geral" em todos os módulos e registros legados sem tipo em Tarefas
                if (tipoItem === "geral") return true;
                if (!tipoItem) return tipoNormalizado === "tarefas";
                return tipoItem === tipoNormalizado;
            })
            .map((item) => this.mapearGrupo(item))
            .filter((g) => g.Nome)
            .sort((a, b) => a.Nome.localeCompare(b.Nome, "pt-BR", { sensitivity: "base" }));

        return this.grupos;
    }

    async obterGrupoPorID(grupoId) {
        const item = await api.buscarDadosPorId(grupoId, this.endpoint);
        if (!item || !item.id) return null;
        return this.mapearGrupo(item);
    }

    async salvarGrupo(grupo, tipoFiltro = null) {
        const tipo = String(grupo.Tipo ?? grupo.tipo ?? tipoFiltro ?? "Geral").trim() || "Geral";
        const payload = {
            id: grupo.id || undefined,
            nome: String(grupo.nome ?? grupo.Nome ?? grupo.descricao ?? grupo.Descricao ?? "").trim(),
            cor: normalizarCor(grupo.cor ?? grupo.Cor ?? COR_PADRAO),
            icone: normalizarIcone(grupo.icone ?? grupo.Icone ?? ICONE_PADRAO),
            tipo
        };

        if (!payload.nome) {
            throw new Error("Informe o nome do grupo.");
        }

        if (grupo.id) {
            await api.atualizarDados(payload, this.endpoint);
        } else {
            delete payload.id;
            await api.salvarDados(payload, this.endpoint);
        }

        return this.obterGrupos(tipoFiltro !== null ? tipoFiltro : tipo);
    }

    async excluirGrupo(id, tipo = "") {
        await api.excluirDados(id, this.endpoint);
        return this.obterGrupos(tipo);
    }
}
