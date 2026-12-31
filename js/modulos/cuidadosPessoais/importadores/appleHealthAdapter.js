// Adaptador em streaming para importação do app Saúde da Apple (iPhone / Apple Watch).
// Suporta arquivos .xml (export.xml / exportar.xml) e .zip (export.zip) grandes
// processando em blocos (chunks) para não estourar a memória do navegador.

import { Unzip, UnzipInflate } from "fflate";
import {
  normalizarDataISO,
  extrairHoraMinuto,
  parsearTimestampSaude,
  estaNoPeriodo,
  converterPesoParaKg,
  converterEnergiaParaKcal,
  converterDistanciaParaKm,
  gerarChaveExercicio,
  gerarChavePeso,
  gerarChaveSono,
  gerarChavePassos,
  mesclarIntervalos,
  estimarQualidadeSono,
  estimarIntensidadeExercicio
} from "./importadorBase.js";

const ORIGEM = "apple_health";
const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB por leitura

const TIPO_PASSOS = "HKQuantityTypeIdentifierStepCount";
const TIPO_CALORIAS_ATIVAS = "HKQuantityTypeIdentifierActiveEnergyBurned";
const TIPO_CALORIAS_BASAIS = "HKQuantityTypeIdentifierBasalEnergyBurned";
const TIPO_DISTANCIA = "HKQuantityTypeIdentifierDistanceWalkingRunning";
const TIPO_PESO = "HKQuantityTypeIdentifierBodyMass";
const TIPO_SONO = "HKCategoryTypeIdentifierSleepAnalysis";

const VALORES_SONO_DORMIDO = new Set([
  "HKCategoryValueSleepAnalysisAsleep",
  "HKCategoryValueSleepAnalysisAsleepUnspecified",
  "HKCategoryValueSleepAnalysisAsleepCore",
  "HKCategoryValueSleepAnalysisAsleepDeep",
  "HKCategoryValueSleepAnalysisAsleepREM"
]);

const VALORES_SONO_CAMA = new Set(["HKCategoryValueSleepAnalysisInBed"]);

const MAPA_EXERCICIOS = {
  HKWorkoutActivityTypeRunning: { atividade: "Corrida", categoria: "Cardio" },
  HKWorkoutActivityTypeWalking: { atividade: "Caminhada", categoria: "Cardio" },
  HKWorkoutActivityTypeCycling: { atividade: "Ciclismo", categoria: "Cardio" },
  HKWorkoutActivityTypeTraditionalStrengthTraining: { atividade: "Musculação", categoria: "Musculação" },
  HKWorkoutActivityTypeFunctionalStrengthTraining: { atividade: "Treino funcional", categoria: "Musculação" },
  HKWorkoutActivityTypeHighIntensityIntervalTraining: { atividade: "HIIT", categoria: "Cardio" },
  HKWorkoutActivityTypeYoga: { atividade: "Yoga", categoria: "Flexibilidade" },
  HKWorkoutActivityTypePilates: { atividade: "Pilates", categoria: "Flexibilidade" },
  HKWorkoutActivityTypeSwimming: { atividade: "Natação", categoria: "Cardio" },
  HKWorkoutActivityTypeElliptical: { atividade: "Elíptico", categoria: "Cardio" },
  HKWorkoutActivityTypeRowing: { atividade: "Remo", categoria: "Cardio" },
  HKWorkoutActivityTypeStairClimbing: { atividade: "Escada", categoria: "Cardio" },
  HKWorkoutActivityTypeHiking: { atividade: "Trilha", categoria: "Cardio" },
  HKWorkoutActivityTypeDance: { atividade: "Dança", categoria: "Cardio" },
  HKWorkoutActivityTypeSoccer: { atividade: "Futebol", categoria: "Esporte" },
  HKWorkoutActivityTypeBasketball: { atividade: "Basquete", categoria: "Esporte" },
  HKWorkoutActivityTypeTennis: { atividade: "Tênis", categoria: "Esporte" },
  HKWorkoutActivityTypeCrossTraining: { atividade: "Cross Training", categoria: "Cardio" },
  HKWorkoutActivityTypeCoreTraining: { atividade: "Core / Abdominal", categoria: "Musculação" },
  HKWorkoutActivityTypeCooldown: { atividade: "Desaquecimento", categoria: "Flexibilidade" },
  HKWorkoutActivityTypeFlexibility: { atividade: "Alongamento", categoria: "Flexibilidade" },
  HKWorkoutActivityTypeMindAndBody: { atividade: "Mente e corpo", categoria: "Flexibilidade" },
  HKWorkoutActivityTypeMixedCardio: { atividade: "Cardio misto", categoria: "Cardio" },
  HKWorkoutActivityTypeJumpRope: { atividade: "Pular corda", categoria: "Cardio" },
  HKWorkoutActivityTypeMartialArts: { atividade: "Artes marciais", categoria: "Esporte" },
  HKWorkoutActivityTypeBoxing: { atividade: "Boxe", categoria: "Esporte" },
  HKWorkoutActivityTypeKickboxing: { atividade: "Kickboxing", categoria: "Esporte" },
  HKWorkoutActivityTypeVolleyball: { atividade: "Vôlei", categoria: "Esporte" },
  HKWorkoutActivityTypeOther: { atividade: "Treino", categoria: "Outros" }
};

