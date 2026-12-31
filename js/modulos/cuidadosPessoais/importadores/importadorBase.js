// Utilitários compartilhados e tipos canônicos para importadores de dados de saúde.
// Novos provedores (Google Fit, Health Connect, Samsung Health, Garmin, Strava, etc.)
// devem implementar o contrato descrito em importadorRegistry.js e retornar os registros
// normalizados neste formato.

export function normalizarDataISO(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();
  const match = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function extrairHoraMinuto(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();
  const match = texto.match(/(?:T|\s)(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : null;
}

/**
 * Converte string de data/hora do Apple Health (ex.: "2026-08-12 07:15:30 -0300")
 * para timestamp em milissegundos preservando o fuso original.
 */
export function parsearTimestampSaude(valor) {
  if (!valor) return NaN;
  let texto = String(valor).trim();
  // "2026-08-12 07:15:30 -0300" -> "2026-08-12T07:15:30-03:00"
  const m = texto.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})\s*([+-]\d{2})(\d{2})?$/);
  if (m) {
    const offset = m[4] ? `${m[3]}:${m[4]}` : `${m[3]}:00`;
    texto = `${m[1]}T${m[2]}${offset}`;
  }
  const ms = Date.parse(texto);
  return Number.isFinite(ms) ? ms : NaN;
}

export function estaNoPeriodo(dataISO, { dataInicio = null, dataFim = null } = {}) {
  if (!dataISO) return false;
  if (dataInicio && dataISO < dataInicio) return false;
  if (dataFim && dataISO > dataFim) return false;
  return true;
}

export function converterPesoParaKg(valor, unidade) {
  const num = Number(valor);
  if (!Number.isFinite(num) || num <= 0) return null;
  const u = String(unidade || "kg").trim().toLowerCase();
  if (u === "lb" || u === "lbs" || u === "pound" || u === "pounds") {
    return Number((num * 0.45359237).toFixed(2));
  }
  if (u === "g") {
    return Number((num / 1000).toFixed(2));
  }
  if (u === "st" || u === "stone") {
    return Number((num * 6.35029318).toFixed(2));
  }
  return Number(num.toFixed(2));
}

export function converterEnergiaParaKcal(valor, unidade) {
  const num = Number(valor);
  if (!Number.isFinite(num) || num < 0) return 0;
  const u = String(unidade || "kcal").trim().toLowerCase();
  if (u === "kj") {
    return num / 4.184;
  }
  if (u === "cal") {
    return num / 1000;
  }
  if (u === "j") {
    return num / 4184;
  }
  return num;
}

export function converterDistanciaParaKm(valor, unidade) {
  const num = Number(valor);
  if (!Number.isFinite(num) || num < 0) return 0;
  const u = String(unidade || "km").trim().toLowerCase();
  if (u === "m" || u === "meter" || u === "meters") {
    return num / 1000;
  }
  if (u === "mi" || u === "mile" || u === "miles") {
    return num * 1.609344;
  }
  if (u === "yd" || u === "yard" || u === "yards") {
    return num * 0.0009144;
  }
  return num;
}

