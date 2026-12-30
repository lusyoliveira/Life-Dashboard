import api from "../../servicos/metodoApi.js";
import Agenda from "../agenda/agendaModel.js";

const DIAS_SEMANA_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIAS_SEMANA_COMPLETOS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado"
];

export class AgendaViewModel {
  constructor(endpoint = "agenda") {
    this.endpoint = endpoint;
    this.agenda = [];
  }

  mapearRegistro(compromisso) {
    const grupoRaw = compromisso.Grupo ?? null;
    const grupoId = compromisso.grupoId ?? grupoRaw?.id ?? null;
    const grupo = grupoId || grupoRaw
      ? {
          id: grupoId,
          nome: grupoRaw?.nome ?? grupoRaw?.descricao ?? "Sem grupo",
          cor: grupoRaw?.cor ?? "#1d52a8",
          icone: grupoRaw?.icone ?? "bi-folder2",
          tipo: grupoRaw?.tipo ?? "Agenda"
        }
      : null;

    return new Agenda(
      compromisso.id,
      compromisso.titulo ?? compromisso.Titulo ?? "",
      {
        id: compromisso.statusId ?? compromisso.Status?.id ?? null,
        descricao: compromisso.Status?.descricao ?? "Desconhecido",
        cor: compromisso.Status?.cor ?? "#1d52a8",
        icone: compromisso.Status?.icone ?? "bi-folder2"
      },
      {
        id: compromisso.categoriaId ?? compromisso.Categoria?.id ?? null,
        descricao: compromisso.Categoria?.descricao ?? "Desconhecida",
        cor: compromisso.Categoria?.cor ?? "#1d52a8",
        icone: compromisso.Categoria?.icone ?? "bi-folder2"
      },
      {
        id: compromisso.tipoId ?? compromisso.Tipo?.id ?? null,
        descricao: compromisso.Tipo?.descricao ?? "Desconhecido",
        cor: compromisso.Tipo?.cor ?? "#1d52a8",
        icone: compromisso.Tipo?.icone ?? "bi-folder2"
      },
      compromisso.data ?? compromisso.Data ?? null,
      compromisso.recorrente ?? compromisso.Recorrente ?? false,
      compromisso.periodicidade ?? compromisso.Periodicidade ?? null,
      compromisso.capa ?? compromisso.Capa ?? null,
      compromisso.Contatos ?? [],
      compromisso.contatosIds ?? compromisso.ContatosIds ?? [],
      compromisso.local ?? compromisso.Local ?? "",
      compromisso.descricao ?? compromisso.Descricao ?? "",
      grupo
    );
  }

  async obterAgenda() {
    const agendaData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(agendaData)) {
      this.agenda = [];
      return this.agenda;
    }

