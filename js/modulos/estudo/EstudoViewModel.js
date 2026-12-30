import api from "../../servicos/metodoApi.js";
import Curso from "./estudoModel.js";

export class EstudoViewModel {
  constructor(endpoint = "cursos") {
    this.endpoint = endpoint;
    this.cursos = [];
  }

  mapearRegistro(curso) {
    return new Curso(
      curso.id,
      curso.capa ?? curso.Capa ?? "",
      {
        id: curso.plataformaId ?? curso.Plataforma?.id ?? null,
        descricao: curso.Plataforma?.descricao ?? "Desconhecida",
        cor: curso.Plataforma?.cor ?? curso.Plataforma?.Cor ?? null,
        icone: curso.Plataforma?.icone ?? curso.Plataforma?.Icone ?? null
      },
      curso.aulas ?? curso.Aulas ?? 0,
      curso.assistido ?? curso.Assistido ?? 0,
      curso.horas ?? curso.Horas ?? 0,
      curso.descricao ?? curso.Descricao ?? "",
      curso.professor ?? curso.Professor ?? "",
      {
        id: curso.areaId ?? curso.Area?.id ?? null,
        descricao: curso.Area?.descricao ?? "Desconhecida",
        cor: curso.Area?.cor ?? curso.Area?.Cor ?? null,
        icone: curso.Area?.icone ?? curso.Area?.Icone ?? null
      },
      curso.comprado ?? curso.Comprado ?? null,
      curso.valor ?? curso.Valor ?? 0,
      {
        id: curso.statusId ?? curso.Status?.id ?? null,
        descricao: curso.Status?.descricao ?? "Desconhecido",
        cor: curso.Status?.cor ?? curso.Status?.Cor ?? null,
        icone: curso.Status?.icone ?? curso.Status?.Icone ?? null
      },
      curso.certificado ?? curso.Certificado ?? false,
      curso.link ?? curso.Link ?? "",
      curso.anotacoes ?? curso.Anotacoes ?? ""
    );
  }

  async obterCursos() {
    const cursosData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(cursosData)) {
      this.cursos = [];
      return this.cursos;
    }

