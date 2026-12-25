export const PRIORIDADES_TAREFA = [
    { valor: "baixa", rotulo: "Baixa", classeTexto: "text-body-secondary", ordem: 1 },
    { valor: "media", rotulo: "Média", classeTexto: "text-info", ordem: 2 },
    { valor: "alta", rotulo: "Alta", classeTexto: "text-warning", ordem: 3 },
    { valor: "urgente", rotulo: "Urgente", classeTexto: "text-danger", ordem: 4 }
];

export const CORES_GRUPO_TAREFA = [
    { valor: "#1d52a8", rotulo: "Azul" },
    { valor: "#0f766e", rotulo: "Verde-azulado" },
    { valor: "#15803d", rotulo: "Verde" },
    { valor: "#b45309", rotulo: "Âmbar" },
    { valor: "#be123c", rotulo: "Carmesim" },
    { valor: "#7c3aed", rotulo: "Violeta" },
    { valor: "#475569", rotulo: "Ardósia" }
];

export function escaparHTML(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function obterInfoPrioridade(prioridade) {
    const chave = String(prioridade || "media").toLowerCase();
    return PRIORIDADES_TAREFA.find((p) => p.valor === chave) || PRIORIDADES_TAREFA[1];
}

export function formatarDataCurtaBR(valor) {
    if (!valor) return "";
    const texto = String(valor).trim();

    const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
        return `${iso[3]}/${iso[2]}/${iso[1]}`;
    }

    const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (br) {
        return `${br[1]}/${br[2]}/${br[3]}`;
    }

    const data = new Date(texto);
    if (Number.isNaN(data.getTime())) return "";
    return data.toLocaleDateString("pt-BR");
}

export function avaliarPrazo(dataLimite, feito = false) {
    if (!dataLimite) return null;
    const match = String(dataLimite).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;

    const ano = Number(match[1]);
    const mes = Number(match[2]) - 1;
    const dia = Number(match[3]);

    const alvo = new Date(ano, mes, dia);
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const diffDias = Math.round((alvo - hoje) / (1000 * 60 * 60 * 24));
    const dataFormatada = `${match[3]}/${match[2]}/${match[1]}`;

    if (feito) {
        return {
            texto: `Prazo ${dataFormatada}`,
            classeTexto: "text-body-secondary",
            atrasada: false,
            diffDias
        };
    }

    if (diffDias < 0) {
        const atraso = Math.abs(diffDias);
        return {
            texto: atraso === 1 ? `Atrasada 1 dia` : `Atrasada ${atraso} dias`,
            classeTexto: "text-danger",
            atrasada: true,
            diffDias
        };
    }

    if (diffDias === 0) {
        return {
            texto: "Vence hoje",
            classeTexto: "text-warning",
            atrasada: false,
            diffDias
        };
    }

    if (diffDias === 1) {
        return {
            texto: "Vence amanhã",
            classeTexto: "text-warning",
            atrasada: false,
            diffDias
        };
    }

    return {
        texto: `Até ${dataFormatada}`,
        classeTexto: "text-body-secondary",
        atrasada: false,
        diffDias
    };
}

export function obterClasseCorProgresso(progresso, feito = false) {
    if (feito || progresso >= 100) return "bg-success";
    if (progresso >= 60) return "bg-info";
    if (progresso >= 25) return "bg-warning";
    return "bg-secondary";
}
