import api from "../../servicos/metodoApi.js";
import Tarefa from "./tarefasModel.js";
import { obterInfoPrioridade } from "./tarefasUI.js";
import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

function normalizarGrupo(item = {}) {
    const idBruto = item.id ?? item._id ?? null;
    return {
        id: idBruto === null || idBruto === undefined ? null : (Number.isNaN(Number(idBruto)) ? idBruto : Number(idBruto)),
        nome: String(item.nome ?? item.Nome ?? item.descricao ?? "").trim(),
        tipo: String(item.tipo ?? item.Tipo ?? "").trim(),
        cor: normalizarCor(item.cor ?? item.Cor ?? COR_PADRAO),
        icone: normalizarIcone(item.icone ?? item.Icone ?? ICONE_PADRAO)
    };
}

export class TarefasViewModel {
    constructor(endpoint = "tarefas", endpointGrupos = "grupos") {
        this.endpoint = endpoint;
        this.endpointGrupos = endpointGrupos;
        this.tarefas = [];
        this.grupos = [];
    }

    async obterGrupos() {
        try {
            const resposta = await api.buscarDados(this.endpointGrupos);
            const lista = Array.isArray(resposta) ? resposta : [];
            this.grupos = lista
                .map(normalizarGrupo)
                .filter((g) => {
                    if (!g.nome) return false;
                    const tipoNorm = g.tipo.toLowerCase();
                    return !tipoNorm || tipoNorm === "geral" || tipoNorm === "tarefas" || tipoNorm === "tarefa";
                })
                .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
        } catch (erro) {
            console.error("Erro ao obter grupos de tarefas:", erro);
            this.grupos = [];
        }
        return this.grupos;
    }

    async salvarGrupo(dadosGrupo) {
        const payload = {
            ...(dadosGrupo.id ? { id: Number(dadosGrupo.id) } : {}),
            nome: String(dadosGrupo.nome || "").trim(),
            tipo: String(dadosGrupo.tipo || "Tarefas").trim() || "Tarefas",
            cor: String(dadosGrupo.cor || "#1d52a8").trim() || "#1d52a8",
            icone: String(dadosGrupo.icone || "bi-folder2").trim() || "bi-folder2"
        };

        if (!payload.nome) {
            throw new Error("Informe o nome do grupo.");
        }

        let salvo;
        if (payload.id) {
            salvo = await api.atualizarDados(payload, this.endpointGrupos);
        } else {
            salvo = await api.salvarDados(payload, this.endpointGrupos);
        }

        await this.obterGrupos();
        const registro = salvo?.registro || (salvo?.id ? salvo : null);
        return registro ? normalizarGrupo(registro) : normalizarGrupo(payload);
    }

    async excluirGrupo(id) {
        await api.excluirDados(id, this.endpointGrupos);
        await this.obterGrupos();
        await this.obterTarefas();
        return this.grupos;
    }

    async obterTarefas() {
        const resposta = await api.buscarDados(this.endpoint);
        const lista = Array.isArray(resposta) ? resposta : [];
        this.tarefas = lista.map((item) => new Tarefa(item));
        return this.tarefas;
    }

    async obterTarefaPorID(tarefaId) {
        const resposta = await api.buscarDadosPorId(tarefaId, this.endpoint);
        if (!resposta || resposta.error) {
            return null;
        }
        return new Tarefa(resposta);
    }

    async salvarTarefa(dadosTarefa) {
        const modelo = dadosTarefa instanceof Tarefa ? dadosTarefa : new Tarefa(dadosTarefa);
        const payload = modelo.toPayload();

        if (!payload.tarefa) {
            throw new Error("É necessário inserir a descrição da tarefa.");
        }

        let salvo;
        if (payload.id !== undefined && payload.id !== null && payload.id !== "") {
            salvo = await api.atualizarDados(payload, this.endpoint);
        } else {
            salvo = await api.salvarDados(payload, this.endpoint);
        }

        const registro = salvo?.registro || (salvo?.id ? salvo : null);
        const final = registro ? new Tarefa(registro) : new Tarefa({ ...payload, id: payload.id ?? null });
        await this.obterTarefas();
        return final;
    }