    this.cursos = cursosData.map((curso) => this.mapearRegistro(curso));
    return this.cursos;
  }

  async obterCursoPorID(idCurso) {
    const curso = await api.buscarDadosPorId(idCurso, this.endpoint);
    if (!curso || !curso.id) return null;
    return this.mapearRegistro(curso);
  }

  async salvarCurso(curso) {
    const payload = { ...curso };
    if (payload.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterCursos();
  }

  async incrementarAula(id, delta = 1) {
    const curso = this.cursos.find((c) => String(c.id) === String(id))
      || await this.obterCursoPorID(id);
    if (!curso) return this.cursos;

    const novoAssistido = Math.max(
      0,
      curso.Aulas > 0 ? Math.min(curso.Aulas, curso.Assistido + delta) : curso.Assistido + delta
    );
    await api.atualizarDados({ id: Number(id) || id, assistido: novoAssistido }, this.endpoint);
    return this.obterCursos();
  }

  async alterarStatusCurso(id, statusId, { marcarConcluido = false } = {}) {
    const curso = this.cursos.find((c) => String(c.id) === String(id))
      || await this.obterCursoPorID(id);
    if (!curso) return this.cursos;

    const payload = { id: Number(id) || id, statusId };
    if (marcarConcluido && curso.Aulas > 0) {
      payload.assistido = curso.Aulas;
    }
    await api.atualizarDados(payload, this.endpoint);
    return this.obterCursos();
  }

  async duplicarCurso(id) {
    const original = await this.obterCursoPorID(id);
    if (!original) return this.cursos;

    const payload = {
      descricao: `${original.Descricao} (cópia)`,
      professor: original.Professor,
      plataformaId: original.Plataforma?.id ?? null,
      areaId: original.Area?.id ?? null,
      statusId: original.Status?.id ?? null,
      aulas: original.Aulas,
      assistido: 0,
      horas: original.Horas,
      valor: original.Valor,
      comprado: original.Comprado,
      certificado: false,
      capa: original.Capa,
      link: original.Link,
      anotacoes: original.Anotacoes
    };

    await api.salvarDados(payload, this.endpoint);
    return this.obterCursos();
  }

  async excluirCurso(id) {
    await api.excluirDados(id, this.endpoint);
    return this.obterCursos();
  }

  // ===== Helpers de texto / data / status =====
  normalizarTexto(texto = "") {
    return String(texto)
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  ehConcluido(curso) {
    const s = this.normalizarTexto(curso?.Status?.descricao);
    return s.includes("conclu") || s.includes("complet") || s.includes("finaliz");
  }

  ehEmAndamento(curso) {
    const s = this.normalizarTexto(curso?.Status?.descricao);
    return s.includes("cursando") || s.includes("assistindo") || s.includes("fazendo");
  }

  ehCancelado(curso) {
    const s = this.normalizarTexto(curso?.Status?.descricao);
    return s.includes("cancel") || s.includes("drop");
  }

  extrairPartesData(valor) {
    if (!valor) return null;
    if (typeof valor === "string") {
      const m = valor.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
      if (m) {
        return {
          ano: Number(m[1]),
          mes: Number(m[2]) - 1,
          dia: Number(m[3]),
          hora: Number(m[4] ?? 12),
          minuto: Number(m[5] ?? 0)
        };
      }
    }
    const d = new Date(valor);
    if (isNaN(d.getTime())) return null;
    return {
      ano: d.getUTCFullYear(),
      mes: d.getUTCMonth(),
      dia: d.getUTCDate(),
      hora: d.getUTCHours(),
      minuto: d.getUTCMinutes()
    };
  }

  obterDateLocal(valor) {
    const p = this.extrairPartesData(valor);
    if (!p) return null;
    return new Date(p.ano, p.mes, p.dia, p.hora, p.minuto);
  }

  formatarDataBR(valor) {
    const p = this.extrairPartesData(valor);
    if (!p) return "—";
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(p.dia)}/${pad(p.mes + 1)}/${p.ano}`;
  }

  formatarDateInput(valor) {
    const p = this.extrairPartesData(valor);
    if (!p) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${p.ano}-${pad(p.mes + 1)}-${pad(p.dia)}`;
  }

  cursando(qtd = 3) {
    return this.cursos
      .filter((curso) => this.ehEmAndamento(curso))
      .sort((a, b) => b.Progresso - a.Progresso)
      .slice(0, qtd);
  }

  filtrarCursos({
    busca = "",
    areaId = "",
    plataformaId = "",
    statusId = "",
    apenasCertificados = false,
    apenasGratuitos = false
  } = {}) {
    const termo = this.normalizarTexto(busca);

    return [...this.cursos]
      .filter((curso) => {
        if (areaId && String(curso.Area?.id ?? "") !== String(areaId)) return false;
        if (plataformaId && String(curso.Plataforma?.id ?? "") !== String(plataformaId)) return false;
        if (statusId && String(curso.Status?.id ?? "") !== String(statusId)) return false;
        if (apenasCertificados && !curso.Certificado) return false;
        if (apenasGratuitos && curso.Valor > 0) return false;

        if (termo) {
          const alvo = this.normalizarTexto(
            `${curso.Descricao} ${curso.Professor} ${curso.Plataforma?.descricao || ""} ${curso.Area?.descricao || ""} ${curso.Status?.descricao || ""} ${curso.Anotacoes || ""}`
          );
          if (!alvo.includes(termo)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Prioriza cursos em andamento, depois pendentes, depois concluídos
        const rank = (c) => (this.ehEmAndamento(c) ? 0 : this.ehConcluido(c) ? 2 : 1);
        const r = rank(a) - rank(b);
        if (r !== 0) return r;
        return b.Progresso - a.Progresso;
      });
  }

  // ===== Estatísticas e insights =====
  agruparCursos(lista, seletorLabel) {
    const mapa = new Map();
    lista.forEach((c) => {
      const label = seletorLabel(c) || "Sem definição";
      if (!mapa.has(label)) {
        mapa.set(label, { qtd: 0, horas: 0, horasConcluidas: 0, valor: 0 });
      }
      const acc = mapa.get(label);
      acc.qtd += 1;
      acc.horas += c.Horas;
      acc.horasConcluidas += c.HorasConcluidas;
      acc.valor += c.Valor;
    });

    const entradas = Array.from(mapa.entries()).sort((a, b) => b[1].qtd - a[1].qtd || b[1].horas - a[1].horas);
    return {
      labels: entradas.map(([l]) => l),
      data: entradas.map(([, v]) => v.qtd),
      horas: entradas.map(([, v]) => Number(v.horas.toFixed(1))),
      horasConcluidas: entradas.map(([, v]) => Number(v.horasConcluidas.toFixed(1))),
      valores: entradas.map(([, v]) => Number(v.valor.toFixed(2))),
      total: lista.length
    };
  }

  calcularEstatisticas(areasLista = []) {
    const todos = this.cursos;
    const totalCursos = todos.length;
    const totalAulas = todos.reduce((acc, c) => acc + c.Aulas, 0);
    const totalAssistidas = todos.reduce((acc, c) => acc + Math.min(c.Assistido, c.Aulas || c.Assistido), 0);
    const progressoGeral = totalAulas > 0 ? Math.min(100, Math.round((totalAssistidas / totalAulas) * 100)) : 0;

    const totalHoras = Number(todos.reduce((acc, c) => acc + c.Horas, 0).toFixed(1));
    const horasConcluidas = Number(todos.reduce((acc, c) => acc + c.HorasConcluidas, 0).toFixed(1));
    const horasRestantes = Number(Math.max(0, totalHoras - horasConcluidas).toFixed(1));

    const emAndamentoLista = todos.filter((c) => this.ehEmAndamento(c));
    const concluidosLista = todos.filter((c) => this.ehConcluido(c));
    const canceladosLista = todos.filter((c) => this.ehCancelado(c));
    const baseConclusao = Math.max(0, totalCursos - canceladosLista.length);
    const taxaConclusao = baseConclusao > 0 ? Math.round((concluidosLista.length / baseConclusao) * 100) : 0;
    const totalCertificados = todos.filter((c) => c.Certificado).length;

    const horasEmAndamentoRestantes = Number(
      emAndamentoLista.reduce((acc, c) => acc + c.HorasRestantes, 0).toFixed(1)
    );
    const progressoMedioAtivos = emAndamentoLista.length > 0
      ? Math.round(emAndamentoLista.reduce((acc, c) => acc + c.Progresso, 0) / emAndamentoLista.length)
      : 0;

    const investimentoTotal = Number(todos.reduce((acc, c) => acc + c.Valor, 0).toFixed(2));
    const cursosPagos = todos.filter((c) => c.Valor > 0);
    const cursosGratuitos = todos.filter((c) => c.Valor === 0);
    const custoPorCurso = cursosPagos.length > 0 ? investimentoTotal / cursosPagos.length : 0;
    const custoPorHoraTotal = totalHoras > 0 ? investimentoTotal / totalHoras : 0;
    const custoPorHoraConcluida = horasConcluidas > 0 ? investimentoTotal / horasConcluidas : 0;

    const porArea = this.agruparCursos(todos, (c) => c.Area?.descricao || "Sem área");
    const porPlataforma = this.agruparCursos(todos, (c) => c.Plataforma?.descricao || "Sem plataforma");
    const porStatus = this.agruparCursos(todos, (c) => c.Status?.descricao || "Sem status");

    // Resumo por área cadastrada (garante cards mesmo para áreas sem curso)
    const resumoAreas = (areasLista || []).map((area) => {
      const cursosArea = todos.filter((c) => String(c.Area?.id ?? "") === String(area.id));
      const hTotal = Number(cursosArea.reduce((acc, c) => acc + c.Horas, 0).toFixed(1));
      const hConc = Number(cursosArea.reduce((acc, c) => acc + c.HorasConcluidas, 0).toFixed(1));
      const aulasTotal = cursosArea.reduce((acc, c) => acc + c.Aulas, 0);
      const aulasConc = cursosArea.reduce((acc, c) => acc + Math.min(c.Assistido, c.Aulas || c.Assistido), 0);
      const progresso = aulasTotal > 0 ? Math.round((aulasConc / aulasTotal) * 100) : 0;
      const concluidos = cursosArea.filter((c) => this.ehConcluido(c)).length;

      return {
        id: area.id,
        descricao: area.Descricao,
        cor: area.Cor ?? area.cor ?? null,
        icone: area.Icone ?? area.icone ?? null,
        cursos: cursosArea,
        totalCursos: cursosArea.length,
        concluidos,
        horasTotal: hTotal,
        horasConcluidas: hConc,
        progresso
      };
    });

    // Área com mais horas
    const areaMaisHoras = [...porArea.labels]
      .map((label, i) => ({ nome: label, horas: porArea.horas[i] }))
      .sort((a, b) => b.horas - a.horas)[0] || null;

    // Plataforma mais usada
    const plataformaLider = porPlataforma.labels.length > 0
      ? { nome: porPlataforma.labels[0], qtd: porPlataforma.data[0] }
      : null;

    // Investimento ordenado (top áreas e plataformas)
    const ordenarFinanceiro = (agrupado) => {
      const pares = agrupado.labels
        .map((label, i) => ({ label, valor: agrupado.valores[i] }))
        .filter((p) => p.valor > 0)
        .sort((a, b) => b.valor - a.valor);
      return {
        labels: pares.map((p) => p.label),
        data: pares.map((p) => p.valor)
      };
    };

    return {
      totalCursos,
      totalAulas,
      totalAssistidas,
      progressoGeral,
      totalHoras,
      horasConcluidas,
      horasRestantes,
      horasEmAndamentoRestantes,
      emAndamento: emAndamentoLista.length,
      emAndamentoLista: [...emAndamentoLista].sort((a, b) => b.Progresso - a.Progresso),
      concluidos: concluidosLista.length,
      cancelados: canceladosLista.length,
      baseConclusao,
      taxaConclusao,
      totalCertificados,
      progressoMedioAtivos,
      investimentoTotal,
      cursosPagos: cursosPagos.length,
      cursosGratuitos: cursosGratuitos.length,
      custoPorCurso,
      custoPorHoraTotal,
      custoPorHoraConcluida,
      porArea,
      porPlataforma,
      porStatus,
      investimentoPorArea: ordenarFinanceiro(porArea),
      investimentoPorPlataforma: ordenarFinanceiro(porPlataforma),
      resumoAreas,
      insights: {
        areaMaisHoras,
        plataformaLider
      }
    };
  }
}