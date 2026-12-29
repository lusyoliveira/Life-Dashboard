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
    this.resumo = validarRespostaBusca(resposta);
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
