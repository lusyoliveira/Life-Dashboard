import "./Utils/bootstrap.js";
import utils from "./Utils/utils.js";
import { COR_PADRAO, ICONE_PADRAO, vincularPreviewAparencia } from "./Utils/aparencia.js";
import { AgendaViewModel } from "./modulos/agenda/AgendaViewModel.js";
import { AgendaView } from "./modulos/agenda/AgendaView.js";
import { CategoriaViewModel } from "./modulos/categorias/CategoriasViewModel.js";
import { CategoriasView } from "./modulos/categorias/CategoriasView.js";
import { StatusViewModel } from "./modulos/status/StatusViewModel.js";
import { StatusView } from "./modulos/status/StatusView.js";
import { TipoViewModel } from "./modulos/tipos/TipoViewModel.js";
import { TiposView } from "./modulos/tipos/TiposView.js";
import { GrupoViewModel } from "./modulos/grupos/GruposViewModel.js";
import { GruposView } from "./modulos/grupos/GruposView.js";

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

export async function inicializarAgenda() {
  const vm = new AgendaViewModel();
  const agendaView = new AgendaView(vm);

  const aoAlterarCatalogo = async () => {
    await agendaView.atualizarVisualizacoes();
  };

  const categoriaVM = new CategoriaViewModel();
  const categoriaView = new CategoriasView(categoriaVM, { onAlterado: aoAlterarCatalogo });

  const statusVM = new StatusViewModel();
  const statusView = new StatusView(statusVM, { onAlterado: aoAlterarCatalogo });

  const tipoVM = new TipoViewModel();
  const tipoView = new TiposView(tipoVM, { onAlterado: aoAlterarCatalogo });

  const grupoVM = new GrupoViewModel();
  const grupoView = new GruposView(grupoVM, { onAlterado: aoAlterarCatalogo });

  agendaView.formHTML = await utils.carregarFormulario("/pages/partials/formAgenda.html");

  await Promise.all([
    grupoView.renderCardGrupos("lista-grupo", "Agenda"),
    categoriaView.renderCardCategorias("lista-categoria", "Agenda"),
    statusView.renderCardStatus("lista-status", "Geral"),
    tipoView.renderCardTipos("lista-tipo", "Agenda")
  ]);

  await vm.gerarRecorrenciasAgenda();
  await agendaView.atualizarVisualizacoes();

  // Botão novo agendamento
  document.getElementById("adicionarAgenda")?.addEventListener("click", async () => {
    await agendaView.abrirModalCriarAgenda();
  });

  // Exportar CSV
  document.getElementById("agendaExportarCsv")?.addEventListener("click", () => {
    agendaView.exportarCSV();
  });

  // Navegação do mês de referência
  const atualizarMesReferencia = (delta) => {
    if (delta === 0) {
      const hoje = new Date();
      agendaView.anoRef = hoje.getFullYear();
      agendaView.mesRef = hoje.getMonth();
    } else {
      const alvo = new Date(agendaView.anoRef, agendaView.mesRef + delta, 1);
      agendaView.anoRef = alvo.getFullYear();
      agendaView.mesRef = alvo.getMonth();
    }
    agendaView.atualizarLabelMesReferencia();
    agendaView.renderEstatisticas();
    if (agendaView.filtros.periodo === "mes") {
      agendaView.renderTabelaAgenda();
    }
  };

  document.getElementById("agendaMesAnterior")?.addEventListener("click", () => atualizarMesReferencia(-1));
  document.getElementById("agendaMesProximo")?.addEventListener("click", () => atualizarMesReferencia(1));
  document.getElementById("agendaMesAno")?.addEventListener("click", () => atualizarMesReferencia(0));

  // Alternância entre Visão Geral e Calendário
  let calendarioRenderizado = false;
  document.querySelectorAll("[data-agenda-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const modo = btn.dataset.agendaView;
      document.querySelectorAll("[data-agenda-view]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const secGeral = document.getElementById("agenda-secao-geral");
      const secCal = document.getElementById("agenda-secao-calendario");
      const ehCal = modo === "calendario";

      secGeral?.classList.toggle("d-none", ehCal);
      secCal?.classList.toggle("d-none", !ehCal);

      if (ehCal) {
        if (!calendarioRenderizado) {
          agendaView.renderCalendario("calendario-agenda", { mostrarAtalhoPagina: false });
          calendarioRenderizado = true;
        } else {
          agendaView.preencherCalendario(
            agendaView.calendarioAtivo?.mes ?? agendaView.mesRef,
            agendaView.calendarioAtivo?.ano ?? agendaView.anoRef,
            "calendario-agenda"
          );
        }
      }
    });
  });

  // Alternância do gráfico de distribuição (Categoria / Tipo / Status / Grupo)
  document.querySelectorAll(".agenda-toggle-dist").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".agenda-toggle-dist").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      agendaView.dimensaoDistribuicao = btn.dataset.dim;
      agendaView.renderGraficoDistribuicao();
    });
  });

  // Alternância do Radar rápido (Próximos / Atrasados)
  document.querySelectorAll(".agenda-toggle-radar").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".agenda-toggle-radar").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      agendaView.modoRadar = btn.dataset.radar;
      agendaView.renderProximosCompromissos("proximos-compromissos", 10);
    });
  });

  // Filtros da tabela de agendamentos
  const aplicarFiltros = () => {
    agendaView.filtros.busca = document.getElementById("agenda-filtro-busca")?.value || "";
    agendaView.filtros.periodo = document.getElementById("agenda-filtro-periodo")?.value || "todos";
    agendaView.filtros.grupoId = document.getElementById("agenda-filtro-grupo")?.value || "";
    agendaView.filtros.categoriaId = document.getElementById("agenda-filtro-categoria")?.value || "";
    agendaView.filtros.tipoId = document.getElementById("agenda-filtro-tipo")?.value || "";
    agendaView.filtros.statusId = document.getElementById("agenda-filtro-status")?.value || "";
    agendaView.filtros.apenasRecorrentes = Boolean(document.getElementById("agenda-filtro-recorrente")?.checked);
    agendaView.renderTabelaAgenda();
  };

  document.getElementById("agenda-filtro-busca")?.addEventListener("input", aplicarFiltros);
  document.getElementById("agenda-filtro-periodo")?.addEventListener("change", aplicarFiltros);
  document.getElementById("agenda-filtro-grupo")?.addEventListener("change", aplicarFiltros);
  document.getElementById("agenda-filtro-categoria")?.addEventListener("change", aplicarFiltros);
  document.getElementById("agenda-filtro-tipo")?.addEventListener("change", aplicarFiltros);
  document.getElementById("agenda-filtro-status")?.addEventListener("change", aplicarFiltros);
  document.getElementById("agenda-filtro-recorrente")?.addEventListener("change", aplicarFiltros);

  document.getElementById("agendaLimparFiltros")?.addEventListener("click", () => {
    const busca = document.getElementById("agenda-filtro-busca");
    const periodo = document.getElementById("agenda-filtro-periodo");
    const grupo = document.getElementById("agenda-filtro-grupo");
    const cat = document.getElementById("agenda-filtro-categoria");
    const tipo = document.getElementById("agenda-filtro-tipo");
    const status = document.getElementById("agenda-filtro-status");
    const rec = document.getElementById("agenda-filtro-recorrente");

    if (busca) busca.value = "";
    if (periodo) periodo.value = "todos";
    if (grupo) grupo.value = "";
    if (cat) cat.value = "";
    if (tipo) tipo.value = "";
    if (status) status.value = "";
    if (rec) rec.checked = false;

    aplicarFiltros();
  });

  // Gerenciador genérico inline com cor e ícone
  const vincularCatalogo = ({
    inputDescId,
    inputIdId,
    inputCorId,
    selectIconeId,
    previewId,
    btnSalvarId,
    btnCancelarId,
    erroId,
    tipoGrupo,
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
      await salvarFn({ id, descricao, nome: descricao, cor, icone, Tipo: tipoGrupo, tipo: tipoGrupo });
      await renderFn();
      resetFn();
      await agendaView.atualizarVisualizacoes();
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
    inputDescId: "descricao-grupos",
    inputIdId: "input-id-grupos",
    inputCorId: "cor-grupos",
    selectIconeId: "icone-grupos",
    previewId: "preview-grupos",
    btnSalvarId: "adiciona-grupo",
    btnCancelarId: "cancelar-grupo",
    erroId: "grupo-erro",
    tipoGrupo: "Agenda",
    mensagemVazio: "Informe o nome do grupo.",
    salvarFn: (item) => grupoView.salvarGrupo(item),
    renderFn: () => grupoView.renderCardGrupos("lista-grupo", "Agenda, Geral"),
    resetFn: () => grupoView.resetarFormulario()
  });

  vincularCatalogo({
    inputDescId: "descricao-categoria",
    inputIdId: "input-id-categoria",
    inputCorId: "cor-categoria",
    selectIconeId: "icone-categoria",
    previewId: "preview-categoria",
    btnSalvarId: "adiciona-categoria",
    btnCancelarId: "cancelar-categoria",
    erroId: "categoria-erro",
    tipoGrupo: "Agenda",
    mensagemVazio: "Informe o nome da categoria.",
    salvarFn: (item) => categoriaView.salvarCategoria(item),
    renderFn: () => categoriaView.renderCardCategorias("lista-categoria", "Agenda"),
    resetFn: () => categoriaView.resetarFormulario()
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
    tipoGrupo: "Geral",
    mensagemVazio: "Informe o nome do status.",
    salvarFn: (item) => statusView.salvarStatus(item),
    renderFn: () => statusView.renderCardStatus("lista-status", "Geral"),
    resetFn: () => statusView.resetarFormulario()
  });

  vincularCatalogo({
    inputDescId: "descricao-tipos",
    inputIdId: "input-id-tipos",
    inputCorId: "cor-tipos",
    selectIconeId: "icone-tipos",
    previewId: "preview-tipos",
    btnSalvarId: "adiciona-tipo",
    btnCancelarId: "cancelar-tipo",
    erroId: "tipo-erro",
    tipoGrupo: "Agenda",
    mensagemVazio: "Informe o nome do tipo.",
    salvarFn: (item) => tipoView.salvarTipo(item),
    renderFn: () => tipoView.renderCardTipos("lista-tipo", "Agenda"),
    resetFn: () => tipoView.resetarFormulario()
  });
}