import "./Utils/bootstrap.js";
import utils from "./Utils/utils.js";
import { FinanceiroViewModel } from "./modulos/financeiro/FinanceiroViewModel.js";
import { FinanceiroView } from "./modulos/financeiro/FinanceiroView.js";
import { CategoriaViewModel } from "./modulos/categorias/CategoriasViewModel.js";
import { CategoriasView } from "./modulos/categorias/CategoriasView.js";
import { ContasViewModel } from "./modulos/contas/ContasViewModel.js";
import { ContasView } from "./modulos/contas/ContasView.js";
import { COR_PADRAO, ICONE_PADRAO, vincularPreviewAparencia } from "./Utils/aparencia.js";

export async function inicializarFinanceiro() {
  const fvm = new FinanceiroViewModel();
  const categoriaVM = new CategoriaViewModel();
  const contasVM = new ContasViewModel();

  const atualizarPainel = async () => {
    const transacoes = await fvm.gerarRecorrencias();
    const contasComSaldo = await contasVM.obterContasComSaldo(transacoes);
    const resumo = fvm.calcularResumoPeriodo(financeiroView.mesAtual, financeiroView.anoAtual, transacoes);

    financeiroView.atualizarTituloMes();
    financeiroView.renderKPIs(contasComSaldo, resumo);
    await financeiroView.renderGraficos(transacoes);
    await financeiroView.renderTransacoesAVencer("proximos-transacoes", 6, transacoes);
    await contasView.listarContas(transacoes);
  };

  const financeiroView = new FinanceiroView(fvm, { onDadosAlterados: atualizarPainel });
  const categoriaView = new CategoriasView(categoriaVM, { onAlterado: atualizarPainel });
  const contasView = new ContasView(contasVM, { onDadosAlterados: atualizarPainel });

  const [formTransacaoHTML, formContaHTML] = await Promise.all([
    utils.carregarFormulario("/pages/partials/formTransacao.html"),
    utils.carregarFormulario("/pages/partials/formContas.html")
  ]);

  financeiroView.formHTML = formTransacaoHTML;
  contasView.formHTML = formContaHTML;

  await Promise.all([
    categoriaView.renderCardCategorias("lista-categoria", "Financeiro"),
    atualizarPainel()
  ]);

  // Navegação de mês
  document.getElementById("finMesAnterior")?.addEventListener("click", async () => {
    financeiroView.mesAnterior();
    await atualizarPainel();
  });

  document.getElementById("finMesProximo")?.addEventListener("click", async () => {
    financeiroView.mesProximo();
    await atualizarPainel();
  });

  document.getElementById("mesAno")?.addEventListener("click", async () => {
    financeiroView.irParaHoje();
    await atualizarPainel();
  });

  // Alternar gráfico de rosca entre Despesas e Receitas
  const botoesTipoCat = document.querySelectorAll(".fin-toggle-cat");
  botoesTipoCat.forEach((btn) => {
    btn.addEventListener("click", async () => {
      botoesTipoCat.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      financeiroView.tipoGraficoCategoria = btn.dataset.tipo || "D";
      await financeiroView.renderGraficos(fvm.transacoes);
    });
  });

  // Adicionar conta
  document.getElementById("adicionarConta")?.addEventListener("click", async () => {
    await contasView.abrirModalCriarConta();
  });

  // Adicionar transação
  document.getElementById("adicionarTransacao")?.addEventListener("click", async () => {
    await financeiroView.abrirModalCriarTransacao();
  });

  // Categorias (adicionar / editar / cancelar / Enter)
  const inputDescCat = document.getElementById("descricao-categoria");
  const inputIdCat = document.getElementById("input-id-categoria");
  const inputCorCat = document.getElementById("cor-categoria");
  const selectIconeCat = document.getElementById("icone-categoria");
  const previewCat = document.getElementById("preview-categoria");
  const erroCat = document.getElementById("categoria-erro");

  vincularPreviewAparencia(inputCorCat, selectIconeCat, previewCat);

  const salvarCategoriaForm = async () => {
    const desc = inputDescCat?.value.trim() || "";
    const id = inputIdCat?.value || null;
    const cor = inputCorCat?.value || COR_PADRAO;
    const icone = selectIconeCat?.value || ICONE_PADRAO;

    if (!desc) {
      if (erroCat) {
        erroCat.textContent = "Informe o nome da categoria.";
        erroCat.classList.remove("d-none");
      }
      inputDescCat?.focus();
      return;
    }

    if (erroCat) {
      erroCat.classList.add("d-none");
      erroCat.textContent = "";
    }

    await categoriaVM.salvarCategoria({
      id: id || null,
      descricao: desc,
      Tipo: "Financeiro",
      cor,
      icone
    });

    categoriaView.resetarFormulario();
    await categoriaView.renderCardCategorias("lista-categoria", "Financeiro");
    await atualizarPainel();
  };

  document.getElementById("adiciona-categoria")?.addEventListener("click", async (evento) => {
    evento.preventDefault();
    await salvarCategoriaForm();
  });

  inputDescCat?.addEventListener("keydown", async (evento) => {
    if (evento.key === "Enter") {
      evento.preventDefault();
      await salvarCategoriaForm();
    }
  });

  document.getElementById("cancelar-categoria")?.addEventListener("click", () => {
    categoriaView.resetarFormulario();
    if (erroCat) {
      erroCat.classList.add("d-none");
      erroCat.textContent = "";
    }
  });
}