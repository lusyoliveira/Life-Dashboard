import "./Utils/bootstrap.js";
import utils from "./Utils/utils.js";
import { CatalogoViewModel } from "./modulos/catalogo/CatalogoViewModel.js";
import { CatalogoView } from "./modulos/catalogo/CatalogoView.js";
import { PlataformaViewModel } from "./modulos/plataformas/PlataformasViewModel.js";
import { PlataformasView } from "./modulos/plataformas/PlataformasView.js";
import { StatusViewModel } from "./modulos/status/StatusViewModel.js";
import { StatusView } from "./modulos/status/StatusView.js";
import { TipoViewModel } from "./modulos/tipos/TipoViewModel.js";
import { TiposView } from "./modulos/tipos/TiposView.js";
import apiMAL from "./integracoes/MyAnimeList.js";
import { COR_PADRAO, ICONE_PADRAO, vincularPreviewAparencia } from "./Utils/aparencia.js";

function vincularCatalogo({
  inputId,
  inputDescricao,
  inputCor,
  selectIcone,
  previewId,
  btnAdicionar,
  btnCancelar,
  erroId,
  mensagemVazio,
  salvarFn,
  renderFn,
  resetFn,
  aoAlterar
}) {
  const campoId = document.getElementById(inputId);
  const campoDesc = document.getElementById(inputDescricao);
  const campoCor = document.getElementById(inputCor);
  const campoIcone = document.getElementById(selectIcone);
  const previewEl = document.getElementById(previewId);
  const botao = document.getElementById(btnAdicionar);
  const cancelar = document.getElementById(btnCancelar);
  const erroEl = document.getElementById(erroId);

  vincularPreviewAparencia(campoCor, campoIcone, previewEl);

  const limparErro = () => {
    if (!erroEl) return;
    erroEl.classList.add("d-none");
    erroEl.textContent = "";
  };

  const mostrarErro = (msg) => {
    if (!erroEl) return;
    erroEl.textContent = msg;
    erroEl.classList.remove("d-none");
  };

  const limparCampos = () => {
    resetFn?.();
    if (campoId) campoId.value = "";
    if (campoDesc) campoDesc.value = "";
    cancelar?.classList.add("d-none");
    limparErro();
  };

  const executarSalvar = async () => {
    const descricao = campoDesc?.value?.trim() || "";
    if (!descricao) {
      mostrarErro(mensagemVazio);
      campoDesc?.focus();
      return;
    }

    limparErro();
    const id = campoId?.value || null;
    const cor = campoCor?.value || COR_PADRAO;
    const icone = campoIcone?.value || ICONE_PADRAO;
    await salvarFn({ id, descricao, cor, icone });
    await renderFn();
    limparCampos();
    await aoAlterar?.();
  };

  botao?.addEventListener("click", async (e) => {
    e.preventDefault();
    await executarSalvar();
  });

  campoDesc?.addEventListener("keydown", async (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      await executarSalvar();
    }
  });

  cancelar?.addEventListener("click", (e) => {
    e.preventDefault();
    limparCampos();
  });
}

