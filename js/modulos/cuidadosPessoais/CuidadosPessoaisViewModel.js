import api from "../../servicos/metodoApi.js";
import { hojeISO } from "./cuidadosModel.js";

function validarRespostaBusca(resposta) {
  if (!resposta || typeof resposta !== "object") {
    throw new Error(typeof resposta === "string" && resposta ? resposta : "Erro ao carregar dados.");
  }
  if (resposta.error) {
    throw new Error(resposta.error);
  }
  return resposta;
}

function validarRespostaSalvar(resposta) {
  if (resposta?.error) {
    throw new Error(resposta.error);
  }
  return resposta;
}

function normalizarResumo(resposta, dataFallback) {
  const r = resposta && typeof resposta === "object" ? resposta : {};
  const arr = (v) => (Array.isArray(v) ? v : []);
  const calPorRef = r.caloriasPorRefeicao && typeof r.caloriasPorRefeicao === "object"
    ? r.caloriasPorRefeicao
    : {};
  const totalConsumidas = Number(r.totalCaloriasConsumidas);
  const totalGastas = Number(r.totalCaloriasGastas);
  const consumidas = Number.isFinite(totalConsumidas) ? totalConsumidas : 0;
  const gastas = Number.isFinite(totalGastas) ? totalGastas : 0;

  return {
    ...r,
    data: r.data || dataFallback || hojeISO(),
    habitos: arr(r.habitos),
    refeicoesHoje: arr(r.refeicoesHoje),
    todasRefeicoes: arr(r.todasRefeicoes),
    caloriasPorRefeicao: {
      cafe_manha: Number(calPorRef.cafe_manha) || 0,
      almoco: Number(calPorRef.almoco) || 0,
      jantar: Number(calPorRef.jantar) || 0
    },
    totalCaloriasConsumidas: consumidas,
    exerciciosHoje: arr(r.exerciciosHoje),
    exerciciosSemana: arr(r.exerciciosSemana),
    todosExercicios: arr(r.todosExercicios),
    totalCaloriasGastas: gastas,
    saldoCalorico: Number.isFinite(Number(r.saldoCalorico)) ? Number(r.saldoCalorico) : (consumidas - gastas),
    totalMinutosExercicioDia: Number(r.totalMinutosExercicioDia) || 0,
    cronograma: arr(r.cronograma),
    sonoRecente: arr(r.sonoRecente),
    todosSono: arr(r.todosSono),
    mediaSono: r.mediaSono !== undefined && r.mediaSono !== null ? Number(r.mediaSono) : null,
    pesosRecentes: arr(r.pesosRecentes),
    ultimoPeso: r.ultimoPeso || null,
    ciclos: arr(r.ciclos),
    previsaoCiclo: r.previsaoCiclo && typeof r.previsaoCiclo === "object" ? r.previsaoCiclo : {},
    medicamentos: arr(r.medicamentos),
    registrosMedHoje: arr(r.registrosMedHoje),
    todosRegistrosMed: arr(r.todosRegistrosMed)
  };
}

export class CuidadosPessoaisViewModel {
  constructor(endpoint = "cuidados-pessoais") {
    this.endpoint = endpoint;
    this.dataRef = hojeISO();
    this.resumo = null;
  }

  async carregarResumo(data = this.dataRef) {
    this.dataRef = data || hojeISO();
    const resposta = await api.buscarDados(
      `${this.endpoint}/resumo?data=${encodeURIComponent(this.dataRef)}`
    );
    const validado = validarRespostaBusca(resposta);
    this.resumo = normalizarResumo(validado, this.dataRef);
    return this.resumo;
  }