export function normalizarTextoChave(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function gerarChaveExercicio({ origem = "manual", data, atividade, duracaoMinutos, caloriasGastas, timestampInicio = null }) {
  if (timestampInicio) {
    return `${origem}:exercicio:${timestampInicio}:${normalizarTextoChave(atividade)}`;
  }
  return `${origem}:exercicio:${data}:${normalizarTextoChave(atividade)}:${Math.round(Number(duracaoMinutos) || 0)}:${Math.round(Number(caloriasGastas) || 0)}`;
}

export function gerarChavePeso({ origem = "manual", data, pesoKg, timestampInicio = null }) {
  const pesoFix = Number(pesoKg).toFixed(2);
  if (timestampInicio) {
    return `${origem}:peso:${timestampInicio}:${pesoFix}`;
  }
  return `${origem}:peso:${data}:${pesoFix}`;
}

export function gerarChaveSono({ origem = "manual", data }) {
  return `${origem}:sono:${data}`;
}

export function gerarChavePassos({ origem = "manual", data }) {
  return `${origem}:passos:${data}`;
}

export function gerarChaveNaturalExercicio(item) {
  return `${String(item.data || "").slice(0, 10)}|${normalizarTextoChave(item.atividade)}|${Math.round(Number(item.duracaoMinutos) || 0)}|${Math.round(Number(item.caloriasGastas) || 0)}`;
}

export function gerarChaveNaturalPeso(item) {
  const kg = item.pesoKg ?? item.peso ?? 0;
  return `${String(item.data || "").slice(0, 10)}|${Number(kg).toFixed(2)}`;
}

/**
 * Une intervalos [inicioMs, fimMs] sobrepostos e retorna a duração total em horas.
 */
export function mesclarIntervalos(intervalos) {
  if (!intervalos.length) return [];
  const ordenados = [...intervalos]
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a)
    .sort((x, y) => x[0] - y[0]);

  if (!ordenados.length) return [];
  const mesclados = [[ordenados[0][0], ordenados[0][1]]];

  for (let i = 1; i < ordenados.length; i++) {
    const atual = ordenados[i];
    const ultimo = mesclados[mesclados.length - 1];
    if (atual[0] <= ultimo[1]) {
      if (atual[1] > ultimo[1]) ultimo[1] = atual[1];
    } else {
      mesclados.push([atual[0], atual[1]]);
    }
  }
  return mesclados;
}

export function estimarQualidadeSono(horasDormidas) {
  const h = Number(horasDormidas) || 0;
  if (h >= 7.5 && h <= 9.5) return "otimo";
  if (h >= 6.5) return "bom";
  if (h >= 5) return "regular";
  return "ruim";
}

export function estimarIntensidadeExercicio(atividade, caloriasGastas, duracaoMinutos) {
  const min = Math.max(1, Number(duracaoMinutos) || 1);
  const kcalPorMin = (Number(caloriasGastas) || 0) / min;
  if (kcalPorMin >= 9) return "intensa";
  if (kcalPorMin >= 5) return "moderada";
  const nome = normalizarTextoChave(atividade);
  if (nome.includes("hiit") || nome.includes("corrida") || nome.includes("cross")) return "intensa";
  if (nome.includes("alongamento") || nome.includes("yoga") || nome.includes("meditacao") || nome.includes("caminhada")) {
    return kcalPorMin >= 5 ? "moderada" : "leve";
  }
  return "moderada";
}

export function calcularPeriodoPorFiltro({ modo = "a_partir", dataInicio = "", ano = "" } = {}) {
  const hoje = new Date();
  const formatar = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  if (modo === "tudo") {
    return { dataInicio: null, dataFim: null };
  }
  if (modo === "ano") {
    const a = String(ano || hoje.getFullYear()).replace(/\D/g, "").slice(0, 4);
    if (a.length === 4) {
      return { dataInicio: `${a}-01-01`, dataFim: `${a}-12-31` };
    }
    return { dataInicio: `${hoje.getFullYear()}-01-01`, dataFim: `${hoje.getFullYear()}-12-31` };
  }
  if (modo === "ultimos_30") {
    const d = new Date(hoje);
    d.setDate(d.getDate() - 29);
    return { dataInicio: formatar(d), dataFim: formatar(hoje) };
  }
  if (modo === "ultimos_90") {
    const d = new Date(hoje);
    d.setDate(d.getDate() - 89);
    return { dataInicio: formatar(d), dataFim: formatar(hoje) };
  }
  // modo === "a_partir"
  return {
    dataInicio: normalizarDataISO(dataInicio) || null,
    dataFim: null
  };
}

/**
 * Classifica os registros extraídos entre novos e já existentes (duplicados)
 * com base nas chaves e datas retornadas pelo backend.
 */
