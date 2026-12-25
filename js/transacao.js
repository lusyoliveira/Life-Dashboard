import "./Utils/bootstrap.js";
import utils from "./Utils/utils.js";
import { FinanceiroViewModel } from "./modulos/financeiro/FinanceiroViewModel.js";
import { FinanceiroView } from "./modulos/financeiro/FinanceiroView.js";

export async function inicializarTransacao() {
  const vm = new FinanceiroViewModel();

  const recarregarLista = async (forcarFetch = true) => {
    const transacoes = forcarFetch ? await vm.gerarRecorrencias() : vm.transacoes;
    await financeiroView.listarTransacoes("tbtransacoes", transacoes);
  };

  const financeiroView = new FinanceiroView(vm, {
    onDadosAlterados: () => recarregarLista(true)
  });

  financeiroView.formHTML = await utils.carregarFormulario("/pages/partials/formTransacao.html");
  financeiroView.atualizarTituloMes();

  await Promise.all([
    financeiroView.listarCategoria("filtro-categoria-transacao", { placeholder: "Todas categorias" }),
    financeiroView.listarContasSelect("filtro-conta-transacao", { placeholder: "Todas as contas" }),
    recarregarLista(true)
  ]);

  // Adicionar transação (atualização acontece no callback onConfirmar)
  document.getElementById("adicionarTransacao")?.addEventListener("click", async () => {
    await financeiroView.abrirModalCriarTransacao();
  });

  // Navegação mensal
  document.getElementById("mesAnterior")?.addEventListener("click", async () => {
    financeiroView.mesAnterior();
    await recarregarLista(false);
  });

  document.getElementById("mesProximo")?.addEventListener("click", async () => {
    financeiroView.mesProximo();
    await recarregarLista(false);
  });

  document.getElementById("mesAno")?.addEventListener("click", async () => {
    financeiroView.irParaHoje();
    await recarregarLista(false);
  });

  // Exportar CSV
  document.getElementById("exportarTransacoesCSV")?.addEventListener("click", () => {
    financeiroView.exportarCSV();
  });

  // Filtros
  const botoesTipo = document.querySelectorAll(".trans-filtro-tipo");
  botoesTipo.forEach((btn) => {
    btn.addEventListener("click", async () => {
      botoesTipo.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      financeiroView.filtros.tipo = btn.dataset.tipo || "todos";
      await recarregarLista(false);
    });
  });

  document.getElementById("filtro-busca-transacao")?.addEventListener("input", async (e) => {
    financeiroView.filtros.busca = e.target.value;
    await recarregarLista(false);
  });

  document.getElementById("filtro-categoria-transacao")?.addEventListener("change", async (e) => {
    financeiroView.filtros.categoriaId = e.target.value;
    await recarregarLista(false);
  });

  document.getElementById("filtro-conta-transacao")?.addEventListener("change", async (e) => {
    financeiroView.filtros.contaId = e.target.value;
    await recarregarLista(false);
  });
}
