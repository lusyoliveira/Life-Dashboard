import "./Utils/bootstrap.js";
import utils from "./Utils/utils.js";
import { EstudoViewModel } from "./modulos/estudo/EstudoViewModel.js";
import { EstudoView } from "./modulos/estudo/EstudoView.js";
import { PlataformaViewModel } from "./modulos/plataformas/PlataformasViewModel.js";
import { PlataformasView } from "./modulos/plataformas/PlataformasView.js";
import { AreaViewModel } from "./modulos/areas/AreasViewModel.js";
import { AreasView } from "./modulos/areas/AreasView.js";
import { StatusViewModel } from "./modulos/status/StatusViewModel.js";
import { StatusView } from "./modulos/status/StatusView.js";
import { COR_PADRAO, ICONE_PADRAO, vincularPreviewAparencia } from "./Utils/aparencia.js";

function exibirErroInline(elId, mensagem) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (mensagem) {
    el.textContent = mensagem;
    el.classList.remove("d-none");
  } else {
    el.textContent = "";
    el.classList.add("d-none");
  }
}

export async function inicializarEstudo() {
  const vm = new EstudoViewModel();
  const estudoView = new EstudoView(vm);

  const aoAlterarCatalogo = async () => {
    await estudoView.atualizarVisualizacoes();
  };

  const areasVM = new AreaViewModel();
  const areasView = new AreasView(areasVM, { onAlterado: aoAlterarCatalogo });

  const plataformaVM = new PlataformaViewModel();
  const plataformaView = new PlataformasView(plataformaVM, { onAlterado: aoAlterarCatalogo });

  const statusVM = new StatusViewModel();
  const statusView = new StatusView(statusVM, { onAlterado: aoAlterarCatalogo });

  estudoView.formHTML = await utils.carregarFormulario("/pages/partials/formCurso.html");

  await Promise.all([
    areasView.renderCardAreas("lista-areas"),
    plataformaView.renderCardPlataformas("lista-plataforma", "Cursos"),
    statusView.renderCardStatus("lista-status", "Geral")
  ]);

  await estudoView.atualizarVisualizacoes();

  // Novo curso
  document.getElementById("adicionarCurso")?.addEventListener("click", async () => {
    await estudoView.abrirModalCriarCursos();
  });

  // Exportar CSV
  document.getElementById("estudoExportarCsv")?.addEventListener("click", () => {
    estudoView.exportarCSV();
  });

  // Alternância entre Visão geral e Cronograma/Plano
  document.querySelectorAll("[data-estudo-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const modo = btn.dataset.estudoView;
      document.querySelectorAll("[data-estudo-view]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const ehPlano = modo === "plano";
      document.getElementById("estudo-secao-geral")?.classList.toggle("d-none", ehPlano);
      document.getElementById("estudo-secao-plano")?.classList.toggle("d-none", !ehPlano);

      if (ehPlano) {
        const stats = vm.calcularEstatisticas(estudoView.areasCache);
        estudoView.renderCronogramaSemanal(stats);
        estudoView.renderPlanoPorArea(stats.resumoAreas);
      }
    });
  });

  // Alternância da rosca de distribuição
  document.querySelectorAll(".estudo-toggle-dist").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".estudo-toggle-dist").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      estudoView.dimensaoDistribuicao = btn.dataset.dim;
      estudoView.renderGraficoDistribuicao();
    });
  });

  // Alternância do gráfico de investimento
  document.querySelectorAll(".estudo-toggle-inv").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".estudo-toggle-inv").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      estudoView.dimensaoInvestimento = btn.dataset.inv;
      estudoView.renderGraficoInvestimento();
    });
  });

  // Filtros da tabela de cursos
  const aplicarFiltros = () => {
    estudoView.filtros.busca = document.getElementById("estudo-filtro-busca")?.value || "";
    estudoView.filtros.areaId = document.getElementById("estudo-filtro-area")?.value || "";
    estudoView.filtros.plataformaId = document.getElementById("estudo-filtro-plataforma")?.value || "";
    estudoView.filtros.statusId = document.getElementById("estudo-filtro-status")?.value || "";
    estudoView.filtros.apenasCertificados = Boolean(document.getElementById("estudo-filtro-certificado")?.checked);
    estudoView.filtros.apenasGratuitos = Boolean(document.getElementById("estudo-filtro-gratuito")?.checked);

    const stats = vm.calcularEstatisticas(estudoView.areasCache);
    estudoView.renderCardsAreas(stats.resumoAreas);
    estudoView.renderTabelaCursos();
  };

  document.getElementById("estudo-filtro-busca")?.addEventListener("input", aplicarFiltros);
  document.getElementById("estudo-filtro-area")?.addEventListener("change", aplicarFiltros);
  document.getElementById("estudo-filtro-plataforma")?.addEventListener("change", aplicarFiltros);
  document.getElementById("estudo-filtro-status")?.addEventListener("change", aplicarFiltros);
  document.getElementById("estudo-filtro-certificado")?.addEventListener("change", aplicarFiltros);
  document.getElementById("estudo-filtro-gratuito")?.addEventListener("change", aplicarFiltros);

  document.getElementById("estudoLimparFiltros")?.addEventListener("click", () => {
    const idsSelect = ["estudo-filtro-busca", "estudo-filtro-area", "estudo-filtro-plataforma", "estudo-filtro-status"];
    idsSelect.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    const cert = document.getElementById("estudo-filtro-certificado");
    const grat = document.getElementById("estudo-filtro-gratuito");
    if (cert) cert.checked = false;
    if (grat) grat.checked = false;
    aplicarFiltros();
  });

  // Gerenciador inline reutilizável para Plataformas, Status e Áreas
  const vincularCatalogo = ({
    inputDescId,
    inputIdId,
    inputCorId,
    selectIconeId,
    previewId,
    btnSalvarId,
    btnCancelarId,
    erroId,
    mensagemVazio,
    salvarFn,
    renderFn,
    resetFn
  }) => {
    const inputDesc = document.getElementById(inputDescId);
    const inputId = document.getElementById(inputIdId);
    const inputCor = document.getElementById(inputCorId);
    const selectIcone = document.getElementById(selectIconeId);
    const previewEl = document.getElementById(previewId);
    const btnSalvar = document.getElementById(btnSalvarId);
    const btnCancelar = document.getElementById(btnCancelarId);

    vincularPreviewAparencia(inputCor, selectIcone, previewEl);

    const salvar = async () => {
      const descricao = inputDesc?.value.trim() || "";
      const id = inputId?.value || null;
      const cor = inputCor?.value || COR_PADRAO;
      const icone = selectIcone?.value || ICONE_PADRAO;

      if (!descricao) {
        exibirErroInline(erroId, mensagemVazio);
        inputDesc?.focus();
        return;
      }

      exibirErroInline(erroId, "");
      await salvarFn({ id, descricao, cor, icone });
      await renderFn();
      resetFn();
      await estudoView.atualizarVisualizacoes();
    };

    btnSalvar?.addEventListener("click", async (e) => {
      e.preventDefault();
      await salvar();
    });

    inputDesc?.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        await salvar();
      } else if (e.key === "Escape") {
        exibirErroInline(erroId, "");
        resetFn();
      }
    });

    inputDesc?.addEventListener("input", () => exibirErroInline(erroId, ""));

    btnCancelar?.addEventListener("click", () => {
      exibirErroInline(erroId, "");
      resetFn();
    });
  };

  vincularCatalogo({
    inputDescId: "descricao-plataformas",
    inputIdId: "input-id-plataformas",
    inputCorId: "cor-plataformas",
    selectIconeId: "icone-plataformas",
    previewId: "preview-plataformas",
    btnSalvarId: "adiciona-plataforma",
    btnCancelarId: "cancelar-plataforma",
    erroId: "plataforma-erro",
    mensagemVazio: "Informe o nome da plataforma.",
    salvarFn: ({ id, descricao, cor, icone }) =>
      plataformaView.salvarPlataforma({ id, descricao, Tipo: "Cursos", cor, icone }),
    renderFn: () => plataformaView.renderCardPlataformas("lista-plataforma", "Cursos"),
    resetFn: () => plataformaView.resetarFormulario()
  });

  vincularCatalogo({
    inputDescId: "descricao-status",
    inputIdId: "input-id-status",
    inputCorId: "cor-status",
    selectIconeId: "icone-status",
    previewId: "preview-status",
    btnSalvarId: "adiciona-status",
    btnCancelarId: "cancelar-status",
    erroId: "status-erro",
    mensagemVazio: "Informe o nome do status.",
    salvarFn: ({ id, descricao, cor, icone }) =>
      statusView.salvarStatus({ id, descricao, Tipo: "Geral", cor, icone }),
    renderFn: () => statusView.renderCardStatus("lista-status", "Geral"),
    resetFn: () => statusView.resetarFormulario()
  });

  vincularCatalogo({
    inputDescId: "descricao-areas",
    inputIdId: "input-id-areas",
    inputCorId: "cor-areas",
    selectIconeId: "icone-areas",
    previewId: "preview-areas",
    btnSalvarId: "adiciona-areas",
    btnCancelarId: "cancelar-areas",
    erroId: "areas-erro",
    mensagemVazio: "Informe o nome da área.",
    salvarFn: ({ id, descricao, cor, icone }) =>
      areasView.salvarArea({ id, descricao, cor, icone }),
    renderFn: () => areasView.renderCardAreas("lista-areas"),
    resetFn: () => areasView.resetarFormulario()
  });
}