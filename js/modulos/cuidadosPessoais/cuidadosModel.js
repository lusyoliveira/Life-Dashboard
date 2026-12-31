export const REFEICOES_META = [
  { key: "cafe_manha", label: "Café da manhã", icone: "bi-sunrise", horarioPadrao: "08:00" },
  { key: "almoco", label: "Almoço", icone: "bi-sun", horarioPadrao: "12:30" },
  { key: "jantar", label: "Jantar", icone: "bi-moon-stars", horarioPadrao: "19:30" }
];

export const DIAS_SEMANA = [
  { id: 1, nome: "Segunda-feira", curto: "Seg" },
  { id: 2, nome: "Terça-feira", curto: "Ter" },
  { id: 3, nome: "Quarta-feira", curto: "Qua" },
  { id: 4, nome: "Quinta-feira", curto: "Qui" },
  { id: 5, nome: "Sexta-feira", curto: "Sex" },
  { id: 6, nome: "Sábado", curto: "Sáb" },
  { id: 0, nome: "Domingo", curto: "Dom" }
];

export const QUALIDADE_SONO_LABEL = {
  otimo: "Ótimo",
  bom: "Bom",
  regular: "Regular",
  ruim: "Ruim"
};

export const INTENSIDADE_LABEL = {
  leve: "Leve",
  moderada: "Moderada",
  intensa: "Intensa"
};

export const FLUXO_LABEL = {
  leve: "Leve",
  moderado: "Moderado",
  intenso: "Intenso"
};

export function hojeISO() {
  const agora = new Date();
  const y = agora.getFullYear();
  const m = String(agora.getMonth() + 1).padStart(2, "0");
  const d = String(agora.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function somarDiasISO(dataISO, dias) {
  const [y, m, d] = String(dataISO || hojeISO()).split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + dias);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

export function formatarDataBR(dataISO) {
  if (!dataISO) return "—";
  const match = String(dataISO).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(dataISO);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatarDataCurtaBR(dataISO) {
  if (!dataISO) return "—";
  const match = String(dataISO).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(dataISO);
  return `${match[3]}/${match[2]}`;
}

export function formatarNumero(valor, casas = 0) {
  const num = Number(valor);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas
  });
}

export function escaparHTML(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function calcularHorasEntre(horaDormir, horaAcordar) {
  if (!/^\d{2}:\d{2}$/.test(horaDormir || "") || !/^\d{2}:\d{2}$/.test(horaAcordar || "")) {
    return null;
  }
  const [hd, md] = horaDormir.split(":").map(Number);
  const [ha, ma] = horaAcordar.split(":").map(Number);
  let totalMin = (ha * 60 + ma) - (hd * 60 + md);
  if (totalMin <= 0) totalMin += 24 * 60;
  return Number((totalMin / 60).toFixed(1));
}

export function obterLabelRefeicao(tipoRefeicao) {
  return REFEICOES_META.find((m) => m.key === tipoRefeicao)?.label || "Refeição";
}

export class RefeicaoPadrao {
  constructor(dados = {}) {
    const d = dados || {};
    this.id = d.id ?? null;
    this.tipoRefeicao = d.tipoRefeicao ?? d.tipo_refeicao ?? "cafe_manha";
    this.horario = d.horario ?? "";
    this.descricao = String(d.descricao ?? "").trim();
    this.calorias = Number.isFinite(Number(d.calorias)) ? Number(d.calorias) : 0;
    this.quantidade = Number.isFinite(Number(d.quantidade)) ? Number(d.quantidade) : 1;
    this.unidadeId = d.unidadeId ?? d.unidade_id ?? d.Unidade?.id ?? null;
    this.Unidade = d.Unidade || null;
    this.observacao = d.observacao ? String(d.observacao).trim() : "";
    this.ativo = d.ativo !== false;
    this.usuarioId = d.usuarioId ?? d.usuario_id ?? null;
  }

  toPayload() {
    const unidadeIdNum =
      this.unidadeId !== null && this.unidadeId !== undefined && this.unidadeId !== ""
        ? (Number.isNaN(Number(this.unidadeId)) ? this.unidadeId : Number(this.unidadeId))
        : null;

    return {
      ...(this.id !== null && this.id !== undefined ? { id: this.id } : {}),
      tipoRefeicao: this.tipoRefeicao || "cafe_manha",
      horario: String(this.horario || "").trim() || null,
      descricao: String(this.descricao || "").trim(),
      calorias: Math.max(0, Math.round(Number(this.calorias) || 0)),
      quantidade: Math.max(0, Number(this.quantidade) || 0),
      unidadeId: unidadeIdNum,
      observacao: String(this.observacao || "").trim() || null,
      ativo: this.ativo !== false
    };
  }

  toRefeicaoPayload(data = hojeISO(), overrides = {}) {
    const base = this.toPayload();
    const unidadeOverride = overrides.unidadeId ?? base.unidadeId;
    return {
      tipoRefeicao: overrides.tipoRefeicao || base.tipoRefeicao,
      data: overrides.data || data || hojeISO(),
      horario: overrides.horario !== undefined ? (String(overrides.horario || "").trim() || "") : (base.horario || ""),
      descricao: overrides.descricao !== undefined ? String(overrides.descricao).trim() : base.descricao,
      calorias: overrides.calorias !== undefined ? Math.max(0, Math.round(Number(overrides.calorias) || 0)) : base.calorias,
      quantidade: overrides.quantidade !== undefined ? Math.max(0, Number(overrides.quantidade) || 0) : base.quantidade,
      unidadeId: unidadeOverride,
      observacao: overrides.observacao !== undefined ? (String(overrides.observacao || "").trim() || null) : base.observacao
    };
  }
}