    this.agenda = agendaData.map((item) => this.mapearRegistro(item));
    return this.agenda;
  }

  async obterAgendaPorID(agendaID) {
    const compromisso = await api.buscarDadosPorId(agendaID, this.endpoint);
    if (!compromisso || !compromisso.id) return null;
    return this.mapearRegistro(compromisso);
  }

  async salvarAgenda(compromisso) {
    const payload = { ...compromisso };
    if (payload.recorrente === false) {
      payload.periodicidade = null;
    }

    if (payload.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterAgenda();
  }

  async alterarStatus(id, novoStatusId) {
    await api.atualizarDados({ id: Number(id) || id, statusId: novoStatusId }, this.endpoint);
    return this.obterAgenda();
  }

  async duplicarAgenda(id) {
    const original = await this.obterAgendaPorID(id);
    if (!original) return this.agenda;

    const payload = {
      titulo: `${original.Titulo} (cópia)`,
      data: original.Data,
      categoriaId: original.Categoria?.id ?? null,
      tipoId: original.Tipo?.id ?? null,
      statusId: original.Status?.id ?? null,
      grupoId: original.Grupo?.id ?? null,
      recorrente: Boolean(original.Recorrente),
      periodicidade: original.Recorrente ? original.Periodicidade : null,
      local: original.Local || "",
      descricao: original.Descricao || "",
      contatosIds: [...(original.ContatosIds || [])]
    };

    await api.salvarDados(payload, this.endpoint);
    return this.obterAgenda();
  }

  async excluirAgenda(id) {
    await api.excluirDados(id, this.endpoint);
    return this.obterAgenda();
  }

  // ===== Helpers de data sem deslocamento de timezone =====
  obterCompetenciaLocal(data = new Date()) {
    const ano = data.getFullYear();
    const mes = data.getMonth(); // 0..11
    const chave = `${ano}-${String(mes + 1).padStart(2, "0")}`;
    return { ano, mes, chave };
  }

  extrairPartesData(valor) {
    if (!valor) return null;

    if (typeof valor === "string") {
      const match = valor.match(
        /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/
      );
      if (match) {
        return {
          ano: Number(match[1]),
          mes: Number(match[2]) - 1, // 0..11
          dia: Number(match[3]),
          hora: Number(match[4] ?? 0),
          minuto: Number(match[5] ?? 0),
          segundo: Number(match[6] ?? 0)
        };
      }
    }

    const data = new Date(valor);
    if (isNaN(data.getTime())) return null;

    return {
      ano: data.getUTCFullYear(),
      mes: data.getUTCMonth(),
      dia: data.getUTCDate(),
      hora: data.getUTCHours(),
      minuto: data.getUTCMinutes(),
      segundo: data.getUTCSeconds()
    };
  }

  obterDateLocal(valor) {
    const partes = this.extrairPartesData(valor);
    if (!partes) return null;
    return new Date(partes.ano, partes.mes, partes.dia, partes.hora, partes.minuto, partes.segundo);
  }

  formatarDatetimeLocal(valor) {
    const partes = this.extrairPartesData(valor);
    if (!partes) return "";
    const p = (n) => String(n).padStart(2, "0");
    return `${partes.ano}-${p(partes.mes + 1)}-${p(partes.dia)}T${p(partes.hora)}:${p(partes.minuto)}`;
  }

  formatarDataHoraBR(valor) {
    const partes = this.extrairPartesData(valor);
    if (!partes) return "—";
    const p = (n) => String(n).padStart(2, "0");
    return `${p(partes.dia)}/${p(partes.mes + 1)}/${partes.ano} · ${p(partes.hora)}:${p(partes.minuto)}`;
  }

  formatarDataCurtaBR(valor) {
    const partes = this.extrairPartesData(valor);
    if (!partes) return "—";
    const p = (n) => String(n).padStart(2, "0");
    return `${p(partes.dia)}/${p(partes.mes + 1)}/${partes.ano}`;
  }

  formatarHoraBR(valor) {
    const partes = this.extrairPartesData(valor);
    if (!partes) return "";
    const p = (n) => String(n).padStart(2, "0");
    return `${p(partes.hora)}:${p(partes.minuto)}`;
  }

  descreverTempoRelativo(valor, referencia = new Date()) {
    const data = this.obterDateLocal(valor);
    if (!data) return "";

    const inicioHoje = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
    const inicioAlvo = new Date(data.getFullYear(), data.getMonth(), data.getDate());
    const diffDias = Math.round((inicioAlvo - inicioHoje) / (1000 * 60 * 60 * 24));
    const hora = this.formatarHoraBR(valor);

    if (diffDias === 0) return `Hoje · ${hora}`;
    if (diffDias === 1) return `Amanhã · ${hora}`;
    if (diffDias === -1) return `Ontem · ${hora}`;
    if (diffDias > 1 && diffDias <= 30) return `Em ${diffDias} dias · ${hora}`;
    if (diffDias < -1 && diffDias >= -30) return `Há ${Math.abs(diffDias)} dias`;

    const meses = Math.round(Math.abs(diffDias) / 30);
    if (meses < 12) {
      return diffDias > 0
        ? `Em ${meses} ${meses === 1 ? "mês" : "meses"}`
        : `Há ${meses} ${meses === 1 ? "mês" : "meses"}`;
    }

    const anos = Math.floor(Math.abs(diffDias) / 365);
    return diffDias > 0
      ? `Em ${anos} ${anos === 1 ? "ano" : "anos"}`
      : `Há ${anos} ${anos === 1 ? "ano" : "anos"}`;
  }

  // ===== Helpers semânticos de status =====
  normalizarTexto(texto = "") {
    return String(texto)
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  ehConcluido(item) {
    const desc = this.normalizarTexto(item?.Status?.descricao);
    return desc.includes("conclu") || desc.includes("finaliz") || desc.includes("realizad") || desc.includes("complet");
  }

  ehCancelado(item) {
    const desc = this.normalizarTexto(item?.Status?.descricao);
    return desc.includes("cancel");
  }

  ehEmAndamento(item) {
    const desc = this.normalizarTexto(item?.Status?.descricao);
    return desc.includes("andamento") || desc.includes("cursando") || desc.includes("progress");
  }

  ehAtivo(item) {
    return !this.ehConcluido(item) && !this.ehCancelado(item);
  }

  ehAtrasado(item, referencia = new Date()) {
    if (!this.ehAtivo(item)) return false;
    const data = this.obterDateLocal(item?.Data);
    if (!data) return false;
    const inicioHoje = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
    return data.getTime() < inicioHoje.getTime();
  }

  ehHoje(item, referencia = new Date()) {
    const data = this.obterDateLocal(item?.Data);
    if (!data) return false;
    return (
      data.getFullYear() === referencia.getFullYear() &&
      data.getMonth() === referencia.getMonth() &&
      data.getDate() === referencia.getDate()
    );
  }

  // ===== Filtros e ordenação =====
  filtrarAgenda() {
    const agora = new Date();
    const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return [...this.agenda].filter((compromisso) => {
      if (!this.ehAtivo(compromisso)) return false;
      const dataCompromisso = this.obterDateLocal(compromisso.Data);
      return dataCompromisso && dataCompromisso.getTime() >= inicioHoje.getTime();
    });
  }

  filtrarProximosCompromissos(qtd = 10, referencia = new Date()) {
    const inicioHoje = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
    return [...this.agenda]
      .filter((compromisso) => {
        if (!this.ehAtivo(compromisso)) return false;
        const data = this.obterDateLocal(compromisso.Data);
        return data && data.getTime() >= inicioHoje.getTime();
      })
      .sort((a, b) => {
        const da = this.obterDateLocal(a.Data)?.getTime() ?? 0;
        const db = this.obterDateLocal(b.Data)?.getTime() ?? 0;
        return da - db;
      })
      .slice(0, qtd);
  }

  filtrarAtrasados(referencia = new Date()) {
    return [...this.agenda]
      .filter((compromisso) => this.ehAtrasado(compromisso, referencia))
      .sort((a, b) => {
        const da = this.obterDateLocal(a.Data)?.getTime() ?? 0;
        const db = this.obterDateLocal(b.Data)?.getTime() ?? 0;
        return da - db;
      });
  }

  filtrarCompromissos({
    busca = "",
    periodo = "todos",
    categoriaId = "",
    tipoId = "",
    statusId = "",
    grupoId = "",
    apenasRecorrentes = false,
    anoRef = null,
    mesRef = null
  } = {}) {
    const hoje = new Date();
    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const fimHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 23, 59, 59, 999);
    const fim7Dias = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 7, 23, 59, 59, 999);
    const termo = this.normalizarTexto(busca);

    return [...this.agenda]
      .filter((item) => {
        const data = this.obterDateLocal(item.Data);

        if (periodo === "hoje") {
          if (!data || data < inicioHoje || data > fimHoje) return false;
        } else if (periodo === "7dias") {
          if (!data || data < inicioHoje || data > fim7Dias || !this.ehAtivo(item)) return false;
        } else if (periodo === "mes") {
          const anoAlvo = anoRef ?? hoje.getFullYear();
          const mesAlvo = mesRef ?? hoje.getMonth();
          if (!data || data.getFullYear() !== anoAlvo || data.getMonth() !== mesAlvo) return false;
        } else if (periodo === "atrasados") {
          if (!this.ehAtrasado(item, hoje)) return false;
        } else if (periodo === "ativos") {
          if (!this.ehAtivo(item)) return false;
        } else if (periodo === "concluidos") {
          if (!this.ehConcluido(item)) return false;
        }

        if (categoriaId && String(item.Categoria?.id ?? "") !== String(categoriaId)) return false;
        if (tipoId && String(item.Tipo?.id ?? "") !== String(tipoId)) return false;
        if (statusId && String(item.Status?.id ?? "") !== String(statusId)) return false;
        if (grupoId && String(item.Grupo?.id ?? "") !== String(grupoId)) return false;
        if (apenasRecorrentes && !item.Recorrente) return false;

        if (termo) {
          const contatosTxt = Array.isArray(item.Contatos)
            ? item.Contatos.map((c) => `${c.nome || ""} ${c.sobrenome || ""}`).join(" ")
            : "";
          const alvo = this.normalizarTexto(
            `${item.Titulo} ${item.Local} ${item.Descricao} ${item.Categoria?.descricao || ""} ${item.Tipo?.descricao || ""} ${item.Status?.descricao || ""} ${item.Grupo?.nome || ""} ${contatosTxt}`
          );
          if (!alvo.includes(termo)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const da = this.obterDateLocal(a.Data)?.getTime() ?? 0;
        const db = this.obterDateLocal(b.Data)?.getTime() ?? 0;
        return da - db;
      });
  }

  // ===== Estatísticas e gráficos =====
  agruparPorCampo(lista, seletorLabel) {
    const mapa = new Map();
    lista.forEach((item) => {
      const label = seletorLabel(item) || "Sem definição";
      mapa.set(label, (mapa.get(label) || 0) + 1);
    });

    const entradas = Array.from(mapa.entries()).sort((a, b) => b[1] - a[1]);
    return {
      labels: entradas.map(([l]) => l),
      data: entradas.map(([, v]) => v),
      total: lista.length
    };
  }

  compromissosporCategoria(lista = this.agenda) {
    return this.agruparPorCampo(lista, (t) => t.Categoria?.descricao || "Sem categoria");
  }

  compromissosPorTipo(lista = this.agenda) {
    return this.agruparPorCampo(lista, (t) => t.Tipo?.descricao || "Sem tipo");
  }

  compromissosPorStatus(lista = this.agenda) {
    return this.agruparPorCampo(lista, (t) => t.Status?.descricao || "Sem status");
  }

  compromissosPorGrupo(lista = this.agenda) {
    return this.agruparPorCampo(lista, (t) => t.Grupo?.nome || "Sem grupo");
  }

  calcularEstatisticas(anoRef = new Date().getFullYear(), mesRef = new Date().getMonth()) {
    const hoje = new Date();
    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const fim7Dias = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 7, 23, 59, 59, 999);

    const mesAnteriorDate = new Date(anoRef, mesRef - 1, 1);
    const anoAnt = mesAnteriorDate.getFullYear();
    const mesAnt = mesAnteriorDate.getMonth();

    const todos = this.agenda;
    const doMes = todos.filter((item) => {
      const d = this.obterDateLocal(item.Data);
      return d && d.getFullYear() === anoRef && d.getMonth() === mesRef;
    });
    const doMesAnterior = todos.filter((item) => {
      const d = this.obterDateLocal(item.Data);
      return d && d.getFullYear() === anoAnt && d.getMonth() === mesAnt;
    });

    const ativosHoje = todos.filter((item) => this.ehHoje(item, hoje) && this.ehAtivo(item)).length;
    const proximos7Dias = todos.filter((item) => {
      if (!this.ehAtivo(item)) return false;
      const d = this.obterDateLocal(item.Data);
      return d && d >= inicioHoje && d <= fim7Dias;
    }).length;
    const atrasados = todos.filter((item) => this.ehAtrasado(item, hoje)).length;

    const concluidosGeral = todos.filter((item) => this.ehConcluido(item)).length;
    const canceladosGeral = todos.filter((item) => this.ehCancelado(item)).length;
    const baseConclusao = Math.max(0, todos.length - canceladosGeral);
    const taxaConclusao = baseConclusao > 0 ? Math.round((concluidosGeral / baseConclusao) * 100) : 0;

    const concluidosMes = doMes.filter((item) => this.ehConcluido(item)).length;
    const ativosMes = doMes.filter((item) => this.ehAtivo(item)).length;
    const canceladosMes = doMes.filter((item) => this.ehCancelado(item)).length;
    const baseMes = Math.max(0, doMes.length - canceladosMes);
    const taxaConclusaoMes = baseMes > 0 ? Math.round((concluidosMes / baseMes) * 100) : 0;

    const recorrentes = todos.filter((item) => Boolean(item.Recorrente));
    const recorrenciaDetalhe = { semanal: 0, mensal: 0, anual: 0 };
    recorrentes.forEach((item) => {
      const p = this.normalizarTexto(item.Periodicidade);
      if (p.includes("seman")) recorrenciaDetalhe.semanal++;
      else if (p.includes("anu")) recorrenciaDetalhe.anual++;
      else recorrenciaDetalhe.mensal++;
    });

    const comContatos = todos.filter(
      (item) => Array.isArray(item.Contatos) && item.Contatos.length > 0
    ).length;

    // Tendência dos últimos 6 meses (até o mês de referência)
    const tendencia = {
      labels: [],
      concluidos: [],
      ativos: [],
      cancelados: []
    };
    for (let offset = 5; offset >= 0; offset--) {
      const dRef = new Date(anoRef, mesRef - offset, 1);
      const y = dRef.getFullYear();
      const m = dRef.getMonth();
      const labelMes = dRef
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", "");
      const labelAno = String(y).slice(2);
      tendencia.labels.push(`${labelMes.charAt(0).toUpperCase() + labelMes.slice(1)}/${labelAno}`);

      const itensMes = todos.filter((item) => {
        const d = this.obterDateLocal(item.Data);
        return d && d.getFullYear() === y && d.getMonth() === m;
      });
      tendencia.concluidos.push(itensMes.filter((i) => this.ehConcluido(i)).length);
      tendencia.ativos.push(itensMes.filter((i) => this.ehAtivo(i)).length);
      tendencia.cancelados.push(itensMes.filter((i) => this.ehCancelado(i)).length);
    }

    // Distribuição por dia da semana (Dom..Sáb)
    const contagemSemana = [0, 0, 0, 0, 0, 0, 0];
    todos.forEach((item) => {
      const d = this.obterDateLocal(item.Data);
      if (d) contagemSemana[d.getDay()]++;
    });
    let idxDiaMaisCheio = 0;
    contagemSemana.forEach((val, idx) => {
      if (val > contagemSemana[idxDiaMaisCheio]) idxDiaMaisCheio = idx;
    });

    // Distribuição por turno do dia
    const turnos = [
      { label: "Manhã (06h–12h)", qtd: 0 },
      { label: "Tarde (12h–18h)", qtd: 0 },
      { label: "Noite (18h–24h)", qtd: 0 },
      { label: "Madrugada (00h–06h)", qtd: 0 }
    ];
    todos.forEach((item) => {
      const partes = this.extrairPartesData(item.Data);
      if (!partes) return;
      if (partes.hora >= 6 && partes.hora < 12) turnos[0].qtd++;
      else if (partes.hora >= 12 && partes.hora < 18) turnos[1].qtd++;
      else if (partes.hora >= 18) turnos[2].qtd++;
      else turnos[3].qtd++;
    });
    let turnoMaisComum = turnos[0];
    turnos.forEach((t) => {
      if (t.qtd > turnoMaisComum.qtd) turnoMaisComum = t;
    });

    const porCategoria = this.compromissosporCategoria(todos);
    const porTipo = this.compromissosPorTipo(todos);
    const porStatus = this.compromissosPorStatus(todos);
    const porGrupo = this.compromissosPorGrupo(todos);

    const topCategoria = porCategoria.labels.length > 0
      ? {
          nome: porCategoria.labels[0],
          qtd: porCategoria.data[0],
          pct: todos.length > 0 ? Math.round((porCategoria.data[0] / todos.length) * 100) : 0
        }
      : null;

    const totalUltimos6Meses = tendencia.labels.reduce(
      (acc, _, i) => acc + tendencia.concluidos[i] + tendencia.ativos[i] + tendencia.cancelados[i],
      0
    );
    const mediaSemanal = Number((totalUltimos6Meses / 26).toFixed(1));

    return {
      totalGeral: todos.length,
      totalMes: doMes.length,
      totalMesAnterior: doMesAnterior.length,
      deltaMes: doMes.length - doMesAnterior.length,
      ativosMes,
      concluidosMes,
      canceladosMes,
      taxaConclusaoMes,
      ativosHoje,
      proximos7Dias,
      atrasados,
      concluidosGeral,
      canceladosGeral,
      baseConclusao,
      taxaConclusao,
      totalRecorrentes: recorrentes.length,
      recorrenciaDetalhe,
      comContatos,
      tendencia,
      porDiaSemana: {
        labels: DIAS_SEMANA_CURTOS,
        data: contagemSemana
      },
      porTurno: {
        labels: turnos.map((t) => t.label),
        data: turnos.map((t) => t.qtd)
      },
      porCategoria,
      porTipo,
      porStatus,
      porGrupo,
      insights: {
        diaMaisCheio: todos.length > 0
          ? { nome: DIAS_SEMANA_COMPLETOS[idxDiaMaisCheio], qtd: contagemSemana[idxDiaMaisCheio] }
          : null,
        turnoMaisComum: todos.length > 0 ? turnoMaisComum : null,
        topCategoria,
        mediaSemanal
      }
    };
  }

  // ===== Recorrências =====
  ultimoDiaDoMes(ano, mes) {
    return new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  }

  montarDataISO({ ano, mes, dia, hora = 0, minuto = 0, segundo = 0 }) {
    const p = (n) => String(n).padStart(2, "0");
    return `${ano}-${p(mes + 1)}-${p(dia)}T${p(hora)}:${p(minuto)}:${p(segundo)}.000Z`;
  }

  calcularDataRecorrencia(dataOriginal, periodicidade, dataReferencia = new Date()) {
    const partes = this.extrairPartesData(dataOriginal);
    if (!partes) return null;

    const tipoRecorrencia = String(periodicidade || "").trim().toLowerCase();
    const { ano: anoAtual, mes: mesAtual } = this.obterCompetenciaLocal(dataReferencia);

    if (tipoRecorrencia === "mensal") {
      const estaAnteriorAoMesAtual =
        partes.ano < anoAtual || (partes.ano === anoAtual && partes.mes < mesAtual);
      if (!estaAnteriorAoMesAtual) return null;

      const diaAjustado = Math.min(partes.dia, this.ultimoDiaDoMes(anoAtual, mesAtual));
      return this.montarDataISO({
        ...partes,
        ano: anoAtual,
        mes: mesAtual,
        dia: diaAjustado
      });
    }

    if (tipoRecorrencia === "anual") {
      if (partes.ano >= anoAtual) return null;

      const diaAjustado = Math.min(partes.dia, this.ultimoDiaDoMes(anoAtual, partes.mes));
      return this.montarDataISO({
        ...partes,
        ano: anoAtual,
        dia: diaAjustado
      });
    }

    if (tipoRecorrencia === "semanal") {
      const estaAnteriorAoMesAtual =
        partes.ano < anoAtual || (partes.ano === anoAtual && partes.mes < mesAtual);
      if (!estaAnteriorAoMesAtual) return null;

      const cursor = new Date(
        Date.UTC(partes.ano, partes.mes, partes.dia, partes.hora, partes.minuto, partes.segundo)
      );

      while (
        cursor.getUTCFullYear() < anoAtual ||
        (cursor.getUTCFullYear() === anoAtual && cursor.getUTCMonth() < mesAtual)
      ) {
        cursor.setUTCDate(cursor.getUTCDate() + 7);
      }

      return this.montarDataISO({
        ano: cursor.getUTCFullYear(),
        mes: cursor.getUTCMonth(),
        dia: cursor.getUTCDate(),
        hora: cursor.getUTCHours(),
        minuto: cursor.getUTCMinutes(),
        segundo: cursor.getUTCSeconds()
      });
    }

    return null;
  }

  async gerarRecorrenciasAgenda(dataReferencia = new Date(), { forcar = false } = {}) {
    const CHAVE_ULTIMA_EXECUCAO = "agenda_recorrencia_ultima_execucao";
    const competenciaAtual = this.obterCompetenciaLocal(dataReferencia);

    if (!forcar) {
      const ultimaExecucao = localStorage.getItem(CHAVE_ULTIMA_EXECUCAO);
      if (ultimaExecucao === competenciaAtual.chave) {
        return { executada: false, competencia: competenciaAtual.chave, atualizados: 0 };
      }
    }

    const compromissos = await this.obterAgenda();
    const recorrentes = compromissos.filter((item) => Boolean(item.Recorrente));
    let atualizados = 0;

    for (const compromisso of recorrentes) {
      const novaDataISO = this.calcularDataRecorrencia(
        compromisso.Data,
        compromisso.Periodicidade,
        dataReferencia
      );

      if (!novaDataISO) continue;

      const novaDataDia = novaDataISO.slice(0, 10);
      const jaExisteMesmoCompromisso = compromissos.some((outro) => {
        if (String(outro.id) === String(compromisso.id)) return false;
        const outroPartes = this.extrairPartesData(outro.Data);
        if (!outroPartes) return false;
        const outroDia = this.montarDataISO(outroPartes).slice(0, 10);
        return (
          outroDia === novaDataDia &&
          String(outro.Titulo || "").trim().toLowerCase() ===
            String(compromisso.Titulo || "").trim().toLowerCase()
        );
      });

      if (jaExisteMesmoCompromisso) continue;

      const payload = {
        id: compromisso.id,
        titulo: compromisso.Titulo,
        data: novaDataISO,
        statusId: compromisso.Status?.id ?? null,
        categoriaId: compromisso.Categoria?.id ?? null,
        tipoId: compromisso.Tipo?.id ?? null,
        grupoId: compromisso.Grupo?.id ?? null,
        recorrente: true,
        periodicidade: compromisso.Periodicidade || "Mensal",
        local: compromisso.Local || "",
        descricao: compromisso.Descricao || "",
        contatosIds: compromisso.ContatosIds ?? []
      };

      await api.atualizarDados(payload, this.endpoint);
      compromisso.Data = novaDataISO;
      atualizados++;
    }

    localStorage.setItem(CHAVE_ULTIMA_EXECUCAO, competenciaAtual.chave);

    if (atualizados > 0) {
      await this.obterAgenda();
    }

    return { executada: true, competencia: competenciaAtual.chave, atualizados };
  }
}