  // Hábitos
  async criarHabito(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/habitos`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async atualizarHabito(id, payload) {
    await api.atualizarDados({ ...payload, id }, `${this.endpoint}/habitos`);
    return this.carregarResumo();
  }

  async excluirHabito(id) {
    await api.excluirDados(id, `${this.endpoint}/habitos`);
    return this.carregarResumo();
  }

  async alternarCheckinHabito(id, concluido) {
    const resposta = await api.salvarDados(
      { data: this.dataRef, concluido },
      `${this.endpoint}/habitos/${id}/checkin`
    );
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  // Refeições
  async criarRefeicao(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/refeicoes`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async atualizarRefeicao(id, payload) {
    await api.atualizarDados({ ...payload, id }, `${this.endpoint}/refeicoes`);
    return this.carregarResumo();
  }

  async excluirRefeicao(id) {
    await api.excluirDados(id, `${this.endpoint}/refeicoes`);
    return this.carregarResumo();
  }

  // Exercícios
  async criarExercicio(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/exercicios`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async atualizarExercicio(id, payload) {
    await api.atualizarDados({ ...payload, id }, `${this.endpoint}/exercicios`);
    return this.carregarResumo();
  }

  async excluirExercicio(id) {
    await api.excluirDados(id, `${this.endpoint}/exercicios`);
    return this.carregarResumo();
  }

  ehRegistroSmartwatch(item) {
    if (!item) return false;
    const cat = String(item.categoria || "").trim().toLowerCase();
    return cat === "smartwatch";
  }

  obterGastoSmartwatchPorData(data = this.dataRef) {
    const lista = this.resumo?.todosExercicios || this.resumo?.exerciciosHoje || [];
    return lista.find((e) => e.data === data && this.ehRegistroSmartwatch(e)) || null;
  }

  async salvarGastoDiarioSmartwatch({ data = this.dataRef, caloriasGastas, duracaoMinutos = 1, observacao = "" } = {}) {
    const calorias = Number(caloriasGastas);
    if (!Number.isFinite(calorias) || calorias < 0) {
      throw new Error("Informe um valor válido de calorias gastas.");
    }
    const duracaoRaw = Number(duracaoMinutos);
    const duracao = Number.isFinite(duracaoRaw) && duracaoRaw >= 1 ? Math.round(duracaoRaw) : 1;

    const payload = {
      data: data || this.dataRef,
      atividade: "Gasto diário (Smartwatch)",
      categoria: "Smartwatch",
      duracaoMinutos: duracao,
      caloriasGastas: Math.round(calorias),
      intensidade: "moderada",
      observacao: String(observacao || "").trim() || null
    };

    const existente = this.obterGastoSmartwatchPorData(payload.data);
    if (existente?.id !== undefined && existente?.id !== null) {
      try {
        await api.atualizarDados({ ...payload, id: existente.id }, `${this.endpoint}/exercicios`);
        return this.carregarResumo();
      } catch {
        // Fallback para backends que ainda não possuem PUT /exercicios/:id
        await api.excluirDados(existente.id, `${this.endpoint}/exercicios`);
      }
    }

    const resposta = await api.salvarDados(payload, `${this.endpoint}/exercicios`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  // Cronograma semanal
  async criarCronograma(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/cronograma`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async atualizarCronograma(id, payload) {
    await api.atualizarDados({ ...payload, id }, `${this.endpoint}/cronograma`);
    return this.carregarResumo();
  }

  async excluirCronograma(id) {
    await api.excluirDados(id, `${this.endpoint}/cronograma`);
    return this.carregarResumo();
  }

  // Sono
  async salvarSono(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/sono`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async excluirSono(id) {
    await api.excluirDados(id, `${this.endpoint}/sono`);
    return this.carregarResumo();
  }

  // Peso
  async criarPeso(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/peso`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async excluirPeso(id) {
    await api.excluirDados(id, `${this.endpoint}/peso`);
    return this.carregarResumo();
  }

  // Ciclo menstrual
  async criarCiclo(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/ciclos`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async atualizarCiclo(id, payload) {
    await api.atualizarDados({ ...payload, id }, `${this.endpoint}/ciclos`);
    return this.carregarResumo();
  }

  async excluirCiclo(id) {
    await api.excluirDados(id, `${this.endpoint}/ciclos`);
    return this.carregarResumo();
  }

  // Medicamentos
  async criarMedicamento(payload) {
    const resposta = await api.salvarDados(payload, `${this.endpoint}/medicamentos`);
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async atualizarMedicamento(id, payload) {
    await api.atualizarDados({ ...payload, id }, `${this.endpoint}/medicamentos`);
    return this.carregarResumo();
  }

  async excluirMedicamento(id) {
    await api.excluirDados(id, `${this.endpoint}/medicamentos`);
    return this.carregarResumo();
  }

  async registrarDose(medicamentoId, status = "tomado") {
    const resposta = await api.salvarDados(
      {
        data: this.dataRef,
        horario: new Date().toTimeString().slice(0, 5),
        status
      },
      `${this.endpoint}/medicamentos/${medicamentoId}/registros`
    );
    validarRespostaSalvar(resposta);
    return this.carregarResumo();
  }

  async excluirRegistroDose(id) {
    await api.excluirDados(id, `${this.endpoint}/medicamentos/registros`);
    return this.carregarResumo();
  }
}