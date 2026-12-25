import api from "../../servicos/metodoApi.js";
import utils from "../../Utils/utils.js";
import Contas from "../contas/contasModel.js";
import { FinanceiroViewModel } from "../financeiro/FinanceiroViewModel.js";

export class ContasViewModel {
  constructor(endpoint = "contas") {
    this.endpoint = endpoint;
    this.contas = [];
  }

  async obterContas() {
    const contasData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(contasData)) {
      this.contas = [];
      return this.contas;
    }

    this.contas = contasData.map((conta) => new Contas(
      conta.id,
      conta.agencia || "",
      conta.conta || "",
      conta.banco || "",
      conta.descricao || "",
      conta.tipo || "Conta Corrente",
      Number(conta.saldo) || 0
    ));

    return this.contas;
  }

  async obterContaPorID(id) {
    const conta = await api.buscarDadosPorId(id, this.endpoint);
    if (!conta || !conta.id) return null;

    return new Contas(
      conta.id,
      conta.agencia || "",
      conta.conta || "",
      conta.banco || "",
      conta.descricao || "",
      conta.tipo || "Conta Corrente",
      Number(conta.saldo) || 0
    );
  }

  async salvarContas(conta) {
    const payload = {
      id: conta.id || undefined,
      agencia: String(conta.Agencia ?? conta.agencia ?? "").trim(),
      conta: String(conta.Conta ?? conta.conta ?? "").trim(),
      banco: String(conta.Banco ?? conta.banco ?? "").trim(),
      descricao: String(conta.Descricao ?? conta.descricao ?? "").trim(),
      tipo: String(conta.Tipo ?? conta.tipo ?? "Conta Corrente").trim(),
      saldo: utils.parseValorMonetario(conta.Saldo ?? conta.saldo ?? 0)
    };

    if (conta.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterContas();
  }

  async excluirConta(id) {
    await api.excluirDados(id, this.endpoint);
    return this.obterContas();
  }

  async excluirContas(id) {
    return this.excluirConta(id);
  }

  calcularSaldoComTransacoes(contaId, saldoInicial, transacoes = []) {
    const idStr = String(contaId);
    let delta = 0;

    for (const t of transacoes) {
      // Ignora lançamentos ainda não efetivados no saldo atual
      if (t.Pago === false) continue;

      const valorAbs = Math.abs(Number(t.Valor) || 0);
      const origemId = t.ContaOrigem?.id != null ? String(t.ContaOrigem.id) : null;
      const destinoId = t.ContaDestino?.id != null ? String(t.ContaDestino.id) : null;

      if (t.Tipo === "T") {
        // Suporta registro único de transferência (origem -> destino) e legado de duas pernas
        if (origemId && destinoId) {
          if (origemId === idStr) delta -= valorAbs;
          if (destinoId === idStr) delta += valorAbs;
        } else {
          const val = Number(t.Valor) || 0;
          if (val < 0 && origemId === idStr) delta += val;
          if (val > 0 && destinoId === idStr) delta += val;
        }
      } else if (t.Tipo === "R") {
        if (origemId === idStr) delta += valorAbs;
      } else if (t.Tipo === "D") {
        if (origemId === idStr) delta -= valorAbs;
      }
    }

    return (Number(saldoInicial) || 0) + delta;
  }

  async calcularSaldo(contaId, saldoInicial, transacoesPreCarregadas = null) {
    let transacoes = transacoesPreCarregadas;
    if (!Array.isArray(transacoes)) {
      const financeiroVM = new FinanceiroViewModel();
      transacoes = await financeiroVM.obterTransacoes();
    }
    return this.calcularSaldoComTransacoes(contaId, saldoInicial, transacoes);
  }

  async obterContasComSaldo(transacoesPreCarregadas = null) {
    const contas = await this.obterContas();
    let transacoes = transacoesPreCarregadas;
    if (!Array.isArray(transacoes)) {
      const financeiroVM = new FinanceiroViewModel();
      transacoes = await financeiroVM.obterTransacoes();
    }

    return contas.map((conta) => ({
      ...conta,
      SaldoInicial: Number(conta.Saldo) || 0,
      SaldoAtual: this.calcularSaldoComTransacoes(conta.id, conta.Saldo, transacoes)
    }));
  }
}