function mapearTipoExercicio(rawType) {
  if (!rawType) return { atividade: "Treino", categoria: "Cardio" };
  if (MAPA_EXERCICIOS[rawType]) return MAPA_EXERCICIOS[rawType];
  const limpo = String(rawType)
    .replace(/^HKWorkoutActivityType/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  return { atividade: limpo || "Treino", categoria: "Cardio" };
}

function decodificarEntidadesXML(str) {
  if (!str || !str.includes("&")) return str;
  return str
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

function extrairAtributo(tagStr, nome) {
  const alvo = ` ${nome}="`;
  let idx = tagStr.indexOf(alvo);
  if (idx !== -1) {
    const inicio = idx + alvo.length;
    const fim = tagStr.indexOf('"', inicio);
    return fim !== -1 ? decodificarEntidadesXML(tagStr.slice(inicio, fim)) : null;
  }
  const alvoSimples = ` ${nome}='`;
  idx = tagStr.indexOf(alvoSimples);
  if (idx !== -1) {
    const inicio = idx + alvoSimples.length;
    const fim = tagStr.indexOf("'", inicio);
    return fim !== -1 ? decodificarEntidadesXML(tagStr.slice(inicio, fim)) : null;
  }
  const alvoTab = `\t${nome}="`;
  idx = tagStr.indexOf(alvoTab);
  if (idx !== -1) {
    const inicio = idx + alvoTab.length;
    const fim = tagStr.indexOf('"', inicio);
    return fim !== -1 ? decodificarEntidadesXML(tagStr.slice(inicio, fim)) : null;
  }
  return null;
}

function converterDuracaoWorkoutMin(durationRaw, unitRaw, startDate, endDate) {
  const num = Number(durationRaw);
  if (Number.isFinite(num) && num > 0) {
    const u = String(unitRaw || "min").trim().toLowerCase();
    if (u === "s" || u === "sec" || u === "second" || u === "seconds") return Math.max(1, Math.round(num / 60));
    if (u === "h" || u === "hr" || u === "hour" || u === "hours") return Math.max(1, Math.round(num * 60));
    return Math.max(1, Math.round(num));
  }
  const inicio = parsearTimestampSaude(startDate);
  const fim = parsearTimestampSaude(endDate);
  if (Number.isFinite(inicio) && Number.isFinite(fim) && fim > inicio) {
    return Math.max(1, Math.round((fim - inicio) / 60000));
  }
  return 1;
}

function prioridadeFonte(sourceName) {
  const s = String(sourceName || "").toLowerCase();
  if (s.includes("watch")) return 3;
  if (s.includes("garmin") || s.includes("amazfit") || s.includes("mi ") || s.includes("fitbit") || s.includes("polar") || s.includes("whoop")) return 2;
  if (s.includes("iphone")) return 1;
  return 0;
}

function adicionarNoBaldeHorario(mapaDias, data, sourceName, horaStr, valor) {
  if (!Number.isFinite(valor) || valor <= 0) return;
  const hora = Math.min(23, Math.max(0, Number(String(horaStr || "00").slice(0, 2)) || 0));
  let porFonte = mapaDias.get(data);
  if (!porFonte) {
    porFonte = new Map();
    mapaDias.set(data, porFonte);
  }
  let horas = porFonte.get(sourceName);
  if (!horas) {
    horas = new Float64Array(24);
    porFonte.set(sourceName, horas);
  }
  horas[hora] += valor;
}

/**
 * Mescla valores de múltiplas fontes (ex.: Apple Watch + iPhone) hora a hora
 * escolhendo a fonte de maior prioridade (ou maior valor em caso de empate)
 * para evitar contagem dupla de passos/calorias no mesmo horário.
 */
function consolidarMapaDiarioPorHora(mapaDias) {
  const resultado = new Map();
  for (const [data, porFonte] of mapaDias.entries()) {
    let total = 0;
    const fontesUsadas = new Set();
    for (let h = 0; h < 24; h++) {
      let melhorValor = 0;
      let melhorPrioridade = -1;
      let melhorFonte = null;
      for (const [fonte, horas] of porFonte.entries()) {
        const v = horas[h];
        if (v <= 0) continue;
        const prio = prioridadeFonte(fonte);
        if (prio > melhorPrioridade || (prio === melhorPrioridade && v > melhorValor)) {
          melhorValor = v;
          melhorPrioridade = prio;
          melhorFonte = fonte;
        }
      }
      if (melhorValor > 0) {
        total += melhorValor;
        if (melhorFonte) fontesUsadas.add(melhorFonte);
      }
    }
    resultado.set(data, {
      total,
      fontes: [...fontesUsadas]
    });
  }
  return resultado;
}

function criarColetorAppleHealth({ filtroPeriodo = {}, tipos = {} }) {
  const incluirExercicios = tipos.exercicios !== false;
  const incluirPeso = tipos.peso !== false;
  const incluirSono = tipos.sono !== false;
  const incluirPassos = tipos.passos !== false;

  const exercicios = [];
  const pesos = [];
  const sonoDormidoPorDia = new Map(); // dataAcordar -> [[inicioMs, fimMs], ...]
  const sonoCamaPorDia = new Map();    // dataAcordar -> [[inicioMs, fimMs], ...]
  const sonoFontesPorDia = new Map();  // dataAcordar -> Set(sourceName)

  const passosPorDia = new Map();
  const calAtivasPorDia = new Map();
  const calBasaisPorDia = new Map();
  const distanciaPorDia = new Map();

  let buffer = "";
  let workoutAtual = null;
  let registrosLidos = 0;

  function processarRecord(tagStr) {
    registrosLidos++;
    const type = extrairAtributo(tagStr, "type");
    if (!type) return;

    const precisaPassos = incluirPassos && (
      type === TIPO_PASSOS ||
      type === TIPO_CALORIAS_ATIVAS ||
      type === TIPO_CALORIAS_BASAIS ||
      type === TIPO_DISTANCIA
    );
    const precisaPeso = incluirPeso && type === TIPO_PESO;
    const precisaSono = incluirSono && type === TIPO_SONO;

    if (!precisaPassos && !precisaPeso && !precisaSono) return;

    const startDate = extrairAtributo(tagStr, "startDate");
    const endDate = extrairAtributo(tagStr, "endDate") || startDate;
    const dataInicio = normalizarDataISO(startDate);
    const dataFim = normalizarDataISO(endDate) || dataInicio;

    // Sono é indexado pela data de acordar (endDate)
    const dataRef = precisaSono ? dataFim : dataInicio;
    if (!estaNoPeriodo(dataRef, filtroPeriodo)) return;

    const sourceName = extrairAtributo(tagStr, "sourceName") || "Apple Saúde";

    if (precisaPeso) {
      const val = extrairAtributo(tagStr, "value");
      const unit = extrairAtributo(tagStr, "unit") || "kg";
      const pesoKg = converterPesoParaKg(val, unit);
      if (pesoKg && pesoKg >= 1 && pesoKg <= 500) {
        const tsKey = startDate ? startDate.replace(/\s+/g, "T") : null;
        pesos.push({
          data: dataRef,
          pesoKg,
          origem: ORIGEM,
          chaveImportacao: gerarChavePeso({ origem: ORIGEM, data: dataRef, pesoKg, timestampInicio: tsKey }),
          observacao: `Importado de Apple Saúde (${sourceName})`
        });
      }
      return;
    }

    if (precisaSono) {
      const val = extrairAtributo(tagStr, "value");
      const inicioMs = parsearTimestampSaude(startDate);
      const fimMs = parsearTimestampSaude(endDate);
      if (!Number.isFinite(inicioMs) || !Number.isFinite(fimMs) || fimMs <= inicioMs) return;

      if (VALORES_SONO_DORMIDO.has(val)) {
        if (!sonoDormidoPorDia.has(dataRef)) sonoDormidoPorDia.set(dataRef, []);
        sonoDormidoPorDia.get(dataRef).push([inicioMs, fimMs]);
      } else if (VALORES_SONO_CAMA.has(val)) {
        if (!sonoCamaPorDia.has(dataRef)) sonoCamaPorDia.set(dataRef, []);
        sonoCamaPorDia.get(dataRef).push([inicioMs, fimMs]);
      } else {
        return;
      }
      if (!sonoFontesPorDia.has(dataRef)) sonoFontesPorDia.set(dataRef, new Set());
      sonoFontesPorDia.get(dataRef).add(sourceName);
      return;
    }

    // Passos, calorias ativas, calorias basais e distância
    const rawVal = Number(extrairAtributo(tagStr, "value"));
    if (!Number.isFinite(rawVal) || rawVal <= 0) return;
    const unit = extrairAtributo(tagStr, "unit") || "";
    const horaStr = extrairHoraMinuto(startDate);

    if (type === TIPO_PASSOS) {
      adicionarNoBaldeHorario(passosPorDia, dataRef, sourceName, horaStr, rawVal);
    } else if (type === TIPO_CALORIAS_ATIVAS) {
      adicionarNoBaldeHorario(calAtivasPorDia, dataRef, sourceName, horaStr, converterEnergiaParaKcal(rawVal, unit || "kcal"));
    } else if (type === TIPO_CALORIAS_BASAIS) {
      adicionarNoBaldeHorario(calBasaisPorDia, dataRef, sourceName, horaStr, converterEnergiaParaKcal(rawVal, unit || "kcal"));
    } else if (type === TIPO_DISTANCIA) {
      adicionarNoBaldeHorario(distanciaPorDia, dataRef, sourceName, horaStr, converterDistanciaParaKm(rawVal, unit || "km"));
    }
  }

  function finalizarWorkoutAtual() {
    if (!workoutAtual) return;
    const w = workoutAtual;
    workoutAtual = null;

    if (!estaNoPeriodo(w.data, filtroPeriodo)) return;

    const kcal = Math.max(0, Math.round(w.caloriasKcal));
    const tsKey = w.startDate ? w.startDate.replace(/\s+/g, "T") : null;
    const detalhes = [];
    if (w.distanciaKm > 0) detalhes.push(`${w.distanciaKm.toFixed(2).replace(".", ",")} km`);
    if (w.sourceName) detalhes.push(w.sourceName);

    exercicios.push({
      data: w.data,
      atividade: w.atividade,
      categoria: w.categoria,
      duracaoMinutos: w.duracaoMinutos,
      caloriasGastas: kcal,
      intensidade: estimarIntensidadeExercicio(w.atividade, kcal, w.duracaoMinutos),
      origem: ORIGEM,
      chaveImportacao: gerarChaveExercicio({
        origem: ORIGEM,
        data: w.data,
        atividade: w.atividade,
        duracaoMinutos: w.duracaoMinutos,
        caloriasGastas: kcal,
        timestampInicio: tsKey
      }),
      observacao: detalhes.length
        ? `Importado de Apple Saúde (${detalhes.join(" · ")})`
        : "Importado de Apple Saúde"
    });
  }

  function processarInicioWorkout(tagStr, autoFechada) {
    registrosLidos++;
    if (!incluirExercicios) return;

    const startDate = extrairAtributo(tagStr, "startDate");
    const endDate = extrairAtributo(tagStr, "endDate");
    const data = normalizarDataISO(startDate);
    if (!estaNoPeriodo(data, filtroPeriodo)) {
      workoutAtual = null;
      return;
    }

    const type = extrairAtributo(tagStr, "workoutActivityType");
    const { atividade, categoria } = mapearTipoExercicio(type);
    const duracaoMinutos = converterDuracaoWorkoutMin(
      extrairAtributo(tagStr, "duration"),
      extrairAtributo(tagStr, "durationUnit"),
      startDate,
      endDate
    );

    const energiaAttr = extrairAtributo(tagStr, "totalEnergyBurned");
    const energiaUnit = extrairAtributo(tagStr, "totalEnergyBurnedUnit") || "kcal";
    const distAttr = extrairAtributo(tagStr, "totalDistance");
    const distUnit = extrairAtributo(tagStr, "totalDistanceUnit") || "km";

    workoutAtual = {
      data,
      startDate,
      endDate,
      atividade,
      categoria,
      duracaoMinutos,
      caloriasKcal: energiaAttr !== null ? converterEnergiaParaKcal(energiaAttr, energiaUnit) : 0,
      distanciaKm: distAttr !== null ? converterDistanciaParaKm(distAttr, distUnit) : 0,
      sourceName: extrairAtributo(tagStr, "sourceName") || "Apple Saúde"
    };

    if (autoFechada) {
      finalizarWorkoutAtual();
    }
  }

  function processarWorkoutStatistics(tagStr) {
    if (!workoutAtual) return;
    const type = extrairAtributo(tagStr, "type");
    const sum = extrairAtributo(tagStr, "sum");
    const unit = extrairAtributo(tagStr, "unit") || "";
    if (!type || sum === null) return;

    if (type === TIPO_CALORIAS_ATIVAS && workoutAtual.caloriasKcal === 0) {
      workoutAtual.caloriasKcal = converterEnergiaParaKcal(sum, unit || "kcal");
    } else if (
      workoutAtual.distanciaKm === 0 &&
      (type === TIPO_DISTANCIA || type === "HKQuantityTypeIdentifierDistanceCycling" || type === "HKQuantityTypeIdentifierDistanceSwimming")
    ) {
      workoutAtual.distanciaKm = converterDistanciaParaKm(sum, unit || "km");
    }
  }

  function processarBlocoTexto(textoChunk) {
    buffer += textoChunk;

    let cursor = 0;
    while (cursor < buffer.length) {
      const idxLt = buffer.indexOf("<", cursor);
      if (idxLt === -1) {
        cursor = buffer.length;
        break;
      }
      const idxGt = buffer.indexOf(">", idxLt + 1);
      if (idxGt === -1) {
        // Tag incompleta — preserva para o próximo chunk
        cursor = idxLt;
        break;
      }

      const tag = buffer.slice(idxLt + 1, idxGt);
      cursor = idxGt + 1;

      if (tag.startsWith("Record ") || tag.startsWith("Record\t") || tag.startsWith("Record\n")) {
        processarRecord(tag);
      } else if (tag.startsWith("Workout ") || tag.startsWith("Workout\t") || tag.startsWith("Workout\n")) {
        const autoFechada = tag.endsWith("/");
        processarInicioWorkout(tag, autoFechada);
      } else if (workoutAtual && (tag.startsWith("WorkoutStatistics ") || tag.startsWith("WorkoutStatistics\t"))) {
        processarWorkoutStatistics(tag);
      } else if (workoutAtual && tag === "/Workout") {
        finalizarWorkoutAtual();
      }
    }

    buffer = buffer.slice(cursor);
    // Proteção contra tags absurdamente longas em arquivos malformados
    if (buffer.length > 512 * 1024) {
      buffer = "";
    }
  }

  function finalizar() {
    if (workoutAtual) finalizarWorkoutAtual();

    // Consolida sono por dia de acordar
    const sono = [];
    const todasDatasSono = new Set([...sonoDormidoPorDia.keys(), ...sonoCamaPorDia.keys()]);
    for (const data of [...todasDatasSono].sort()) {
      const dormido = sonoDormidoPorDia.get(data);
      const cama = sonoCamaPorDia.get(data);
      const fonteIntervalos = dormido && dormido.length ? dormido : (cama || []);
      const mesclados = mesclarIntervalos(fonteIntervalos);
      if (!mesclados.length) continue;

      const totalMs = mesclados.reduce((acc, [a, b]) => acc + (b - a), 0);
      const horasDormidas = Number((totalMs / 3600000).toFixed(2));
      if (horasDormidas <= 0 || horasDormidas > 24) continue;

      const inicioDt = new Date(mesclados[0][0]);
      const fimDt = new Date(mesclados[mesclados.length - 1][1]);
      const fmtHora = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      const fontes = sonoFontesPorDia.has(data) ? [...sonoFontesPorDia.get(data)].join(", ") : "Apple Saúde";

      sono.push({
        data,
        horaDormir: fmtHora(inicioDt),
        horaAcordar: fmtHora(fimDt),
        horasDormidas,
        qualidade: estimarQualidadeSono(horasDormidas),
        origem: ORIGEM,
        chaveImportacao: gerarChaveSono({ origem: ORIGEM, data }),
        observacao: `Importado de Apple Saúde (${fontes})`
      });
    }

    // Consolida passos + calorias diárias + distância
    const passosConsolidados = consolidarMapaDiarioPorHora(passosPorDia);
    const calAtivasConsolidadas = consolidarMapaDiarioPorHora(calAtivasPorDia);
    const calBasaisConsolidadas = consolidarMapaDiarioPorHora(calBasaisPorDia);
    const distanciaConsolidada = consolidarMapaDiarioPorHora(distanciaPorDia);

    const todasDatasPassos = new Set([
      ...passosConsolidados.keys(),
      ...calAtivasConsolidadas.keys()
    ]);

    const passos = [];
    for (const data of [...todasDatasPassos].sort()) {
      const p = passosConsolidados.get(data);
      const ca = calAtivasConsolidadas.get(data);
      const cb = calBasaisConsolidadas.get(data);
      const dist = distanciaConsolidada.get(data);

      const totalPassos = Math.round(p?.total || 0);
      const caloriasAtivas = Math.round(ca?.total || 0);
      const caloriasBasais = Math.round(cb?.total || 0);
      const distanciaKm = Number((dist?.total || 0).toFixed(2));

      if (totalPassos <= 0 && caloriasAtivas <= 0) continue;

      const fontesSet = new Set([...(p?.fontes || []), ...(ca?.fontes || [])]);
      const fontesTxt = fontesSet.size ? [...fontesSet].join(", ") : "Apple Saúde";

      passos.push({
        data,
        passos: totalPassos,
        caloriasAtivas,
        caloriasBasais,
        distanciaKm,
        origem: ORIGEM,
        chaveImportacao: gerarChavePassos({ origem: ORIGEM, data }),
        observacao: `Importado de Apple Saúde (${fontesTxt})`
      });
    }

    return {
      origem: ORIGEM,
      registrosLidos,
      exercicios: exercicios.sort((a, b) => b.data.localeCompare(a.data)),
      peso: pesos.sort((a, b) => b.data.localeCompare(a.data)),
      sono: sono.sort((a, b) => b.data.localeCompare(a.data)),
      passos: passos.sort((a, b) => b.data.localeCompare(a.data))
    };
  }

  return {
    processarBlocoTexto,
    finalizar,
    getRegistrosLidos: () => registrosLidos
  };
}

function ehXmlSaudePrincipal(nomeArquivo) {
  const lower = String(nomeArquivo || "").toLowerCase().replace(/\\/g, "/");
  return (
    lower.endsWith("/export.xml") ||
    lower === "export.xml" ||
    lower.endsWith("/exportar.xml") ||
    lower === "exportar.xml"
  );
}

async function processarArquivoXML(file, coletor, { onProgress, signal }) {
  const total = file.size || 1;
  const decoder = new TextDecoder("utf-8");
  let offset = 0;
  let ultimoReport = 0;

  while (offset < file.size) {
    if (signal?.aborted) {
      throw new DOMException("Importação cancelada pelo usuário.", "AbortError");
    }

    const fim = Math.min(file.size, offset + CHUNK_SIZE);
    const buffer = await file.slice(offset, fim).arrayBuffer();
    const texto = decoder.decode(buffer, { stream: fim < file.size });
    coletor.processarBlocoTexto(texto);
    offset = fim;

    const agora = performance.now();
    if (onProgress && (agora - ultimoReport > 120 || offset === file.size)) {
      ultimoReport = agora;
      onProgress({
        fase: "Lendo export.xml...",
        bytesLidos: offset,
        bytesTotal: total,
        percentual: Math.min(100, Math.round((offset / total) * 100)),
        registrosLidos: coletor.getRegistrosLidos()
      });
      // Cede o event loop para manter a UI responsiva
      await new Promise((r) => setTimeout(r, 0));
    }
  }
}

async function processarArquivoZIP(file, coletor, { onProgress, signal }) {
  const total = file.size || 1;
  const decoder = new TextDecoder("utf-8");
  let encontrouXml = false;
  let ultimoReport = 0;
  let erroStream = null;

  const unzipper = new Unzip((stream) => {
    if (!ehXmlSaudePrincipal(stream.name)) return;
    encontrouXml = true;

    stream.ondata = (err, chunk, final) => {
      if (err) {
        erroStream = err;
        return;
      }
      if (chunk && chunk.length) {
        const texto = decoder.decode(chunk, { stream: !final });
        coletor.processarBlocoTexto(texto);
      } else if (final) {
        const resto = decoder.decode();
        if (resto) coletor.processarBlocoTexto(resto);
      }
    };
    stream.start();
  });
  unzipper.register(UnzipInflate);

  let offset = 0;
  while (offset < file.size) {
    if (signal?.aborted) {
      throw new DOMException("Importação cancelada pelo usuário.", "AbortError");
    }
    if (erroStream) throw erroStream;

    const fim = Math.min(file.size, offset + CHUNK_SIZE);
    const bytes = new Uint8Array(await file.slice(offset, fim).arrayBuffer());
    unzipper.push(bytes, fim >= file.size);
    offset = fim;

    const agora = performance.now();
    if (onProgress && (agora - ultimoReport > 120 || offset === file.size)) {
      ultimoReport = agora;
      onProgress({
        fase: encontrouXml ? "Extraindo e lendo export.xml..." : "Procurando export.xml dentro do .zip...",
        bytesLidos: offset,
        bytesTotal: total,
        percentual: Math.min(100, Math.round((offset / total) * 100)),
        registrosLidos: coletor.getRegistrosLidos()
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (erroStream) throw erroStream;
  if (!encontrouXml) {
    throw new Error("Não foi encontrado o arquivo export.xml (ou exportar.xml) dentro do .zip selecionado.");
  }
}

export async function parsearArquivoAppleHealth(file, opcoes = {}) {
  if (!file) throw new Error("Selecione um arquivo export.xml ou export.zip do app Saúde.");

  const nome = String(file.name || "").toLowerCase();
  const ehZip = nome.endsWith(".zip") || file.type === "application/zip" || file.type === "application/x-zip-compressed";
  const ehXml = nome.endsWith(".xml") || file.type === "text/xml" || file.type === "application/xml";

  if (!ehZip && !ehXml) {
    throw new Error("Formato inválido. Selecione o arquivo export.zip ou export.xml exportado pelo app Saúde do iPhone.");
  }

  const coletor = criarColetorAppleHealth({
    filtroPeriodo: opcoes.filtroPeriodo || {},
    tipos: opcoes.tipos || {}
  });

  if (ehZip) {
    await processarArquivoZIP(file, coletor, opcoes);
  } else {
    await processarArquivoXML(file, coletor, opcoes);
  }

  if (opcoes.onProgress) {
    opcoes.onProgress({
      fase: "Consolidando registros por dia...",
      bytesLidos: file.size,
      bytesTotal: file.size,
      percentual: 100,
      registrosLidos: coletor.getRegistrosLidos()
    });
  }

  return coletor.finalizar();
}

export const appleHealthAdapter = {
  id: ORIGEM,
  nome: "Apple Saúde (iPhone / Watch)",
  descricao: "Importa diretamente o export.zip ou export.xml do aplicativo Saúde da Apple.",
  extensoes: ".zip,.xml",
  icone: "bi-apple",
  disponivel: true,
  instrucoes: [
    "Abra o app Saúde no iPhone.",
    "Toque na sua foto de perfil (canto superior direito).",
    "Role até o final e toque em Exportar todos os dados de saúde.",
    "Envie o arquivo export.zip para este dispositivo e selecione-o abaixo (ou descompacte e envie o export.xml)."
  ],
  parsearArquivo: parsearArquivoAppleHealth
};
