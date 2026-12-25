const MESES_PT = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
];

const MESES_CURTOS_PT = [
    "jan",
    "fev",
    "mar",
    "abr",
    "mai",
    "jun",
    "jul",
    "ago",
    "set",
    "out",
    "nov",
    "dez"
];

export function escaparHTML(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function obterDataHojeISO() {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

export function formatarDataExtensoBR(valor) {
    if (!valor) return "";
    const match = String(valor).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
        const ano = Number(match[1]);
        const mes = Number(match[2]);
        const dia = Number(match[3]);
        const nomeMes = MESES_PT[mes - 1] || "";
        return `${dia} de ${nomeMes.toLowerCase()} de ${ano}`;
    }
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "";
    return data.toLocaleDateString("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

export function formatarDataHoraBR(valor) {
    if (!valor) return "";
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "";
    const dia = data.toLocaleDateString("pt-BR");
    const hora = data.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    });
    return `${dia} às ${hora}`;
}

export function formatarDataCurtaBR(valor) {
    if (!valor) return "";
    const match = String(valor).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
        return `${match[3]}/${match[2]}/${match[1]}`;
    }
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "";
    return data.toLocaleDateString("pt-BR");
}

export function obterNomeMesAno(ano, mes) {
    const nomeMes = MESES_PT[Number(mes) - 1] || "";
    return `${nomeMes} ${ano}`;
}

export function extrairPartesDataCapa(valor) {
    const match = String(valor || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) {
        return { dia: "--", mes: "---", ano: "----" };
    }
    const mesIdx = Number(match[2]) - 1;
    return {
        dia: match[3],
        mes: (MESES_CURTOS_PT[mesIdx] || "---").toUpperCase(),
        ano: match[1]
    };
}

export function renderParagrafosHTML(texto) {
    const blocos = String(texto || "")
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);

    if (blocos.length === 0) {
        return "";
    }

    return blocos
        .map((bloco) => `<p>${escaparHTML(bloco).replace(/\r?\n/g, "<br>")}</p>`)
        .join("");
}

export function calcularTempoLeitura(texto) {
    const palavras = String(texto || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
    const minutos = Math.max(1, Math.round(palavras / 200));
    return { palavras, minutos };
}
