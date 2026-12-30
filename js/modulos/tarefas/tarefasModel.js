function normalizarDataInput(valor) {
    if (!valor) return "";
    const texto = String(valor).trim();
    const matchISO = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matchISO) return `${matchISO[1]}-${matchISO[2]}-${matchISO[3]}`;
    const matchBR = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (matchBR) return `${matchBR[3]}-${matchBR[2]}-${matchBR[1]}`;
    return "";
}

function formatarDataParaBackend(valor) {
    const data = normalizarDataInput(valor);
    if (!data) return null;
    return `${data}T00:00:00.000Z`;
}

function normalizarPrioridade(valor) {
    const texto = String(valor || "media")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    if (["baixa", "media", "alta", "urgente"].includes(texto)) {
        return texto;
    }
    return "media";
}

function normalizarProgresso(valor, feito = false) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
        return feito ? 100 : 0;
    }
    return Math.min(100, Math.max(0, Math.round(numero)));
}

export default class Tarefa {
    constructor(dados = {}) {
        const d = dados || {};
        this.id = d.id ?? d._id ?? null;
        this.tarefa = String(d.tarefa ?? d.Tarefa ?? "").trim();
        this.adicionado = d.adicionado ?? d.Adicionado ?? new Date().toISOString();
        this.feito = Boolean(d.feito ?? d.Feito ?? false);
        this.prioridade = normalizarPrioridade(d.prioridade ?? d.Prioridade);
        this.dataLimite = normalizarDataInput(
            d.dataLimite ?? d.data_limite ?? d.DataLimite ?? ""
        );
        this.progresso = normalizarProgresso(d.progresso ?? d.Progresso, this.feito);

        const grupoBruto =
            d.grupoId ?? d.grupo_id ?? d.GrupoId ?? d.Grupo?.id ?? d.GrupoTarefa?.id ?? null;
        this.grupoId =
            grupoBruto === null || grupoBruto === undefined || grupoBruto === ""
                ? null
                : (Number.isNaN(Number(grupoBruto)) ? grupoBruto : Number(grupoBruto));

        this.grupoNome = d.Grupo?.nome ?? d.GrupoTarefa?.nome ?? d.grupoNome ?? d.grupo ?? "";
        this.grupoCor = d.Grupo?.cor ?? d.GrupoTarefa?.cor ?? d.grupoCor ?? "";
        this.grupoIcone = d.Grupo?.icone ?? d.GrupoTarefa?.icone ?? d.grupoIcone ?? "bi-folder2";
        this.notas = String(d.notas ?? d.Notas ?? "").trim();
    }

    /**
     * Gera payload compatível com o backend Sequelize.
     * Envia datas em ISO UTC (DataTypes.DATE) e null para campos opcionais vazios.
     */
    toPayload() {
        const ehEdicao = this.id !== null && this.id !== undefined && this.id !== "";
        const dataAdicionado = formatarDataParaBackend(this.adicionado) || new Date().toISOString();
        const progressoFinal = normalizarProgresso(this.progresso, this.feito);

        const campos = {
            tarefa: String(this.tarefa || "").trim(),
            adicionado: dataAdicionado,
            feito: Boolean(this.feito),
            prioridade: normalizarPrioridade(this.prioridade),
            dataLimite: formatarDataParaBackend(this.dataLimite),
            progresso: progressoFinal,
            grupoId: this.grupoId !== null && this.grupoId !== undefined && this.grupoId !== "" ? Number(this.grupoId) : null,
            notas: String(this.notas || "").trim() || null
        };

        if (ehEdicao) {
            return { id: this.id, ...campos };
        }

        return campos;
    }
}