    async marcarTarefa(tarefaOuId, feito) {
        const tarefaBase =
            typeof tarefaOuId === "object" && tarefaOuId !== null
                ? new Tarefa(tarefaOuId)
                : this.tarefas.find((t) => String(t.id) === String(tarefaOuId));

        if (!tarefaBase || tarefaBase.id === null || tarefaBase.id === undefined) {
            throw new Error("É necessário definir uma tarefa válida.");
        }

        const novoFeito = feito === undefined ? !tarefaBase.feito : Boolean(feito);
        const novoProgresso = novoFeito ? 100 : (tarefaBase.progresso >= 100 ? 0 : tarefaBase.progresso);

        const atualizado = new Tarefa({
            ...tarefaBase,
            feito: novoFeito,
            progresso: novoProgresso
        });

        await api.atualizarDados(atualizado.toPayload(), this.endpoint);
        return this.obterTarefas();
    }

    async excluirTarefa(id) {
        await api.excluirDados(id, this.endpoint);
        return this.obterTarefas();
    }

    obterNomeGrupo(grupoId) {
        if (grupoId === null || grupoId === undefined || grupoId === "") {
            return "Sem grupo";
        }
        const grupo = this.grupos.find((g) => String(g.id) === String(grupoId));
        return grupo ? grupo.nome : "Sem grupo";
    }

    filtrarTarefas({
        grupoFiltro = "todas",
        termo = "",
        status = "todas",
        prioridade = "todas",
        ordenacao = "prioridade"
    } = {}) {
        const q = String(termo || "").trim().toLowerCase();

        const filtradas = this.tarefas.filter((t) => {
            if (grupoFiltro === "sem-grupo") {
                if (t.grupoId !== null && t.grupoId !== undefined && t.grupoId !== "") return false;
            } else if (grupoFiltro !== "todas") {
                if (String(t.grupoId) !== String(grupoFiltro)) return false;
            }

            if (status === "pendentes" && t.feito) return false;
            if (status === "concluidas" && !t.feito) return false;

            if (prioridade && prioridade !== "todas" && t.prioridade !== prioridade) return false;

            if (!q) return true;
            const textoAlvo = [
                t.tarefa,
                t.notas,
                this.obterNomeGrupo(t.grupoId),
                obterInfoPrioridade(t.prioridade).rotulo
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return textoAlvo.includes(q);
        });

        return filtradas.sort((a, b) => {
            // Sempre coloca concluídas por último
            if (a.feito !== b.feito) return a.feito ? 1 : -1;

            if (ordenacao === "dataLimite") {
                if (!a.dataLimite && !b.dataLimite) return 0;
                if (!a.dataLimite) return 1;
                if (!b.dataLimite) return -1;
                return a.dataLimite.localeCompare(b.dataLimite);
            }

            if (ordenacao === "progresso") {
                return b.progresso - a.progresso;
            }

            if (ordenacao === "nome") {
                return a.tarefa.localeCompare(b.tarefa, "pt-BR", { sensitivity: "base" });
            }

            // Padrão: prioridade (urgente -> baixa), depois data limite mais próxima
            const ordemA = obterInfoPrioridade(a.prioridade).ordem;
            const ordemB = obterInfoPrioridade(b.prioridade).ordem;
            if (ordemA !== ordemB) return ordemB - ordemA;

            if (a.dataLimite && b.dataLimite) return a.dataLimite.localeCompare(b.dataLimite);
            if (a.dataLimite) return -1;
            if (b.dataLimite) return 1;
            return String(b.id ?? "").localeCompare(String(a.id ?? ""), "pt-BR", { numeric: true });
        });
    }

    obterResumoPorGrupo() {
        const resumo = {
            todas: { total: 0, pendentes: 0, concluidas: 0 },
            semGrupo: { total: 0, pendentes: 0, concluidas: 0 },
            porGrupo: new Map()
        };

        this.grupos.forEach((g) => {
            resumo.porGrupo.set(String(g.id), { total: 0, pendentes: 0, concluidas: 0 });
        });

        this.tarefas.forEach((t) => {
            resumo.todas.total++;
            if (t.feito) resumo.todas.concluidas++;
            else resumo.todas.pendentes++;

            const semGrupo = t.grupoId === null || t.grupoId === undefined || t.grupoId === "";
            if (semGrupo || !resumo.porGrupo.has(String(t.grupoId))) {
                resumo.semGrupo.total++;
                if (t.feito) resumo.semGrupo.concluidas++;
                else resumo.semGrupo.pendentes++;
                return;
            }

            const entry = resumo.porGrupo.get(String(t.grupoId));
            entry.total++;
            if (t.feito) entry.concluidas++;
            else entry.pendentes++;
        });

        return resumo;
    }
}