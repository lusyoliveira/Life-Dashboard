export function normalizarDataInput(valor) {
    if (!valor) return "";
    const texto = String(valor).trim();
    const matchISO = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matchISO) return `${matchISO[1]}-${matchISO[2]}-${matchISO[3]}`;
    const matchBR = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (matchBR) return `${matchBR[3]}-${matchBR[2]}-${matchBR[1]}`;
    return "";
}

export function gerarSlug(texto = "") {
    return String(texto)
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function gerarResumo(conteudo = "", limite = 220) {
    const limpo = String(conteudo || "").replace(/\s+/g, " ").trim();
    if (limpo.length <= limite) return limpo;
    return `${limpo.slice(0, limite).trimEnd()}...`;
}

function normalizarEtiquetas(lista) {
    if (!Array.isArray(lista)) return [];
    const vistas = new Set();
    const resultado = [];

    for (const item of lista) {
        const nome =
            typeof item === "object" && item !== null
                ? String(item.nome ?? item.name ?? item.label ?? "").trim()
                : String(item ?? "").trim();
        const slug =
            typeof item === "object" && item !== null && item.slug
                ? gerarSlug(item.slug)
                : gerarSlug(nome);
        if (!nome || !slug || vistas.has(slug)) continue;
        vistas.add(slug);
        resultado.push({
            id: typeof item === "object" && item !== null ? (item.id ?? null) : null,
            nome,
            slug
        });
    }

    return resultado;
}

export default class DiarioEntrada {
    constructor(dados = {}) {
        const d = dados || {};
        this.id = d.id ?? d._id ?? null;
        this.titulo = String(d.titulo ?? d.Titulo ?? "").trim();
        this.conteudo = String(d.conteudo ?? d.Conteudo ?? "").trim();
        this.resumo = String(d.resumo ?? "").trim() || gerarResumo(this.conteudo);
        this.dataOcorrido = normalizarDataInput(
            d.dataOcorrido ?? d.data_ocorrido ?? d.DataOcorrido ?? ""
        );
        this.dataCriacao = d.dataCriacao ?? d.data_criacao ?? d.DataCriacao ?? null;
        this.dataAtualizacao = d.dataAtualizacao ?? d.data_atualizacao ?? null;
        this.etiquetas = normalizarEtiquetas(d.etiquetas ?? d.tags ?? []);
    }

    /**
     * Gera payload compatível com o backend SQL/Sequelize em /api/diario.
     */
    toPayload() {
        const ehEdicao = this.id !== null && this.id !== undefined && this.id !== "";
        const campos = {
            titulo: String(this.titulo || "").trim(),
            conteudo: String(this.conteudo || "").trim(),
            resumo: gerarResumo(this.conteudo),
            dataOcorrido: normalizarDataInput(this.dataOcorrido),
            etiquetas: normalizarEtiquetas(this.etiquetas).map((tag) => tag.nome)
        };

        if (ehEdicao) {
            return { id: this.id, ...campos };
        }

        return {
            ...campos,
            dataCriacao: this.dataCriacao || new Date().toISOString()
        };
    }
}