export async function inicializarCatalogo() {
  const vm = new CatalogoViewModel();
  const catalogoView = new CatalogoView(vm);
  const plataformaVM = new PlataformaViewModel();
  const statusVM = new StatusViewModel();
  const tipoVM = new TipoViewModel();

  const aoAlterarAuxiliar = async () => {
    await catalogoView.popularFiltros();
    await catalogoView.atualizarVisualizacoes();
  };

  const plataformaView = new PlataformasView(plataformaVM, { onAlterado: aoAlterarAuxiliar });
  const statusView = new StatusView(statusVM, { onAlterado: aoAlterarAuxiliar });
  const tipoView = new TiposView(tipoVM, { onAlterado: aoAlterarAuxiliar });

  catalogoView.formHTML = await utils.carregarFormulario("/pages/partials/formCatalogo.html");

  await Promise.all([
    plataformaView.renderCardPlataformas("lista-plataforma", "Catalogo"),
    statusView.renderCardStatus("lista-status", "Catalogo"),
    tipoView.renderCardTipos("lista-tipo", "Catalogo"),
    catalogoView.popularFiltros()
  ]);

  await catalogoView.atualizarVisualizacoes();
  await catalogoView.atualizarBarraMAL();

  // Botão de sincronização manual do MyAnimeList no catálogo
  const btnSyncMAL = document.getElementById("btn-sync-mal-catalogo");
  if (btnSyncMAL) {
    btnSyncMAL.addEventListener("click", async () => {
      const textoOriginal = btnSyncMAL.innerHTML;
      btnSyncMAL.disabled = true;
      btnSyncMAL.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Sincronizando...`;
      catalogoView.mostrarFeedbackMAL("Consultando novos animes e mangás no MyAnimeList...", "info");

      try {
        const res = await apiMAL.sincronizar("novos");
        if (res?.skipped) {
          catalogoView.mostrarFeedbackMAL(res.mensagem || "Integração desabilitada.", "secondary");
        } else {
          const insAnime = res?.inseridosAnime ?? 0;
          const insManga = res?.inseridosManga ?? 0;
          const atuAnime = res?.atualizadosAnime ?? 0;
          const atuManga = res?.atualizadosManga ?? 0;
          const totalIns = insAnime + insManga;
          const totalAtu = atuAnime + atuManga;
          const msg =
            res?.mensagem ||
            `Sincronização concluída: ${totalIns} novo(s) (${insAnime} anime, ${insManga} mangá) e ${totalAtu} atualizado(s) (${atuAnime} anime, ${atuManga} mangá).`;
          catalogoView.mostrarFeedbackMAL(msg, "success");
          await catalogoView.popularFiltros();
          await catalogoView.atualizarVisualizacoes();
        }
        await catalogoView.atualizarBarraMAL();
      } catch (erro) {
        catalogoView.mostrarFeedbackMAL(erro?.message || "Erro ao sincronizar com o MyAnimeList.", "danger");
      } finally {
        btnSyncMAL.disabled = false;
        btnSyncMAL.innerHTML = textoOriginal;
      }
    });
  }

  // Botões principais do cabeçalho
  document.getElementById("btn-novo-titulo")?.addEventListener("click", async () => {
    await catalogoView.abrirModalCriarCatalogo();
  });

  document.getElementById("btn-exportar-catalogo")?.addEventListener("click", () => {
    catalogoView.exportarCSV();
  });

  // Alternância de abas (Coleção | Tabela | Estatísticas)
  document.querySelectorAll("[data-cat-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.catView;
      catalogoView.abaAtiva = view;

      document.querySelectorAll("[data-cat-view]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const ehColecao = view === "colecao";
      const ehTabela = view === "tabela";
      const ehStats = view === "estatisticas";

      document.getElementById("cat-secao-colecao")?.classList.toggle("d-none", !ehColecao);
      document.getElementById("cat-secao-tabela")?.classList.toggle("d-none", !ehTabela);
      document.getElementById("cat-secao-estatisticas")?.classList.toggle("d-none", !ehStats);
      document.getElementById("cat-barra-filtros")?.classList.toggle("d-none", ehStats);

      if (ehStats) {
        catalogoView.renderGraficos();
      } else if (ehTabela) {
        catalogoView.renderTabelaCatalogo();
      }
    });
  });

  // Toggle da dimensão do gráfico de rosca
  document.querySelectorAll(".cat-toggle-dist").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cat-toggle-dist").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      catalogoView.dimensaoDistribuicao = btn.dataset.dim || "tipo";
      catalogoView.renderGraficoDistribuicao();
    });
  });

  // Filtros compartilhados
  const aplicarFiltros = () => {
    catalogoView.filtros.busca = document.getElementById("cat-filtro-busca")?.value || "";
    catalogoView.filtros.tipoId = document.getElementById("cat-filtro-tipo")?.value || "";
    catalogoView.filtros.statusId = document.getElementById("cat-filtro-status")?.value || "";
    catalogoView.filtros.plataformaId = document.getElementById("cat-filtro-plataforma")?.value || "";
    catalogoView.filtros.ordenacao = document.getElementById("cat-filtro-ordenacao")?.value || "recentes";
    catalogoView.filtros.apenasComNota = Boolean(document.getElementById("cat-filtro-com-nota")?.checked);
    catalogoView.filtros.apenasReassistidos = Boolean(document.getElementById("cat-filtro-reassistidos")?.checked);
    catalogoView.paginaAtualColecao = 1;
    catalogoView.aplicarFiltrosERenderizar();
  };

  ["cat-filtro-busca"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", aplicarFiltros);
  });
  [
    "cat-filtro-tipo",
    "cat-filtro-status",
    "cat-filtro-plataforma",
    "cat-filtro-ordenacao",
    "cat-filtro-com-nota",
    "cat-filtro-reassistidos"
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", aplicarFiltros);
  });

  document.getElementById("cat-btn-limpar-filtros")?.addEventListener("click", () => {
    ["cat-filtro-busca", "cat-filtro-tipo", "cat-filtro-status", "cat-filtro-plataforma"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    const ord = document.getElementById("cat-filtro-ordenacao");
    if (ord) ord.value = "recentes";
    const nota = document.getElementById("cat-filtro-com-nota");
    if (nota) nota.checked = false;
    const reas = document.getElementById("cat-filtro-reassistidos");
    if (reas) reas.checked = false;
    aplicarFiltros();
  });

  // Pesquisa no TMDB
  const searchInput = document.getElementById("search-input");
  const searchButton = document.getElementById("search-button");

  const dispararBuscaTMDB = () => {
    const query = searchInput?.value?.trim() || "";
    if (!query) {
      catalogoView.mostrarFeedbackTMDB("Digite o nome de um filme ou série para pesquisar.", "warning");
      searchInput?.focus();
      return;
    }
    catalogoView.renderizarCardsBusca(query, "results-grid");
  };

  searchButton?.addEventListener("click", dispararBuscaTMDB);
  searchInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      dispararBuscaTMDB();
    }
  });

  // Gestão de Tipos, Status e Plataformas (sem alert e com IDs padronizados)
  vincularCatalogo({
    inputId: "input-id-tipos",
    inputDescricao: "descricao-tipos",
    inputCor: "cor-tipos",
    selectIcone: "icone-tipos",
    previewId: "preview-tipos",
    btnAdicionar: "adiciona-tipo",
    btnCancelar: "cancelar-tipo",
    erroId: "erro-tipo",
    mensagemVazio: "Informe o nome do tipo de mídia.",
    salvarFn: ({ id, descricao, cor, icone }) =>
      tipoView.salvarTipo({ id, descricao, tipo: "Catalogo", cor, icone }, "Catalogo"),
    renderFn: () => tipoView.renderCardTipos("lista-tipo", "Catalogo"),
    resetFn: () => tipoView.resetarFormulario(),
    aoAlterar: aoAlterarAuxiliar
  });

  vincularCatalogo({
    inputId: "input-id-status",
    inputDescricao: "descricao-status",
    inputCor: "cor-status",
    selectIcone: "icone-status",
    previewId: "preview-status",
    btnAdicionar: "adiciona-status",
    btnCancelar: "cancelar-status",
    erroId: "erro-status",
    mensagemVazio: "Informe o nome do status.",
    salvarFn: ({ id, descricao, cor, icone }) =>
      statusView.salvarStatus({ id, descricao, tipo: "Catalogo", cor, icone }, "Catalogo"),
    renderFn: () => statusView.renderCardStatus("lista-status", "Catalogo"),
    resetFn: () => statusView.resetarFormulario(),
    aoAlterar: aoAlterarAuxiliar
  });

  vincularCatalogo({
    inputId: "input-id-plataformas",
    inputDescricao: "descricao-plataformas",
    inputCor: "cor-plataformas",
    selectIcone: "icone-plataformas",
    previewId: "preview-plataformas",
    btnAdicionar: "adiciona-plataforma",
    btnCancelar: "cancelar-plataforma",
    erroId: "erro-plataforma",
    mensagemVazio: "Informe o nome da plataforma.",
    salvarFn: ({ id, descricao, cor, icone }) =>
      plataformaView.salvarPlataforma({ id, descricao, tipo: "Catalogo", cor, icone }, "Catalogo"),
    renderFn: () => plataformaView.renderCardPlataformas("lista-plataforma", "Catalogo"),
    resetFn: () => plataformaView.resetarFormulario(),
    aoAlterar: aoAlterarAuxiliar
  });
}