export function classificarDuplicados(dadosExtraidos, chavesExistentes = {}, opcoes = {}) {
  const {
    juntarPassosComCalorias = true,
    descontarTreinosDasCaloriasAtivas = true,
    atualizarDiasExistentes = false
  } = opcoes;

  const exChaves = new Set(chavesExistentes.exerciciosChaves || []);
  const exNaturais = new Set(chavesExistentes.exerciciosNaturais || []);
  const pesoChaves = new Set(chavesExistentes.pesoChaves || []);
  const pesoNaturais = new Set(chavesExistentes.pesoNaturais || []);
  const sonoDatas = new Set(chavesExistentes.sonoDatas || []);
  const passosDatas = new Set(chavesExistentes.passosDatas || []);
  const smartwatchDatas = new Set(chavesExistentes.smartwatchDatas || []);

  // Soma calorias dos treinos extraídos por dia (para evitar contagem dupla com ActiveEnergyBurned)
  const caloriasTreinosPorDia = new Map();
  for (const ex of dadosExtraidos.exercicios || []) {
    const atual = caloriasTreinosPorDia.get(ex.data) || 0;
    caloriasTreinosPorDia.set(ex.data, atual + (Number(ex.caloriasGastas) || 0));
  }

  const classificarLista = (lista, ehDuplicado) => {
    const novos = [];
    const duplicados = [];
    for (const item of lista) {
      if (ehDuplicado(item)) duplicados.push(item);
      else novos.push(item);
    }
    return { novos, duplicados };
  };

  const exercicios = classificarLista(dadosExtraidos.exercicios || [], (e) => {
    if (e.chaveImportacao && exChaves.has(e.chaveImportacao)) return true;
    return exNaturais.has(gerarChaveNaturalExercicio(e));
  });

  const peso = classificarLista(dadosExtraidos.peso || [], (p) => {
    if (p.chaveImportacao && pesoChaves.has(p.chaveImportacao)) return true;
    return pesoNaturais.has(gerarChaveNaturalPeso(p));
  });

  const sono = classificarLista(dadosExtraidos.sono || [], (s) => {
    return sonoDatas.has(s.data);
  });

  // Ajusta energia ativa diária se o usuário pediu para descontar os treinos importados do mesmo dia
  const passosPreparados = (dadosExtraidos.passos || []).map((p) => {
    const calTreinos = caloriasTreinosPorDia.get(p.data) || 0;
    const calAtivasBrutas = Number(p.caloriasAtivas) || 0;
    const calDiaDia = descontarTreinosDasCaloriasAtivas
      ? Math.max(0, Math.round(calAtivasBrutas - calTreinos))
      : Math.round(calAtivasBrutas);

    return {
      ...p,
      caloriasAtivas: Math.round(calAtivasBrutas),
      caloriasTreinosDia: Math.round(calTreinos),
      caloriasDiaDia: calDiaDia,
      juntarComSmartwatch: juntarPassosComCalorias
    };
  });

  const passos = classificarLista(passosPreparados, (p) => {
    if (atualizarDiasExistentes) return false;
    if (passosDatas.has(p.data)) return true;
    if (juntarPassosComCalorias && smartwatchDatas.has(p.data) && !passosDatas.has(p.data)) {
      return false;
    }
    return false;
  });

  const resumo = {
    exercicios: { total: (dadosExtraidos.exercicios || []).length, novos: exercicios.novos.length, duplicados: exercicios.duplicados.length },
    peso: { total: (dadosExtraidos.peso || []).length, novos: peso.novos.length, duplicados: peso.duplicados.length },
    sono: { total: (dadosExtraidos.sono || []).length, novos: sono.novos.length, duplicados: sono.duplicados.length },
    passos: { total: passosPreparados.length, novos: passos.novos.length, duplicados: passos.duplicados.length }
  };

  const totalNovos = resumo.exercicios.novos + resumo.peso.novos + resumo.sono.novos + resumo.passos.novos;
  const totalDuplicados = resumo.exercicios.duplicados + resumo.peso.duplicados + resumo.sono.duplicados + resumo.passos.duplicados;

  return {
    novos: {
      exercicios: exercicios.novos,
      peso: peso.novos,
      sono: sono.novos,
      passos: passos.novos
    },
    duplicados: {
      exercicios: exercicios.duplicados,
      peso: peso.duplicados,
      sono: sono.duplicados,
      passos: passos.duplicados
    },
    resumo,
    totalNovos,
    totalDuplicados
  };
}
