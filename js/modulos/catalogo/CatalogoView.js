import utils from "../../Utils/utils.js";
import TemporadaView from "./TemporadasView.js";
import { StatusViewModel } from "../status/StatusViewModel.js";
import { PlataformaViewModel } from "../plataformas/PlataformasViewModel.js";
import { TipoViewModel } from "../tipos/TipoViewModel.js";
import {
  graficoCatalogoAssistidosPorAno,
  graficoCatalogoComparativoNotas,
  graficoCatalogoDistribuicao,
  graficoCatalogoEvolucao,
  graficoCatalogoNotasDistribuicao,
  graficoCatalogoPorAnoLancamento
} from "../../componentes/graficos/GraficosFactory.js";
import { CORES_GRAFICOS } from "../../componentes/graficos/coresGraficos.js";
import { criarDataTable } from "../../componentes/tabelas/DataTable.js";
import { abrirModalAcao } from "../../Utils/modal.js";
import Catalogo from "./catalogoModel.js";
import apiMAL from "../../integracoes/MyAnimeList.js";
import {
  renderEtiquetaComIconeHTML,
  renderIconeColoridoHTML
} from "../../Utils/aparencia.js";

function escapar(texto) {
  return utils.escaparHTML(texto);
}

function obterIconeTipo(tipo = "") {
  const t = String(tipo)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (t.includes("manga")) return "bi-journal-bookmark";
  if (t.includes("livro") || t.includes("novel") || t.includes("book")) return "bi-book";
  if (t.includes("filme")) return "bi-film";
  if (t.includes("anime")) return "bi-stars";
  if (t.includes("document")) return "bi-camera-reels";
  if (t.includes("serie")) return "bi-tv";
  if (t.includes("desenho")) return "bi-palette";
  if (t.includes("reality")) return "bi-broadcast";
  if (t.includes("show")) return "bi-music-note-beamed";
  return "bi-collection-play";
}

function obterCorStatusTexto(vm, item) {
  if (vm.ehConcluido(item)) return "text-success";
  if (vm.ehAssistindo(item)) return "text-primary";
  if (vm.ehPausado(item)) return "text-warning";
  if (vm.ehDropado(item)) return "text-danger";
  return "text-body-secondary";
}

function formatarDataInput(valor) {
  if (!valor) return "";
  const d = utils.parseDataLocal(valor);
  if (!d) return "";
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

export class CatalogoView {
  constructor(vm, temporadaVM = new TemporadaView()) {
    this.vm = vm;
    this.temporadaVM = temporadaVM;
    this.statusVM = new StatusViewModel();
    this.plataformaVM = new PlataformaViewModel();
    this.tipoVM = new TipoViewModel();
    this.paginaAtualColecao = 1;
    this.itensPorPaginaColecao = 12;
    this.resultadosBuscaTMDB = [];
    this.termoBuscaTMDB = "";
    this.paginaAtualBusca = 1;
    this.itensPorPaginaBusca = 4;
    this.dimensaoDistribuicao = "tipo";
    this.abaAtiva = "colecao";
    this.filtros = {
      busca: "",
      tipoId: "",
      statusId: "",
      plataformaId: "",
      apenasComNota: false,
      apenasReassistidos: false,
      ordenacao: "recentes"
    };
    this.listaFiltradaAtual = [];
    this.registrarEventosTabela();
    this.registrarEventosColecao();
  }

  mostrarFeedbackTMDB(mensagem, tipo = "danger") {
    const el = document.getElementById("cat-tmdb-feedback");
    if (!el) return;
    if (!mensagem) {
      el.className = "alert py-2 px-3 small d-none mt-2 mb-0";
      el.textContent = "";
      return;
    }
    el.className = `alert alert-${tipo} py-2 px-3 small mt-2 mb-0`;
    el.textContent = mensagem;
  }

  mostrarFeedbackMAL(mensagem, tipo = "info") {
    const el = document.getElementById("cat-mal-feedback");
    if (!el) return;
    if (!mensagem) {
      el.className = "alert py-2 px-3 small d-none mt-2 mb-0";
      el.textContent = "";
      return;
    }
    el.className = `alert alert-${tipo} py-2 px-3 small mt-2 mb-0`;
    el.textContent = mensagem;
  }

  exibirRetornoMALSync(malSync) {
    if (!malSync) return;
    if (malSync.skipped) {
      if (malSync.reason === "nao_autenticado" && malSync.mensagem) {
        this.mostrarFeedbackMAL(malSync.mensagem, "warning");
      }
      return;
    }
    if (malSync.ok) {
      this.mostrarFeedbackMAL(malSync.mensagem || "Alteração sincronizada com o MyAnimeList.", "success");
    } else if (malSync.mensagem) {
      this.mostrarFeedbackMAL(
        `Salvo localmente, mas não foi possível sincronizar com o MyAnimeList: ${malSync.mensagem}`,
        "warning"
      );
    }
  }

  async atualizarBarraMAL() {
    const bar = document.getElementById("cat-mal-bar");
    const texto = document.getElementById("cat-mal-status-texto");
    const btnSync = document.getElementById("btn-sync-mal-catalogo");
    if (!bar || !texto) return;

    try {
      const status = await apiMAL.obterStatus();
      if (!status?.ativaMAL) {
        bar.classList.add("d-none");
        this.mostrarFeedbackMAL("");
        return;
      }

      bar.classList.remove("d-none");
      const ultima = status.ultimaSincronizacaoMAL
        ? new Date(status.ultimaSincronizacaoMAL).toLocaleString("pt-BR")
        : "nunca sincronizado";

      if (status.connected && status.username) {
        texto.textContent = `Conectado como @${status.username} · Última sincronização: ${ultima}`;
        if (btnSync) btnSync.disabled = false;
      } else if (status.connected) {
        texto.textContent = `Conta conectada · Última sincronização: ${ultima}`;
        if (btnSync) btnSync.disabled = false;
      } else if (status.username) {
        texto.textContent = `Leitura de @${status.username} (conecte a conta nas Configurações para editar/excluir no MAL) · Última: ${ultima}`;
        if (btnSync) btnSync.disabled = false;
      } else {
        texto.textContent = "Integração ativa — conecte sua conta MyAnimeList nas Configurações para sincronizar.";
        if (btnSync) btnSync.disabled = true;
      }
    } catch {
      bar.classList.add("d-none");
    }
  }

  mostrarFeedbackForm(mensagem, tipo = "danger") {
    const el = document.getElementById("catalogo-form-feedback");
    if (!el) return;
    if (!mensagem) {
      el.className = "alert py-2 px-3 small d-none mb-3";
      el.textContent = "";
      return;
    }
    el.className = `alert alert-${tipo} py-2 px-3 small mb-3`;
    el.textContent = mensagem;
  }

  async obterStatusPorCategoria() {
    const status = await this.statusVM.obterStatus("Catalogo");
    const completo =
      status.find((s) => this.vm.ehConcluido({ Status: { descricao: s.Descricao } })) || null;
    const assistindo =
      status.find((s) => this.vm.normalizarTexto(s.Descricao) === "assistindo") ||
      status.find((s) => this.vm.ehAssistindo({ Status: { descricao: s.Descricao } })) ||
      status[0] ||
      null;
    return { completo, assistindo };
  }

  async alternarConclusao(id) {
    const item = this.vm.catalogo.find((c) => String(c.id) === String(id)) || (await this.vm.obterTituloPorID(id));
    if (!item) return;

    const { completo, assistindo } = await this.obterStatusPorCategoria();
    const res = this.vm.ehConcluido(item)
      ? await this.vm.alterarStatusTitulo(id, assistindo?.id ?? item.Status?.id, { reabrir: true })
      : await this.vm.alterarStatusTitulo(id, completo?.id ?? item.Status?.id, { marcarConcluido: true });
    this.exibirRetornoMALSync(res?.malSync);
    await this.atualizarVisualizacoes();
  }

  // ===== Eventos delegados =====
  registrarEventosTabela() {
    const tabela = document.getElementById("tabelaCatalogo");
    if (!tabela || tabela.dataset.eventosRegistrados === "1") return;
    tabela.dataset.eventosRegistrados = "1";

    tabela.addEventListener("click", async (e) => {
      const btnMais = e.target.closest(".btn-mais-ep");
      const btnConcluir = e.target.closest(".btn-concluir-cat");
      const btnRewatch = e.target.closest(".btn-rewatch-cat");
      const btnEditar = e.target.closest(".btn-editar");
      const btnExcluir = e.target.closest(".btn-excluir");

      if (btnMais) {
        const res = await this.vm.incrementarEpisodio(btnMais.dataset.id, 1);
        this.exibirRetornoMALSync(res?.malSync);
        await this.atualizarVisualizacoes();
      } else if (btnConcluir) {
        await this.alternarConclusao(btnConcluir.dataset.id);
      } else if (btnRewatch) {
        const res = await this.vm.registrarRewatch(btnRewatch.dataset.id);
        this.exibirRetornoMALSync(res?.malSync);
        await this.atualizarVisualizacoes();
      } else if (btnEditar) {
        await this.abrirModalEditarCatalogo(btnEditar.dataset.id);
      } else if (btnExcluir) {
        await this.abrirModalExcluirCatalogo(btnExcluir.dataset.id);
      }
    });
  }

  registrarEventosColecao() {
    const gridSalvo = document.getElementById("saved-grid");
    if (!gridSalvo || gridSalvo.dataset.eventosRegistrados === "1") return;
    gridSalvo.dataset.eventosRegistrados = "1";

    gridSalvo.addEventListener("click", async (e) => {
      const btnPag = e.target.closest(".btn-ir-pagina");
      if (btnPag) {
        const pagina = Number(btnPag.dataset.pagina);
        if (pagina >= 1) {
          this.paginaAtualColecao = pagina;
          this.renderizarColecao();
        }
        return;
      }

      const btnMais = e.target.closest(".btn-mais-ep");
      if (btnMais) {
        e.stopPropagation();
        const res = await this.vm.incrementarEpisodio(btnMais.dataset.id, 1);
        this.exibirRetornoMALSync(res?.malSync);
        await this.atualizarVisualizacoes();
        return;
      }

      const btnConcluir = e.target.closest(".btn-concluir-cat");
      if (btnConcluir) {
        e.stopPropagation();
        await this.alternarConclusao(btnConcluir.dataset.id);
        return;
      }

      const btnExcluir = e.target.closest(".btn-excluir");
      if (btnExcluir) {
        e.stopPropagation();
        await this.abrirModalExcluirCatalogo(btnExcluir.dataset.id);
        return;
      }

      const btnEditar = e.target.closest(".btn-editar");
      if (btnEditar) {
        e.stopPropagation();
        await this.abrirModalEditarCatalogo(btnEditar.dataset.id);
        return;
      }

      const cardAlvo = e.target.closest(".cat-media-card[data-id]");
      if (cardAlvo) {
        await this.abrirModalEditarCatalogo(cardAlvo.dataset.id);
      }
    });
  }

  // ===== Atualização completa da página =====
  async popularFiltros() {
    const [tipos, status, plataformas] = await Promise.all([
      this.tipoVM.obterTipos("Catalogo"),
      this.statusVM.obterStatus("Catalogo"),
      this.plataformaVM.obterPlataforma("Catalogo")
    ]);

    this.tiposCache = tipos;
    this.statusCache = status;

    const selTipo = document.getElementById("cat-filtro-tipo");
    const selStatus = document.getElementById("cat-filtro-status");
    const selPlat = document.getElementById("cat-filtro-plataforma");

    if (selTipo) {
      const val = this.filtros.tipoId;
      utils.popularSelect(tipos, "cat-filtro-tipo", { placeholder: "Todos os tipos", valorPadrao: val });
    }
    if (selStatus) {
      const val = this.filtros.statusId;
      utils.popularSelect(status, "cat-filtro-status", { placeholder: "Todos os status", valorPadrao: val });
    }
    if (selPlat) {
      const val = this.filtros.plataformaId;
      utils.popularSelect(plataformas, "cat-filtro-plataforma", { placeholder: "Todas as plataformas", valorPadrao: val });
    }
  }

  obterEstatisticas() {
    return this.vm.calcularEstatisticas({
      tipos: this.tiposCache || [],
      status: this.statusCache || []
    });
  }

  async atualizarVisualizacoes() {
    await this.vm.obterCatalogo();
    const stats = this.obterEstatisticas();

    this.renderKPIs(stats);
    this.renderInsights(stats);
    this.aplicarFiltrosERenderizar();
    this.renderResumoTipos(stats.resumoPorTipo);
    this.renderPorStatus(stats.ultimosPorStatus);
    this.renderTopSecao(stats);
    this.renderFrequentesSecao(stats);

    if (this.abaAtiva === "estatisticas") {
      this.renderGraficos(stats);
    }
  }

  aplicarFiltrosERenderizar() {
    this.listaFiltradaAtual = this.vm.filtrarCatalogo(this.filtros);

    const resumoEl = document.getElementById("cat-lista-resumo");
    if (resumoEl) {
      const total = this.vm.catalogo.length;
      const exibidos = this.listaFiltradaAtual.length;
      const eps = this.listaFiltradaAtual.reduce((acc, t) => acc + t.Episodios, 0);
      const assist = this.listaFiltradaAtual.reduce((acc, t) => acc + Math.min(t.Assistidos, t.Episodios || t.Assistidos), 0);
      const prefixo = exibidos === total ? `${total}` : `${exibidos} de ${total}`;
      const temLeitura = this.listaFiltradaAtual.some((t) => this.vm.ehLeitura(t));
      const unidade = temLeitura ? "ep./cap." : "episódios";
      resumoEl.textContent = `${prefixo} ${exibidos === 1 ? "título" : "títulos"} · ${assist}/${eps} ${unidade}`;
    }

    this.renderizarColecao();
    if (document.getElementById("tabelaCatalogo")) {
      this.renderTabelaCatalogo();
    }
  }

  // ===== KPIs e Insights =====
  renderKPIs(stats) {
    const elTotal = document.getElementById("kpi-cat-total");
    const elTotalMeta = document.getElementById("kpi-cat-total-meta");
    if (elTotal) elTotal.textContent = String(stats.totalTitulos);
    if (elTotalMeta) {
      elTotalMeta.textContent = `${stats.assistindo} assistindo · ${stats.planejados} planejados · ${stats.concluidos} completos`;
    }

    const elEp = document.getElementById("kpi-cat-episodios");
    const elEpBarra = document.getElementById("kpi-cat-episodios-barra");
    const elEpMeta = document.getElementById("kpi-cat-episodios-meta");
    if (elEp) elEp.textContent = `${stats.progressoGeral}%`;
    if (elEpBarra) {
      elEpBarra.style.width = `${stats.progressoGeral}%`;
      elEpBarra.setAttribute("aria-valuenow", String(stats.progressoGeral));
    }
    if (elEpMeta) {
      elEpMeta.textContent = `${stats.totalAssistidos}/${stats.totalEpisodios} ep. · ~${stats.horasAssistidas.toLocaleString("pt-BR")} h (${stats.diasAssistidos.toLocaleString("pt-BR")} dias)`;
    }

    const elNota = document.getElementById("kpi-cat-nota");
    const elNotaMeta = document.getElementById("kpi-cat-nota-meta");
    if (elNota) elNota.textContent = stats.mediaScore > 0 ? stats.mediaScore.toFixed(1) : "—";
    if (elNotaMeta) {
      if (stats.mediaTMDB > 0) {
        const diff = stats.diferencaCritica;
        const sinal = diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1);
        elNotaMeta.textContent = `TMDB ${stats.mediaTMDB.toFixed(1)} · ${sinal} de diferença`;
      } else {
        elNotaMeta.textContent = `${stats.avaliados} ${stats.avaliados === 1 ? "título avaliado" : "títulos avaliados"}`;
      }
    }

    const elConc = document.getElementById("kpi-cat-conclusao");
    const elConcMeta = document.getElementById("kpi-cat-conclusao-meta");
    if (elConc) elConc.textContent = `${stats.taxaConclusao}%`;
    if (elConcMeta) {
      elConcMeta.textContent = `${stats.concluidos} de ${stats.baseConclusao} iniciados · ${stats.totalReassistidos} reassistidos`;
    }
  }

  renderInsights(stats) {
    const strip = document.getElementById("cat-insights");
    if (!strip) return;

    const itens = [];
    if (stats.insights.tipoDominante) {
      itens.push(
        `<span class="agenda-insight-item"><i class="bi bi-collection text-primary me-1"></i>Mais frequente: <strong>${escapar(stats.insights.tipoDominante.nome)}</strong> (${stats.insights.tipoDominante.qtd})</span>`
      );
    }
    if (stats.insights.plataformaLider) {
      itens.push(
        `<span class="agenda-insight-item"><i class="bi bi-tv text-body-secondary me-1"></i>Plataforma líder: <strong>${escapar(stats.insights.plataformaLider.nome)}</strong> (${stats.insights.plataformaLider.qtd})</span>`
      );
    }
    if (stats.insights.melhorAvaliado) {
      itens.push(
        `<span class="agenda-insight-item"><i class="bi bi-trophy text-warning me-1"></i>Favorito: <strong>${escapar(stats.insights.melhorAvaliado.Titulo)}</strong> (${stats.insights.melhorAvaliado.Score.toFixed(1)})</span>`
      );
    }
    if (stats.episodiosAtivosRestantes > 0) {
      itens.push(
        `<span class="agenda-insight-item"><i class="bi bi-hourglass-split text-info me-1"></i>Restam <strong>${stats.episodiosAtivosRestantes} ep.</strong> nos em andamento</span>`
      );
    }
    if (stats.insights.decadaFavorita) {
      itens.push(
        `<span class="agenda-insight-item"><i class="bi bi-calendar3 text-success me-1"></i>Década mais vista: <strong>${escapar(stats.insights.decadaFavorita.nome)}</strong> (${stats.insights.decadaFavorita.qtd})</span>`
      );
    }
    if (stats.avaliados > 0 && stats.mediaTMDB > 0) {
      const perfil =
        stats.diferencaCritica > 0.3
          ? "acima da média TMDB"
          : stats.diferencaCritica < -0.3
          ? "mais exigente que o TMDB"
          : "em sintonia com o TMDB";
      itens.push(
        `<span class="agenda-insight-item"><i class="bi bi-star-half text-warning me-1"></i>Perfil: <strong>${perfil}</strong></span>`
      );
    }

    strip.innerHTML = itens.length
      ? itens.join("")
      : `<span class="small text-body-secondary">Adicione títulos para gerar estatísticas e destaques do seu catálogo.</span>`;
  }

  // ===== Gráficos =====
  renderGraficos(stats = this.obterEstatisticas()) {
    if (document.getElementById("graficoCatEvolucao")) {
      graficoCatalogoEvolucao("graficoCatEvolucao", stats.evolucaoMensal);
    }

    this.renderGraficoDistribuicao(stats);

    const wrapComp = document.getElementById("wrap-cat-comparativo");
    const emptyComp = document.getElementById("empty-cat-comparativo");
    if (document.getElementById("graficoCatComparativoNotas")) {
      if (!stats.comparativoNotasPorTipo.labels.length) {
        wrapComp?.classList.add("d-none");
        emptyComp?.classList.remove("d-none");
      } else {
        wrapComp?.classList.remove("d-none");
        emptyComp?.classList.add("d-none");
        graficoCatalogoComparativoNotas("graficoCatComparativoNotas", stats.comparativoNotasPorTipo);
      }
    }

    const wrapNotas = document.getElementById("wrap-cat-notas");
    const emptyNotas = document.getElementById("empty-cat-notas");
    if (document.getElementById("graficoCatNotasDistribuicao")) {
      const somaNotas = stats.distribuicaoNotas.data.reduce((a, b) => a + b, 0);
      if (somaNotas === 0) {
        wrapNotas?.classList.add("d-none");
        emptyNotas?.classList.remove("d-none");
      } else {
        wrapNotas?.classList.remove("d-none");
        emptyNotas?.classList.add("d-none");
        graficoCatalogoNotasDistribuicao("graficoCatNotasDistribuicao", stats.distribuicaoNotas);
      }
    }

    const wrapAssAno = document.getElementById("wrap-cat-assistidos-ano");
    const emptyAssAno = document.getElementById("empty-cat-assistidos-ano");
    if (document.getElementById("graficoCatAssistidosAno")) {
      if (!stats.assistidosPorAno.labels.length) {
        wrapAssAno?.classList.add("d-none");
        emptyAssAno?.classList.remove("d-none");
      } else {
        wrapAssAno?.classList.remove("d-none");
        emptyAssAno?.classList.add("d-none");
        graficoCatalogoAssistidosPorAno("graficoCatAssistidosAno", stats.assistidosPorAno);
      }
    }

    const wrapAnoLanc = document.getElementById("wrap-cat-ano-lancamento");
    const emptyAnoLanc = document.getElementById("empty-cat-ano-lancamento");
    if (document.getElementById("graficoCatAnoLancamento")) {
      if (!stats.porAnoLancamento.labels.length) {
        wrapAnoLanc?.classList.add("d-none");
        emptyAnoLanc?.classList.remove("d-none");
      } else {
        wrapAnoLanc?.classList.remove("d-none");
        emptyAnoLanc?.classList.add("d-none");
        graficoCatalogoPorAnoLancamento("graficoCatAnoLancamento", stats.porAnoLancamento);
      }
    }
  }

  renderGraficoDistribuicao(stats = this.obterEstatisticas()) {
    const canvas = document.getElementById("graficoCatDistribuicao");
    if (!canvas) return;

    const dados =
      this.dimensaoDistribuicao === "status"
        ? stats.porStatus
        : this.dimensaoDistribuicao === "plataforma"
        ? stats.porPlataforma
        : stats.porTipo;

    const wrap = document.getElementById("wrap-cat-rosca");
    const empty = document.getElementById("empty-cat-rosca");
    const totalEl = document.getElementById("total-cat-rosca");
    const legendaEl = document.getElementById("legenda-cat-ranking");

    if (!dados.labels.length || dados.total === 0) {
      wrap?.classList.add("d-none");
      empty?.classList.remove("d-none");
      return;
    }

    wrap?.classList.remove("d-none");
    empty?.classList.add("d-none");
    if (totalEl) totalEl.textContent = String(dados.total);

    graficoCatalogoDistribuicao("graficoCatDistribuicao", dados);

    if (legendaEl) {
      legendaEl.innerHTML = dados.labels
        .slice(0, 5)
        .map((label, idx) => {
          const val = dados.data[idx] || 0;
          const pct = dados.total > 0 ? Math.round((val / dados.total) * 100) : 0;
          const cor = CORES_GRAFICOS[idx % CORES_GRAFICOS.length];
          return `
            <div>
              <div class="d-flex justify-content-between align-items-center small mb-1">
                <span class="d-flex align-items-center gap-2 text-truncate pe-2">
                  <span class="fin-cat-swatch" style="background-color:${cor};"></span>
                  <span class="text-truncate">${escapar(label)}</span>
                </span>
                <span class="tabular-nums text-body-secondary text-nowrap">${val} · ${pct}%</span>
              </div>
              <div class="progress fin-cat-bar">
                <div class="progress-bar" style="width:${pct}%; background-color:${cor};"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }
  }

  // ===== Resumo por Tipo =====
  renderResumoTipos(resumoPorTipo = []) {
    const container = document.getElementById("cat-resumo-tipos");
    if (!container) return;

    if (!resumoPorTipo.length) {
      container.innerHTML = `<div class="col-12 small text-body-secondary">Nenhum título cadastrado ainda.</div>`;
      return;
    }

    container.innerHTML = resumoPorTipo
      .map((item) => {
        const icone = item.icone || obterIconeTipo(item.tipo);
        const total = item.total || 1;
        const pComp = Math.round((item.concluidos / total) * 100);
        const pAssis = Math.round((item.assistindo / total) * 100);
        const pPaus = Math.round((item.pausados / total) * 100);
        const pPlan = Math.round((item.planejados / total) * 100);
        const pDrop = Math.round((item.dropados / total) * 100);

        return `
          <div class="col-12 col-sm-6 col-xl-3">
            <div class="fin-panel h-100 p-3">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="fw-semibold d-flex align-items-center gap-2">
                  ${item.cor || item.icone
                    ? renderIconeColoridoHTML(icone, item.cor, { tamanho: "xs" })
                    : `<i class="bi ${icone} text-primary"></i>`}${escapar(item.tipo)}
                </span>
                <span class="small text-body-secondary tabular-nums">${item.total} ${item.total === 1 ? "título" : "títulos"}</span>
              </div>

              <div class="d-flex justify-content-between small text-body-secondary tabular-nums mb-2">
                <span>Nota média: <strong class="text-body-emphasis">${item.mediaScore > 0 ? item.mediaScore.toFixed(1) : "—"}</strong></span>
                <span>~${item.horas.toLocaleString("pt-BR")} h</span>
              </div>

              <div class="progress-stacked mb-2" style="height: 6px;">
                <div class="progress" style="width:${pComp}%"><div class="progress-bar bg-success"></div></div>
                <div class="progress" style="width:${pAssis}%"><div class="progress-bar bg-primary"></div></div>
                <div class="progress" style="width:${pPaus}%"><div class="progress-bar bg-warning"></div></div>
                <div class="progress" style="width:${pPlan}%"><div class="progress-bar bg-secondary"></div></div>
                <div class="progress" style="width:${pDrop}%"><div class="progress-bar bg-danger"></div></div>
              </div>

              <div class="d-flex flex-wrap column-gap-2 justify-content-between small text-body-secondary tabular-nums">
                <span><i class="bi bi-circle-fill text-success me-1 cat-dot-xs"></i>${item.concluidos} compl.</span>
                <span><i class="bi bi-circle-fill text-primary me-1 cat-dot-xs"></i>${item.assistindo} ativos</span>
                <span><i class="bi bi-circle-fill text-secondary me-1 cat-dot-xs"></i>${item.planejados} plan.</span>
              </div>
              <div class="small text-body-secondary tabular-nums mt-2 pt-2 border-top d-flex justify-content-between">
                <span>${item.assistidos}/${item.episodios} ${this.vm.ehLeitura(item.tipo) ? "cap." : "ep."}</span>
                <span>${item.reassistidos} ${this.vm.ehLeitura(item.tipo) ? (item.reassistidos === 1 ? "relido" : "relidos") : (item.reassistidos === 1 ? "reassistido" : "reassistidos")}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // ===== Rankings =====
  renderizarItemRanking(item, metricaHTML) {
    const miniatura = utils.renderMiniatura(item.Poster_Path || item.Capa);
    const icone = obterIconeTipo(item.Tipo?.descricao);
    return `
      <li class="list-group-item bg-transparent px-0 py-2 d-flex align-items-center gap-2 border-bottom">
        ${
          miniatura
            ? `<img src="${escapar(miniatura)}" alt="${escapar(item.Titulo)}" class="cat-rank-thumb flex-shrink-0" referrerpolicy="no-referrer">`
            : `<div class="cat-rank-thumb cat-rank-thumb-fallback flex-shrink-0"><i class="bi ${icone}"></i></div>`
        }
        <div class="flex-grow-1 min-w-0">
          <div class="fw-medium small text-truncate">${escapar(item.Titulo)}</div>
          <div class="small text-body-secondary text-truncate">${escapar(item.Tipo?.descricao || "")} · ${escapar(item.Plataforma?.descricao || "")}</div>
        </div>
        <div class="text-end flex-shrink-0 tabular-nums">${metricaHTML}</div>
      </li>
    `;
  }

  renderPorStatus(ultimosPorStatus = []) {
    const container = document.getElementById("cat-secao-por-status");
    if (!container) return;

    if (!ultimosPorStatus.length) {
      container.innerHTML = `<div class="col-12 small text-body-secondary">Nenhum status cadastrado.</div>`;
      return;
    }

    container.innerHTML = ultimosPorStatus
      .map((grupo) => {
        const corTitulo = obterCorStatusTexto(this.vm, { Status: { descricao: grupo.status } });
        const listaHTML = grupo.itens.length
          ? grupo.itens
              .map((t) => {
                const miniatura = utils.renderMiniatura(t.Poster_Path || t.Capa);
                const icone = obterIconeTipo(t.Tipo?.descricao);
                const prog = this.vm.ehPlanejado(t) ? 0 : t.Progresso;
                const dataLocal = this.vm.obterDateLocal(t.Adicao);
                const tempo = dataLocal ? utils.calculaTempoData(dataLocal) : "";

                return `
                  <li class="list-group-item bg-transparent px-0 py-2 d-flex align-items-center gap-2 border-bottom">
                    ${
                      miniatura
                        ? `<img src="${escapar(miniatura)}" alt="${escapar(t.Titulo)}" class="cat-rank-thumb flex-shrink-0" referrerpolicy="no-referrer">`
                        : `<div class="cat-rank-thumb cat-rank-thumb-fallback flex-shrink-0"><i class="bi ${icone}"></i></div>`
                    }
                    <div class="flex-grow-1 min-w-0">
                      <div class="d-flex justify-content-between align-items-center gap-2">
                        <div class="fw-medium small text-truncate" title="${escapar(t.Titulo)}">${escapar(t.Titulo)}</div>
                        ${tempo ? `<span class="small text-body-secondary text-nowrap">${escapar(tempo)}</span>` : ""}
                      </div>
                      <div class="small text-body-secondary tabular-nums mb-1">${t.Assistidos}/${t.Episodios} ${this.vm.ehLeitura(t) ? "cap." : "ep."} · ${prog}%</div>
                      <div class="progress fin-cat-bar">
                        <div class="progress-bar ${prog === 100 && t.Episodios > 0 ? "bg-success" : "bg-primary"}" style="width:${prog}%;"></div>
                      </div>
                    </div>
                  </li>
                `;
              })
              .join("")
          : `<li class="list-group-item bg-transparent px-0 py-3 small text-body-secondary border-0">Nenhum título neste status.</li>`;

        return `
          <div class="col-12 col-md-6 col-xl-4">
            <div class="fin-panel h-100 p-3">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <h3 class="h6 fw-semibold mb-0 ${corTitulo}">${escapar(grupo.status)}</h3>
                <span class="small text-body-secondary tabular-nums">${grupo.total} ${grupo.total === 1 ? "título" : "títulos"}</span>
              </div>
              <ul class="list-group list-group-flush">${listaHTML}</ul>
            </div>
          </div>
        `;
      })
      .join("");
  }

  renderCardListaRanking({ titulo, icone = "bi-list-ul", classeIcone = "text-body-secondary", subtitulo = "", itens = [], metricaFn, mensagemVazio = "Sem registros." }) {
    const listaHTML = itens.length
      ? itens.map((t) => this.renderizarItemRanking(t, metricaFn(t))).join("")
      : `<li class="list-group-item bg-transparent px-0 py-3 small text-body-secondary border-0">${escapar(mensagemVazio)}</li>`;

    return `
      <div class="col-12 col-md-6 col-xl-4">
        <div class="fin-panel h-100 p-3">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
            <h3 class="h6 fw-semibold mb-0 text-truncate"><i class="bi ${icone} me-1 ${classeIcone}"></i>${escapar(titulo)}</h3>
            ${subtitulo ? `<span class="small text-body-secondary text-nowrap">${escapar(subtitulo)}</span>` : ""}
          </div>
          <ul class="list-group list-group-flush">${listaHTML}</ul>
        </div>
      </div>
    `;
  }

  renderTopSecao(stats) {
    const container = document.getElementById("cat-secao-top");
    if (!container) return;

    const cardGeral = this.renderCardListaRanking({
      titulo: "Geral",
      icone: "bi-trophy",
      classeIcone: "text-warning",
      subtitulo: "Top 4",
      itens: stats.topAvaliados || [],
      metricaFn: (t) => `<span class="fw-semibold text-warning"><i class="bi bi-star-fill me-1"></i>${t.Score.toFixed(1)}</span>`,
      mensagemVazio: "Avalie títulos para exibir o ranking."
    });

    const cardsPorTipo = (stats.topPorTipo || []).map((grupo) =>
      this.renderCardListaRanking({
        titulo: grupo.tipo,
        icone: obterIconeTipo(grupo.tipo),
        classeIcone: "text-primary",
        subtitulo: "Top 4",
        itens: grupo.itens,
        metricaFn: (t) => `<span class="fw-semibold text-warning"><i class="bi bi-star-fill me-1"></i>${t.Score.toFixed(1)}</span>`,
        mensagemVazio: `Sem títulos avaliados em ${grupo.tipo}.`
      })
    );

    container.innerHTML = [cardGeral, ...cardsPorTipo].join("");
  }

  renderFrequentesSecao(stats) {
    const container = document.getElementById("cat-secao-frequentes");
    if (!container) return;

    const cardGeral = this.renderCardListaRanking({
      titulo: "Geral",
      icone: "bi-arrow-repeat",
      classeIcone: "text-success",
      subtitulo: "Top 4",
      itens: stats.frequentesLista || [],
      metricaFn: (t) => `<span class="fw-semibold text-success">${t.Vezes}x</span>`,
      mensagemVazio: "Nenhum título reassistido ainda."
    });

    const cardsPorTipo = (stats.frequentesPorTipo || []).map((grupo) =>
      this.renderCardListaRanking({
        titulo: grupo.tipo,
        icone: obterIconeTipo(grupo.tipo),
        classeIcone: "text-success",
        subtitulo: "Top 4",
        itens: grupo.itens,
        metricaFn: (t) => `<span class="fw-semibold text-success">${t.Vezes}x</span>`,
        mensagemVazio: `Nenhum título reassistido em ${grupo.tipo}.`
      })
    );

    container.innerHTML = [cardGeral, ...cardsPorTipo].join("");
  }

  // ===== Grade da Coleção =====
  renderizarColecao() {
    const savedGrid = document.getElementById("saved-grid");
    if (!savedGrid) return;

    const dados = this.listaFiltradaAtual;
    if (!dados || dados.length === 0) {
      savedGrid.innerHTML = `
        <div class="fin-panel p-5 text-center text-body-secondary">
          <i class="bi bi-collection-play fs-1 d-block mb-2 opacity-50"></i>
          <div class="fw-semibold mb-1">Nenhum título encontrado</div>
          <p class="small mb-0">Ajuste os filtros ou adicione um título pelo botão "Novo título" ou pela busca no TMDB.</p>
        </div>
      `;
      return;
    }

    const totalPaginas = Math.max(1, Math.ceil(dados.length / this.itensPorPaginaColecao));
    this.paginaAtualColecao = Math.min(Math.max(1, this.paginaAtualColecao), totalPaginas);
    const inicio = (this.paginaAtualColecao - 1) * this.itensPorPaginaColecao;
    const itensPagina = dados.slice(inicio, inicio + this.itensPorPaginaColecao);

    const cardsHTML = itensPagina
      .map((item) => {
        const poster = utils.renderMiniatura(item.Poster_Path || item.Capa);
        const icone = obterIconeTipo(item.Tipo?.descricao);
        const progresso = item.Progresso;
        const concluido = this.vm.ehConcluido(item);
        const classeStatus = obterCorStatusTexto(this.vm, item);
        const notaPessoal = item.Score > 0 ? item.Score.toFixed(1) : "—";
        const notaTMDB = item.Vote_Average > 0 ? item.Vote_Average.toFixed(1) : "";
        const ano = item.Year ? ` · ${item.Year}` : "";

        const ehLeitura = this.vm.ehLeitura(item);
        const unidadeCurta = ehLeitura ? "cap." : "ep.";
        const unidadeGrupo = ehLeitura ? "vol." : "temp.";
        const labelStatus = this.vm.obterLabelStatus(item);
        const labelRef = notaTMDB ? `${item.IdMAL ? "MAL" : "TMDB"} ${notaTMDB}` : "Sem nota ref.";
        const labelVezes = item.Vezes > 1 ? `${ehLeitura ? "Lido" : "Visto"} ${item.Vezes}x` : item.Temporadas > 0 ? `${item.Temporadas} ${unidadeGrupo}` : "";

        return `
          <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
            <div class="cat-media-card h-100" data-id="${escapar(item.id)}">
              <div class="cat-media-poster-wrap">
                ${
                  poster
                    ? `<img src="${escapar(poster)}" alt="${escapar(item.Titulo)}" class="cat-media-poster" loading="lazy" referrerpolicy="no-referrer">`
                    : `<div class="cat-media-poster-fallback">
                        <i class="bi ${icone} fs-1 opacity-50 mb-2"></i>
                        <div class="small fw-semibold text-center px-3 cat-clamp-2">${escapar(item.Titulo)}</div>
                        ${item.Year ? `<div class="small text-body-secondary tabular-nums mt-1">${item.Year}</div>` : ""}
                      </div>`
                }
              </div>

              <div class="p-3 d-flex flex-column flex-grow-1">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                  <h3 class="h6 fw-semibold mb-0 text-truncate" title="${escapar(item.Titulo)}">${escapar(item.Titulo)}</h3>
                  <span class="small fw-semibold tabular-nums text-nowrap ${item.Score > 0 ? "text-warning" : "text-body-secondary"}" title="Minha nota">
                    <i class="bi ${item.Score > 0 ? "bi-star-fill" : "bi-star"} me-1"></i>${notaPessoal}
                  </span>
                </div>

                <div class="small text-body-secondary text-truncate mb-2 d-flex flex-wrap align-items-center gap-1">
                  ${renderEtiquetaComIconeHTML(item.Tipo, { fallback: "Sem tipo", tamanho: "xs" })}${ano} · ${renderEtiquetaComIconeHTML(item.Plataforma, { fallback: "Sem plataforma", tamanho: "xs" })}
                </div>

                <div class="d-flex justify-content-between align-items-center small mb-1">
                  <span>${renderEtiquetaComIconeHTML({ descricao: labelStatus, cor: item.Status?.cor, icone: item.Status?.icone }, { tamanho: "xs", classeTexto: `fw-medium ${classeStatus}` })}</span>
                  <span class="tabular-nums text-body-secondary">${item.Assistidos}/${item.Episodios} ${unidadeCurta} (${progresso}%)</span>
                </div>

                <div class="progress fin-cat-bar mb-2">
                  <div class="progress-bar ${concluido || progresso === 100 ? "bg-success" : "bg-primary"}" role="progressbar" style="width:${progresso}%;"></div>
                </div>

                <div class="d-flex justify-content-between align-items-center small text-body-secondary tabular-nums mb-2">
                  <span>${labelRef}</span>
                  <span>${labelVezes}</span>
                </div>

                <div class="d-flex align-items-center justify-content-between gap-1 mt-auto pt-2 border-top">
                  <div class="d-flex align-items-center gap-1">
                    ${
                      !concluido && item.Episodios > item.Assistidos
                        ? `<button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2 btn-mais-ep" data-id="${escapar(item.id)}" title="Registrar +1 ${ehLeitura ? "capítulo lido" : "episódio assistido"}">+1 ${ehLeitura ? "cap" : "ep"}</button>`
                        : ""
                    }
                    <button type="button" class="btn btn-sm btn-link p-1 ${concluido ? "text-success" : "text-body-secondary"} btn-concluir-cat" data-id="${escapar(item.id)}" title="${concluido ? "Reabrir título" : "Marcar como completo"}">
                      <i class="bi ${concluido ? "bi-arrow-counterclockwise" : "bi-check2-circle"}"></i>
                    </button>
                  </div>
                  <div class="d-flex align-items-center gap-1">
                    <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 btn-editar" data-id="${escapar(item.id)}" title="Editar título">
                      <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir btn-excluir" data-id="${escapar(item.id)}" title="Excluir título">
                      <i class="bi bi-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    let paginacaoHTML = "";
    if (totalPaginas > 1) {
      let itens = "";
      for (let i = 1; i <= totalPaginas; i++) {
        itens += `<li class="page-item ${i === this.paginaAtualColecao ? "active" : ""}"><button type="button" class="page-link btn-ir-pagina" data-pagina="${i}">${i}</button></li>`;
      }
      paginacaoHTML = `
        <nav class="d-flex justify-content-center mt-4" aria-label="Paginação da coleção">
          <ul class="pagination pagination-sm mb-0">
            <li class="page-item ${this.paginaAtualColecao === 1 ? "disabled" : ""}">
              <button type="button" class="page-link btn-ir-pagina" data-pagina="${this.paginaAtualColecao - 1}">Anterior</button>
            </li>
            ${itens}
            <li class="page-item ${this.paginaAtualColecao === totalPaginas ? "disabled" : ""}">
              <button type="button" class="page-link btn-ir-pagina" data-pagina="${this.paginaAtualColecao + 1}">Próximo</button>
            </li>
          </ul>
        </nav>
      `;
    }

    savedGrid.innerHTML = `<div class="row g-3">${cardsHTML}</div>${paginacaoHTML}`;
  }

  // ===== Tabela =====
  renderTabelaCatalogo() {
    criarDataTable({
      tabelaId: "tabelaCatalogo",
      dados: this.listaFiltradaAtual,
      colunas: [
        {
          title: "Título",
          data: "Titulo",
          render: (titulo, type, row) => {
            if (type === "sort" || type === "filter") return titulo;
            const sub = [];
            if (row.Original_Name && row.Original_Name !== row.Titulo) sub.push(escapar(row.Original_Name));
            if (row.Year) sub.push(String(row.Year));
            return `
              <div class="estudo-tabela-titulo">
                <div class="fw-semibold ${this.vm.ehConcluido(row) ? "text-body-secondary" : ""}">${escapar(titulo)}</div>
                ${sub.length ? `<div class="small text-body-secondary">${sub.join(" · ")}</div>` : ""}
              </div>
            `;
          }
        },
        {
          title: "Tipo",
          data: "Tipo",
          render: (data) => `<span class="small">${renderEtiquetaComIconeHTML(data, { fallback: "—", tamanho: "xs" })}</span>`
        },
        {
          title: "Plataforma",
          data: "Plataforma",
          render: (data) => `<span class="small">${renderEtiquetaComIconeHTML(data, { fallback: "—", tamanho: "xs" })}</span>`
        },
        {
          title: "Progresso",
          data: "Progresso",
          render: (pct, type, row) => {
            if (type === "sort" || type === "type") return pct;
            const cor = this.vm.ehConcluido(row) || pct === 100 ? "bg-success" : "bg-primary";
            return `
              <div class="estudo-tabela-prog">
                <div class="d-flex justify-content-between small tabular-nums mb-1">
                  <span>${row.Assistidos}/${row.Episodios}</span>
                  <span class="text-body-secondary">${pct}%</span>
                </div>
                <div class="progress fin-cat-bar">
                  <div class="progress-bar ${cor}" style="width:${pct}%;"></div>
                </div>
              </div>
            `;
          }
        },
        {
          title: "Nota / Ref.",
          data: "Score",
          render: (score, type, row) => {
            if (type === "sort" || type === "type") return score;
            const minha = score > 0 ? score.toFixed(1) : "—";
            const ref = row.Vote_Average > 0 ? row.Vote_Average.toFixed(1) : "—";
            const origem = row.IdMAL ? "MAL" : row.IdTMDB ? "TMDB" : "";
            return `<span class="small tabular-nums text-nowrap" title="${origem || "Referência"}"><strong>${minha}</strong> <span class="text-body-secondary">/ ${ref}${origem && ref !== "—" ? ` <small>${origem}</small>` : ""}</span></span>`;
          }
        },
        {
          title: "Vezes",
          data: "Vezes",
          render: (v, type) => {
            if (type === "sort" || type === "type") return v;
            return `<span class="small tabular-nums">${v > 0 ? `${v}x` : "—"}</span>`;
          }
        },
        {
          title: "Status",
          data: "Status",
          render: (data, type, row) => {
            const desc = this.vm.obterLabelStatus(row);
            if (type === "sort" || type === "filter") return desc;
            return `<span class="small">${renderEtiquetaComIconeHTML({ descricao: desc, cor: data?.cor, icone: data?.icone }, { tamanho: "xs", classeTexto: `fw-medium ${obterCorStatusTexto(this.vm, row)}` })}</span>`;
          }
        },
        {
          title: "Ações",
          data: null,
          orderable: false,
          searchable: false,
          className: "text-end text-nowrap",
          render: (_d, _t, row) => {
            const concluido = this.vm.ehConcluido(row);
            const ehLeitura = this.vm.ehLeitura(row);
            const idEsc = escapar(row.id);
            return `
              <div class="d-inline-flex align-items-center gap-1">
                ${
                  !concluido && row.Episodios > row.Assistidos
                    ? `<button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1 btn-mais-ep" data-id="${idEsc}" title="+1 ${ehLeitura ? "capítulo" : "episódio"}">+1</button>`
                    : ""
                }
                <button type="button" class="btn btn-sm btn-link p-1 ${concluido ? "text-success" : "text-body-secondary"} btn-concluir-cat" data-id="${idEsc}" title="${concluido ? "Reabrir" : "Marcar completo"}">
                  <i class="bi ${concluido ? "bi-arrow-counterclockwise" : "bi-check2-circle"}"></i>
                </button>
                <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 btn-rewatch-cat" data-id="${idEsc}" title="Somar +1 ${ehLeitura ? "leitura" : "visualização"}">
                  <i class="bi bi-arrow-repeat"></i>
                </button>
                <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 btn-editar" data-id="${idEsc}" title="Editar">
                  <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir btn-excluir" data-id="${idEsc}" title="Excluir">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            `;
          }
        }
      ],
      opcoes: {
        searching: false,
        pageLength: 10,
        order: []
      }
    });
  }

  // ===== Card "Assistindo" na Home (compatível com main.js) =====
  async renderAssistindo(statusFiltro, elementoDestinoId) {
    const catalogoStatus = this.vm.assistindo(statusFiltro, 4);
    const elementoDestino = document.getElementById(elementoDestinoId);
    if (!elementoDestino) return;

    elementoDestino.innerHTML = "";
    if (!catalogoStatus.length) {
      elementoDestino.innerHTML = `<li class="list-group-item bg-transparent text-body-secondary small px-0 border-0">Não há títulos em andamento no momento.</li>`;
      return;
    }

    elementoDestino.innerHTML = catalogoStatus
      .map((titulo) => {
        const poster = utils.renderMiniatura(titulo.Poster_Path || titulo.Capa);
        const icone = obterIconeTipo(titulo.Tipo?.descricao);
        const progresso = titulo.Progresso;
        const tempo = utils.calculaTempoData(this.vm.obterDateLocal(titulo.Adicao));

        return `
          <li class="list-group-item bg-transparent px-0 py-2 border-bottom">
            <div class="d-flex gap-3 align-items-center">
              ${
                poster
                  ? `<img src="${escapar(poster)}" alt="${escapar(titulo.Titulo)}" class="cat-home-thumb flex-shrink-0" referrerpolicy="no-referrer">`
                  : `<div class="cat-home-thumb cat-home-thumb-fallback flex-shrink-0"><i class="bi ${icone}"></i></div>`
              }
              <div class="flex-grow-1 min-w-0">
                <div class="d-flex justify-content-between align-items-center gap-2">
                  <h6 class="mb-0 small fw-semibold text-truncate">${escapar(titulo.Titulo)}</h6>
                  <span class="small text-body-secondary tabular-nums text-nowrap">${progresso}%</span>
                </div>
                <div class="small text-body-secondary tabular-nums mb-1">${titulo.Assistidos}/${titulo.Episodios} ${this.vm.ehLeitura(titulo) ? "cap." : "ep."}${tempo ? ` · ${tempo}` : ""}</div>
                <div class="progress fin-cat-bar">
                  <div class="progress-bar ${progresso === 100 ? "bg-success" : "bg-primary"}" role="progressbar" style="width:${progresso}%;"></div>
                </div>
              </div>
            </div>
          </li>
        `;
      })
      .join("");
  }

  // ===== Exportar CSV =====
  exportarCSV() {
    const lista = this.listaFiltradaAtual.length ? this.listaFiltradaAtual : this.vm.catalogo;
    if (!lista.length) return;

    const cabecalho = [
      "Título",
      "Nome Original / Autor",
      "Tipo",
      "Status",
      "Plataforma",
      "Ano",
      "Temporadas / Volumes",
      "Episódios / Capítulos",
      "Assistidos / Lidos",
      "Progresso (%)",
      "Minha Nota",
      "Nota Referência",
      "Vezes",
      "ID MAL",
      "Início",
      "Término"
    ];

    const escaparCSV = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const linhas = lista.map((t) =>
      [
        t.Titulo,
        t.Original_Name,
        t.Tipo?.descricao || "",
        this.vm.obterLabelStatus(t),
        t.Plataforma?.descricao || "",
        t.Year || "",
        t.Temporadas,
        t.Episodios,
        t.Assistidos,
        t.Progresso,
        t.Score,
        t.Vote_Average,
        t.Vezes,
        t.IdMAL || "",
        this.vm.formatarDataBR(t.Inicio),
        this.vm.formatarDataBR(t.Fim)
      ]
        .map(escaparCSV)
        .join(";")
    );

    const conteudo = "\uFEFF" + [cabecalho.join(";"), ...linhas].join("\n");
    const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `catalogo-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // ===== Modal Criar / Editar / Excluir =====
  vincularPreviaFormulario() {
    const form = document.getElementById("formCatalogo");
    if (!form) return;

    const atualizarProgressoPreview = () => {
      const total = Math.max(0, Number(document.getElementById("episodios-adicionar")?.value) || 0);
      const assist = Math.max(0, Number(document.getElementById("assistidos-adicionar")?.value) || 0);
      const pct = total > 0 ? Math.min(100, Math.round((assist / total) * 100)) : 0;
      const lbl = document.getElementById("catalogo-progresso-preview");
      const bar = document.getElementById("catalogo-progresso-barra");
      if (lbl) lbl.textContent = `${pct}% (${assist}/${total})`;
      if (bar) {
        bar.style.width = `${pct}%`;
        bar.className = `progress-bar ${pct === 100 && total > 0 ? "bg-success" : "bg-primary"}`;
      }
    };

    const atualizarPosterPreview = (url) => {
      const img = document.getElementById("poster-path-adicionar");
      const fallback = document.getElementById("poster-fallback-preview");
      const src = utils.renderMiniatura(url);
      if (!img || !fallback) return;
      if (src) {
        img.src = src;
        img.classList.remove("d-none");
        fallback.classList.add("d-none");
      } else {
        img.src = "";
        img.classList.add("d-none");
        fallback.classList.remove("d-none");
      }
    };

    const aplicarLabelsPorTipo = () => {
      const selTipo = document.getElementById("tipo-adicionar");
      const textoTipo = selTipo?.options?.[selTipo.selectedIndex]?.text || "";
      const ehLeitura = this.vm.ehLeitura(textoTipo);
      const idMal = document.getElementById("id-mal-adicionar")?.value?.trim() || "";
      const temTMDB = Boolean(document.getElementById("id-tmdb-adicionar")?.value?.trim());
      const temTemporadas = Boolean(form.querySelectorAll("#accordionTemporadas .item-temporada").length);

      const definir = (id, texto) => {
        const el = document.getElementById(id);
        if (el) el.textContent = texto;
      };

      definir("lbl-temporada-adicionar", ehLeitura ? "Volumes" : "Temporadas");
      definir("lbl-episodios-adicionar", ehLeitura ? "Capítulos" : "Episódios");
      definir("lbl-assistidos-adicionar", ehLeitura ? "Lidos" : "Assistidos");
      definir("lbl-vezes-adicionar", ehLeitura ? "Vezes lido" : "Vezes visto");
      definir("lbl-original-name", ehLeitura ? "Nome original / Autor" : "Nome original");
      definir("lbl-first-air-date", ehLeitura ? "Publicação" : "Estreia");
      definir("lbl-nota-ref", idMal ? "Nota MAL" : "Nota TMDB");

      const btnTMDB = document.getElementById("btn-buscar-tmdb-manual");
      if (btnTMDB) btnTMDB.classList.toggle("d-none", ehLeitura);

      const tabTMDB = document.getElementById("tmdb-tab");
      if (tabTMDB) {
        const esconderTab = ehLeitura && !temTMDB && !temTemporadas;
        tabTMDB.parentElement?.classList.toggle("d-none", esconderTab);
      }

      const badgeMal = document.getElementById("mal-badge-vinculo");
      if (badgeMal) {
        if (idMal) {
          badgeMal.textContent = `Vinculado ao MyAnimeList (#${idMal})`;
          badgeMal.classList.remove("d-none");
        } else {
          badgeMal.textContent = "";
          badgeMal.classList.add("d-none");
        }
      }
    };

    this.atualizarPosterPreview = atualizarPosterPreview;
    this.atualizarProgressoPreview = atualizarProgressoPreview;
    this.aplicarLabelsPorTipo = aplicarLabelsPorTipo;

    document.getElementById("episodios-adicionar")?.addEventListener("input", atualizarProgressoPreview);
    document.getElementById("assistidos-adicionar")?.addEventListener("input", atualizarProgressoPreview);
    document.getElementById("tipo-adicionar")?.addEventListener("change", aplicarLabelsPorTipo);
    document.getElementById("capa-adicionar")?.addEventListener("input", (e) => {
      atualizarPosterPreview(e.target.value);
    });

    const btnBuscarTMDB = document.getElementById("btn-buscar-tmdb-manual");
    if (btnBuscarTMDB) {
      btnBuscarTMDB.onclick = async (e) => {
        e.preventDefault();
        await this.vincularCamposFormularioTMDB();
      };
    }

    aplicarLabelsPorTipo();
    atualizarProgressoPreview();
  }

  async abrirModalExcluirCatalogo(id) {
    const item = this.vm.catalogo.find((t) => String(t.id) === String(id));
    const nome = item?.Titulo ? `"${escapar(item.Titulo)}"` : "este título";
    const avisoMAL = item?.IdMAL
      ? `<div class="alert alert-warning small py-2 px-3 mt-2 mb-0"><i class="bi bi-exclamation-triangle me-1"></i>Este título está vinculado ao MyAnimeList (#${escapar(item.IdMAL)}). Ele também será removido da sua lista do MAL se a integração estiver ativa e conectada.</div>`
      : "";

    abrirModalAcao({
      titulo: "Excluir título",
      conteudoHTML: `<p class="mb-0">Deseja realmente excluir ${nome} do seu catálogo?</p>${avisoMAL}`,
      textoConfirmar: "Excluir",
      classeBotao: "btn-danger",
      onConfirmar: async () => {
        const res = await this.vm.excluirTitulo(id);
        this.exibirRetornoMALSync(res?.malSync);
        await this.atualizarVisualizacoes();
      }
    });
  }

  async abrirModalCriarCatalogo() {
    abrirModalAcao({
      titulo: "Adicionar título",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar",
      onConfirmar: async () => {
        const form = document.getElementById("formCatalogo");
        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }
        const salvo = await this.salvarFormularioCatalogo(form);
        this.exibirRetornoMALSync(salvo?.malSync);
        if (document.getElementById("saved-grid") || document.getElementById("tabelaCatalogo")) {
          await this.atualizarVisualizacoes();
        }
      }
    });

    utils.limparFormulario("formCatalogo", ["id-adicionar", "original-name-adicionar", "id-tmdb-adicionar", "id-mal-adicionar"]);
    await Promise.all([
      this.listarTipos("tipo-adicionar"),
      this.listarPlataforma("plataforma-adicionar"),
      this.listarStatus("status-adicionar")
    ]);
    this.vincularPreviaFormulario();
  }

  async abrirModalEditarCatalogo(id, { abaInicial = "dados-tab" } = {}) {
    const titulo = await this.vm.obterTituloPorID(id);
    if (!titulo) return;

    abrirModalAcao({
      titulo: "Editar título",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar alterações",
      onConfirmar: async () => {
        const form = document.getElementById("formCatalogo");
        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }
        const salvo = await this.salvarFormularioCatalogo(form);
        this.exibirRetornoMALSync(salvo?.malSync);
        if (document.getElementById("saved-grid") || document.getElementById("tabelaCatalogo")) {
          await this.atualizarVisualizacoes();
        }
      }
    });

    await Promise.all([
      this.listarTipos("tipo-adicionar"),
      this.listarPlataforma("plataforma-adicionar"),
      this.listarStatus("status-adicionar")
    ]);

    document.getElementById("id-adicionar").value = titulo.id;
    document.getElementById("titulo-adicionar").value = titulo.Titulo || "";
    document.getElementById("capa-adicionar").value = titulo.Capa || titulo.Poster_Path || "";
    document.getElementById("data-inicio").value = formatarDataInput(titulo.Inicio);
    document.getElementById("data-fim").value = formatarDataInput(titulo.Fim);
    if (titulo.Tipo?.id) document.getElementById("tipo-adicionar").value = String(titulo.Tipo.id);
    if (titulo.Status?.id) document.getElementById("status-adicionar").value = String(titulo.Status.id);
    if (titulo.Plataforma?.id) document.getElementById("plataforma-adicionar").value = String(titulo.Plataforma.id);
    document.getElementById("episodios-adicionar").value = titulo.Episodios ?? 0;
    document.getElementById("assistidos-adicionar").value = titulo.Assistidos ?? 0;
    document.getElementById("temporada-adicionar").value = titulo.Temporadas ?? 0;
    document.getElementById("pontuacao-adicionar").value = titulo.Score ?? 0;
    document.getElementById("vezes-adicionar").value = titulo.Vezes ?? 0;
    if (document.getElementById("ano-adicionar")) {
      document.getElementById("ano-adicionar").value = titulo.Year || "";
    }
    if (document.getElementById("id-tmdb-adicionar")) {
      document.getElementById("id-tmdb-adicionar").value = titulo.IdTMDB || "";
    }
    if (document.getElementById("id-mal-adicionar")) {
      document.getElementById("id-mal-adicionar").value = titulo.IdMAL || "";
    }
    if (document.getElementById("original-name-adicionar")) {
      document.getElementById("original-name-adicionar").value = titulo.Original_Name || "";
    }
    if (document.getElementById("first-air-date-adicionar")) {
      document.getElementById("first-air-date-adicionar").textContent =
        utils.formatarDataBR(titulo.First_Air_Date) || "—";
    }
    if (document.getElementById("tmdb-lbl-vote")) {
      document.getElementById("tmdb-lbl-vote").textContent =
        titulo.Vote_Average > 0 ? titulo.Vote_Average.toFixed(1) : "—";
    }
    if (document.getElementById("tmdb-lbl-pop")) {
      document.getElementById("tmdb-lbl-pop").textContent =
        titulo.Popularity > 0 ? Number(titulo.Popularity).toFixed(1) : "—";
    }
    if (document.getElementById("tmdb-lbl-year")) {
      document.getElementById("tmdb-lbl-year").textContent = titulo.Year || "—";
    }
    if (document.getElementById("overview-adicionar")) {
      document.getElementById("overview-adicionar").value = titulo.Overview || "";
    }

    this.vincularPreviaFormulario();
    this.atualizarPosterPreview?.(titulo.Poster_Path || titulo.Capa);

    if (titulo.listaTemporadas && titulo.listaTemporadas.length > 0) {
      this.temporadaVM.renderizarAbaTemporadas(titulo.listaTemporadas);
    } else {
      const containerAlvo = document.getElementById("accordionTemporadas");
      if (containerAlvo) {
        containerAlvo.innerHTML =
          '<p class="text-body-secondary small text-center my-4">Nenhuma temporada vinculada ainda.</p>';
      }
    }
    this.aplicarLabelsPorTipo?.();

    if (abaInicial) {
      const tabBtn = document.getElementById(abaInicial);
      if (tabBtn && typeof bootstrap !== "undefined" && bootstrap.Tab) {
        bootstrap.Tab.getOrCreateInstance(tabBtn).show();
      }
    }
  }

  async vincularCamposFormularioTMDB() {
    const nomeInput = document.getElementById("titulo-adicionar")?.value.trim();
    const idTMDB = document.getElementById("id-tmdb-adicionar")?.value.trim();
    const tipo = document.getElementById("tipo-adicionar")?.value;

    if (!nomeInput && !idTMDB) {
      this.mostrarFeedbackForm("Digite o título antes de buscar no TMDB.", "warning");
      return;
    }

    const btn = document.getElementById("btn-buscar-tmdb-manual");
    const textoOriginal = btn?.innerHTML;
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Buscando...`;
    }
    this.mostrarFeedbackForm("");

    try {
      const item = idTMDB
        ? await this.vm.obterDadosTMDBPorId(idTMDB, tipo)
        : await this.vm.obterDadosTMDBPorDescricao(nomeInput, tipo);

      if (document.getElementById("titulo-adicionar")) {
        document.getElementById("titulo-adicionar").value = item.titulo || nomeInput;
      }
      if (document.getElementById("overview-adicionar")) {
        document.getElementById("overview-adicionar").value = item.sinopse || "";
      }
      if (document.getElementById("id-tmdb-adicionar")) {
        document.getElementById("id-tmdb-adicionar").value = item.id_tmdb || "";
      }
      if (document.getElementById("original-name-adicionar")) {
        document.getElementById("original-name-adicionar").value = item.nome_original || "";
      }
      if (document.getElementById("tmdb-lbl-vote")) {
        document.getElementById("tmdb-lbl-vote").textContent = item.media_votos ? Number(item.media_votos).toFixed(1) : "—";
      }
      if (document.getElementById("tmdb-lbl-pop")) {
        document.getElementById("tmdb-lbl-pop").textContent = item.popularidade ? Number(item.popularidade).toFixed(1) : "—";
      }
      if (document.getElementById("tmdb-lbl-year")) {
        document.getElementById("tmdb-lbl-year").textContent = item.ano || "—";
      }
      if (document.getElementById("ano-adicionar") && item.ano && item.ano !== "N/A") {
        document.getElementById("ano-adicionar").value = item.ano;
      }
      if (document.getElementById("first-air-date-adicionar")) {
        document.getElementById("first-air-date-adicionar").textContent =
          utils.formatarDataBR(item.exibicao) || "—";
      }
      if (document.getElementById("capa-adicionar")) {
        document.getElementById("capa-adicionar").value = item.poster || "";
      }
      this.atualizarPosterPreview?.(item.poster || "");

      if (document.getElementById("temporada-adicionar") && item.total_temporadas != null) {
        document.getElementById("temporada-adicionar").value = item.total_temporadas;
      }
      if (document.getElementById("episodios-adicionar") && item.total_episodios != null) {
        document.getElementById("episodios-adicionar").value = item.total_episodios;
      }
      this.atualizarProgressoPreview?.();

      if (Array.isArray(item.temporadas) && item.temporadas.length > 0) {
        const temporadasTratadas = await this.vm.normalizarTemporadasTMDB(item.temporadas);
        this.temporadaVM.renderizarAbaTemporadas(temporadasTratadas);
      }

      this.mostrarFeedbackForm("Dados sincronizados do TMDB com sucesso.", "success");
    } catch (error) {
      this.mostrarFeedbackForm(error?.message || "Não foi possível consultar o TMDB.", "danger");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = textoOriginal;
      }
    }
  }

  async salvarFormularioCatalogo(form, { listaTemporadasOverride = null, dadosTMDBOverride = null } = {}) {
    let dadosTMDB = {};
    if (dadosTMDBOverride) {
      dadosTMDB = dadosTMDBOverride;
    } else if (form.dataset.payload) {
      try {
        dadosTMDB = JSON.parse(form.dataset.payload);
      } catch {
        dadosTMDB = {};
      }
    }

    const idInput = form.querySelector("#id-adicionar")?.value || null;
    const descricao = dadosTMDB.titulo || form.querySelector("#titulo-adicionar")?.value?.trim() || "";
    const capa = dadosTMDB.posterPath || form.querySelector("#capa-adicionar")?.value?.trim() || "";
    const dataInicio =
      form.querySelector('[id^="data-inicio-buscar"]')?.value || form.querySelector("#data-inicio")?.value || "";
    const dataFim =
      form.querySelector('[id^="data-fim-buscar"]')?.value || form.querySelector("#data-fim")?.value || "";
    const tipoId =
      form.querySelector('[id^="tipo-buscar"]')?.value || form.querySelector("#tipo-adicionar")?.value || "";
    const statusId = dadosTMDB.statusId || form.querySelector("#status-adicionar")?.value || "";
    const plataformaId =
      form.querySelector('[id^="plataforma-buscar"]')?.value || form.querySelector("#plataforma-adicionar")?.value || "";
    const episodios = dadosTMDB.episodios ?? form.querySelector("#episodios-adicionar")?.value ?? 0;
    const assistidos =
      form.querySelector('[id^="assistidos-buscar"]')?.value ?? form.querySelector("#assistidos-adicionar")?.value ?? 0;
    const temporada = dadosTMDB.temporada ?? form.querySelector("#temporada-adicionar")?.value ?? 0;
    const pontuacao =
      form.querySelector('[id^="pontuacao-buscar"]')?.value ?? form.querySelector("#pontuacao-adicionar")?.value ?? 0;
    const vezes = form.querySelector("#vezes-adicionar")?.value ?? 1;
    const idtmdb = dadosTMDB.idtmdb || form.querySelector("#id-tmdb-adicionar")?.value || "";
    const idmal = form.querySelector("#id-mal-adicionar")?.value?.trim() || "";
    const originalName = dadosTMDB.originalName || form.querySelector("#original-name-adicionar")?.value || "";
    const overview = dadosTMDB.overview ?? form.querySelector("#overview-adicionar")?.value?.trim() ?? "";
    const popularity = dadosTMDB.popularity ?? form.querySelector("#tmdb-lbl-pop")?.textContent ?? 0;
    const firstAirDate = dadosTMDB.firstAirDate ?? form.querySelector("#first-air-date-adicionar")?.textContent ?? "";
    const year =
      dadosTMDB.year ??
      form.querySelector("#ano-adicionar")?.value ??
      form.querySelector("#tmdb-lbl-year")?.textContent ??
      "";
    const voteAverage = dadosTMDB.scoreTMDB ?? form.querySelector("#tmdb-lbl-vote")?.textContent ?? 0;

    let listaTemporadas = [];
    if (Array.isArray(listaTemporadasOverride)) {
      listaTemporadas = listaTemporadasOverride;
    } else {
      const elementosTemporadas = form.querySelectorAll("#accordionTemporadas .item-temporada");
      elementosTemporadas.forEach((elTemp) => {
        const id = elTemp.dataset.id || null;
        const idTMDBTemporada = elTemp.dataset.temporadaidtmdb || null;
        const numeroTemporada = Number(elTemp.dataset.temporada) || 0;
        const nomeTemporada =
          elTemp.querySelector(".titulo-temporada")?.textContent || `Temporada ${numeroTemporada}`;
        const sinopseTemporada = elTemp.querySelector(".sinopse-temporada")?.textContent || "";
        const estreiaBruta =
          elTemp.dataset.estreia ||
          (elTemp.querySelector(".estreia-temporada")?.textContent || "").replace(/^Estreia:\s*/i, "").trim();
        const estreiaTemporada =
          estreiaBruta && estreiaBruta !== "N/A" && estreiaBruta !== "—" ? utils.formatarParaISO(estreiaBruta) : null;
        const posterTemporada = elTemp.querySelector(".poster-temporada")?.getAttribute("src") || "";
        const votosTemporada = Number(elTemp.dataset.votos) || 0;

        const listaEpisodios = [];
        elTemp.querySelectorAll(".item-episodio").forEach((elEp) => {
          const numeroEpisodio = Number(elEp.dataset.epnumero) || 0;
          const estreiaEpBruta =
            elEp.dataset.estreia || (elEp.querySelector(".exibicao-episodio")?.textContent || "").trim();
          listaEpisodios.push({
            id: elEp.dataset.id || null,
            temporadaId: id || null,
            id_tmdb_episodio: elEp.dataset.epidtmdb || null,
            numero_episodio: numeroEpisodio,
            assistido: Boolean(elEp.querySelector("input.chk-episodio-assistido")?.checked),
            titulo_episodio: elEp.querySelector(".titulo-episodio")?.textContent || `Episódio ${numeroEpisodio}`,
            sinopse: elEp.querySelector(".sinopse-episodio")?.textContent || "",
            duracao: Number(elEp.dataset.duracao) || 0,
            estreia: estreiaEpBruta && estreiaEpBruta !== "N/A" ? utils.formatarParaISO(estreiaEpBruta) : null,
            votos: Number(elEp.dataset.votos) || 0
          });
        });

        listaTemporadas.push({
          id,
          tituloId: idInput || null,
          id_tmdb_temporada: idTMDBTemporada,
          numero_temporada: numeroTemporada,
          nome_temporada: nomeTemporada,
          sinopse: sinopseTemporada,
          estreia: estreiaTemporada,
          poster: posterTemporada,
          votos: votosTemporada,
          quantidade_episodios: listaEpisodios.length,
          listaEpisodios
        });
      });
    }

    let adicaoOriginal = new Date();
    if (idInput) {
      const existente = await this.vm.obterTituloPorID(idInput);
      if (existente) adicaoOriginal = existente.Adicao;
    }

    const titulo = new Catalogo(
      idInput,
      descricao,
      capa,
      tipoId,
      statusId,
      plataformaId,
      dataInicio || null,
      dataFim || null,
      Number(episodios) || 0,
      Number(assistidos) || 0,
      Number(temporada) || 0,
      Number(pontuacao) || 0,
      Number(vezes) || 0,
      adicaoOriginal,
      idtmdb,
      originalName,
      overview,
      capa,
      Number(popularity) || 0,
      firstAirDate && firstAirDate !== "N/A" && firstAirDate !== "—" ? firstAirDate : null,
      year && year !== "N/A" && year !== "—" ? Number(year) : null,
      Number(voteAverage) || 0,
      listaTemporadas,
      idmal
    );
    return await this.vm.salvarTitulo(titulo);
  }

  // ===== Selects auxiliares =====
  async listarStatus(elementoId) {
    const status = await this.statusVM.obterStatus("Catalogo");
    if (!document.getElementById(elementoId)) return;
    utils.popularSelect(status, elementoId);
  }

  async listarTipos(elementoAlvo) {
    const tipos = await this.tipoVM.obterTipos("Catalogo");
    const id = typeof elementoAlvo === "string" ? elementoAlvo : elementoAlvo.id;
    if (!document.getElementById(id)) return;
    utils.popularSelect(tipos, id);
  }

  async listarPlataforma(elementoAlvo) {
    const plataformas = await this.plataformaVM.obterPlataforma("Catalogo");
    const id = typeof elementoAlvo === "string" ? elementoAlvo : elementoAlvo.id;
    if (!document.getElementById(id)) return;
    utils.popularSelect(plataformas, id);
  }

  // ===== Busca e carrossel TMDB =====
  async renderizarCardsBusca(termobusca, elementoId = "results-grid") {
    const elementoDestino = document.getElementById(elementoId);
    if (!elementoDestino) return;

    this.mostrarFeedbackTMDB("");
    elementoDestino.innerHTML =
      '<p class="text-center text-body-secondary small my-3"><span class="spinner-border spinner-border-sm me-2" role="status"></span>Buscando no catálogo do TMDB...</p>';

    try {
      const items = await this.vm.obterDadosTMDB(termobusca);
      if (!items || items.length === 0) {
        this.resultadosBuscaTMDB = [];
        this.termoBuscaTMDB = termobusca;
        this.paginaAtualBusca = 1;
        elementoDestino.innerHTML = "";
        this.mostrarFeedbackTMDB(`Nenhum resultado encontrado no TMDB para "${termobusca}".`, "secondary");
        return;
      }

      this.resultadosBuscaTMDB = items;
      this.termoBuscaTMDB = termobusca;
      this.paginaAtualBusca = 1;
      this.renderizarPaginaBusca(elementoId);
    } catch (error) {
      elementoDestino.innerHTML = "";
      this.mostrarFeedbackTMDB(error?.message || "Erro ao consultar o TMDB.", "warning");
    }
  }

  renderizarPaginaBusca(elementoId = "results-grid") {
    const elementoDestino = document.getElementById(elementoId);
    if (!elementoDestino) return;

    const items = this.resultadosBuscaTMDB || [];
    elementoDestino.innerHTML = "";
    if (!items.length) return;

    const totalPaginas = Math.max(1, Math.ceil(items.length / this.itensPorPaginaBusca));
    this.paginaAtualBusca = Math.min(Math.max(1, this.paginaAtualBusca), totalPaginas);
    const inicio = (this.paginaAtualBusca - 1) * this.itensPorPaginaBusca;
    const paginaItems = items.slice(inicio, inicio + this.itensPorPaginaBusca);

    const wrapper = document.createElement("div");
    wrapper.className = "catalogo-busca-wrapper mt-2";

    const header = document.createElement("div");
    header.className = "catalogo-busca-header";
    header.innerHTML = `<div class="small text-body-secondary">${items.length} ${items.length === 1 ? "resultado" : "resultados"} para "${escapar(this.termoBuscaTMDB)}"</div>`;

    const controles = document.createElement("div");
    controles.className = "d-flex align-items-center gap-2";

    if (totalPaginas > 1) {
      const btnAnt = document.createElement("button");
      btnAnt.type = "button";
      btnAnt.className = "btn btn-sm btn-outline-secondary px-2 py-1";
      btnAnt.disabled = this.paginaAtualBusca === 1;
      btnAnt.innerHTML = '<i class="bi bi-chevron-left"></i>';
      btnAnt.onclick = () => {
        this.paginaAtualBusca--;
        this.renderizarPaginaBusca(elementoId);
      };

      const info = document.createElement("span");
      info.className = "small text-body-secondary tabular-nums px-1";
      info.textContent = `${this.paginaAtualBusca} / ${totalPaginas}`;

      const btnProx = document.createElement("button");
      btnProx.type = "button";
      btnProx.className = "btn btn-sm btn-outline-secondary px-2 py-1";
      btnProx.disabled = this.paginaAtualBusca === totalPaginas;
      btnProx.innerHTML = '<i class="bi bi-chevron-right"></i>';
      btnProx.onclick = () => {
        this.paginaAtualBusca++;
        this.renderizarPaginaBusca(elementoId);
      };

      controles.append(btnAnt, info, btnProx);
    }

    const btnFechar = document.createElement("button");
    btnFechar.type = "button";
    btnFechar.className = "btn btn-sm btn-outline-secondary px-2 py-1";
    btnFechar.title = "Fechar resultados";
    btnFechar.innerHTML = '<i class="bi bi-x-lg"></i>';
    btnFechar.onclick = () => {
      this.resultadosBuscaTMDB = [];
      elementoDestino.innerHTML = "";
    };
    controles.appendChild(btnFechar);
    header.appendChild(controles);
    wrapper.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "catalogo-busca-grid";

    paginaItems.forEach((item) => {
      const mediaType = item.media_type === "movie" ? "movie" : "tv";
      const tipoLabel = item.type || (mediaType === "movie" ? "Filme" : "Série");

      const card = document.createElement("div");
      card.className = "catalogo-busca-card";

      const posterWrap = document.createElement("div");
      posterWrap.className = "catalogo-busca-poster-wrap";
      if (item.image) {
        const img = document.createElement("img");
        img.className = "catalogo-busca-poster";
        img.src = item.image;
        img.alt = item.title || "Capa";
        img.loading = "lazy";
        posterWrap.appendChild(img);
      } else {
        posterWrap.innerHTML = `<div class="d-flex flex-column align-items-center justify-content-center h-100 text-body-secondary small gap-1"><i class="bi bi-film fs-2"></i><span>Sem capa</span></div>`;
      }

      const body = document.createElement("div");
      body.className = "p-2 d-flex flex-column gap-2";
      body.innerHTML = `
        <div>
          <div class="fw-semibold small text-truncate" title="${escapar(item.title)}">${escapar(item.title || "Sem título")}</div>
          <div class="small text-body-secondary tabular-nums">${escapar(tipoLabel)} · ${item.year && item.year !== "N/A" ? item.year : "Ano N/A"} · ★ ${item.score && item.score !== "N/A" ? item.score : "N/A"}</div>
          <p class="small text-body-secondary mb-0 mt-1 catalogo-busca-sinopse">${escapar(item.synopsis || "Sem sinopse disponível.")}</p>
        </div>
      `;

      const containerAcao = document.createElement("div");
      const selectStatus = document.createElement("select");
      selectStatus.id = `status-buscar-${item.id_tmdb}`;
      selectStatus.className = "form-select form-select-sm";
      containerAcao.appendChild(selectStatus);
      body.appendChild(containerAcao);
      card.append(posterWrap, body);
      grid.appendChild(card);

      this.listarStatus(selectStatus.id).then(() => {
        if (!selectStatus.isConnected) return;
        const optPlaceholder = new Option("Adicionar como...", "");
        optPlaceholder.selected = true;
        selectStatus.add(optPlaceholder, 0);
      });

      selectStatus.addEventListener("change", (e) => {
        const statusSelecionado = e.target.value;
        this.alternarFormulario(
          statusSelecionado,
          containerAcao,
          {
            item,
            mediaType,
            statusId: statusSelecionado,
            idtmdb: item.id_tmdb,
            titulo: item.title,
            originalName: item.originalTitle || item.title,
            overview: item.synopsis || "",
            posterPath: item.image || "",
            popularity: item.popularity,
            firstAirDate: item.releaseDate || "",
            year: item.year,
            scoreTMDB: item.score || 0,
            episodios: mediaType === "movie" ? 1 : 0,
            temporada: 0
          },
          item.id_tmdb
        );
      });
    });

    wrapper.appendChild(grid);
    elementoDestino.appendChild(wrapper);
  }

  alternarFormulario(val, containerAlvo, payload, mediaId) {
    containerAlvo.querySelector(".form-tracker-dinamico")?.remove();
    if (!val) return;

    const formDinamico = document.createElement("form");
    formDinamico.className = "form-tracker-dinamico mt-2 border-top pt-2";
    formDinamico.dataset.payload = JSON.stringify(payload);
    formDinamico.innerHTML = `
      <div class="mb-2">
        <label for="plataforma-buscar-${mediaId}" class="form-label small mb-1 fw-semibold">Plataforma</label>
        <select class="form-select form-select-sm" id="plataforma-buscar-${mediaId}" required></select>
      </div>
      <div class="row g-2 mb-2">
        <div class="col-6">
          <label for="tipo-buscar-${mediaId}" class="form-label small fw-semibold mb-1">Tipo</label>
          <select class="form-select form-select-sm" id="tipo-buscar-${mediaId}" required></select>
        </div>
        <div class="col-6">
          <label for="pontuacao-buscar-${mediaId}" class="form-label small fw-semibold mb-1">Minha Nota</label>
          <input type="number" id="pontuacao-buscar-${mediaId}" class="form-control form-control-sm tabular-nums" min="0" max="10" step="0.5" value="0">
        </div>
      </div>
      <div class="mb-2">
        <label for="assistidos-buscar-${mediaId}" class="form-label small mb-1 fw-semibold">Episódios assistidos</label>
        <input type="number" id="assistidos-buscar-${mediaId}" class="form-control form-control-sm tabular-nums" value="0" min="0">
      </div>
      <div class="erro-salvar-dinamico text-danger small mb-2 d-none"></div>
      <button type="submit" class="btn btn-success btn-sm w-100 btn-salvar-dinamico">Salvar na coleção</button>
    `;

    containerAlvo.appendChild(formDinamico);

    const selectTipo = formDinamico.querySelector(`#tipo-buscar-${mediaId}`);
    const selectPlat = formDinamico.querySelector(`#plataforma-buscar-${mediaId}`);
    if (selectTipo) {
      this.listarTipos(selectTipo).then(() => {
        if (!selectTipo.isConnected) return;
        const opt = Array.from(selectTipo.options).find((o) => {
          const txt = this.vm.normalizarTexto(o.textContent);
          return payload.mediaType === "movie" ? txt === "filme" : txt === "serie";
        });
        if (opt) selectTipo.value = opt.value;
      });
    }
    if (selectPlat) this.listarPlataforma(selectPlat);

    formDinamico.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = formDinamico.querySelector(".btn-salvar-dinamico");
      const erroEl = formDinamico.querySelector(".erro-salvar-dinamico");
      const isSerie = payload.mediaType !== "movie";

      if (erroEl) {
        erroEl.classList.add("d-none");
        erroEl.textContent = "";
      }
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Salvando...`;
      }

      try {
        const detalhes = await this.vm.obterDadosTMDBPorId(payload.idtmdb, payload.mediaType, isSerie);
        const listaTemporadas =
          isSerie && Array.isArray(detalhes?.temporadas) && detalhes.temporadas.length
            ? await this.vm.normalizarTemporadasTMDB(detalhes.temporadas)
            : [];

        const totalEpTemp = listaTemporadas.reduce((acc, t) => acc + (t.listaEpisodios?.length || 0), 0);
        const registroSalvo = await this.salvarFormularioCatalogo(formDinamico, {
          listaTemporadasOverride: listaTemporadas,
          dadosTMDBOverride: {
            ...payload,
            titulo: detalhes?.titulo || payload.titulo,
            originalName: detalhes?.nome_original || payload.originalName,
            overview: detalhes?.sinopse || payload.overview,
            posterPath: detalhes?.poster || payload.posterPath,
            popularity: detalhes?.popularidade ?? payload.popularity,
            firstAirDate: detalhes?.exibicao && detalhes.exibicao !== "N/A" ? detalhes.exibicao : payload.firstAirDate,
            year: detalhes?.ano && detalhes.ano !== "N/A" ? detalhes.ano : payload.year,
            scoreTMDB: detalhes?.media_votos ?? payload.scoreTMDB,
            temporada: isSerie ? detalhes?.total_temporadas || listaTemporadas.length : 0,
            episodios: isSerie ? detalhes?.total_episodios || totalEpTemp : detalhes?.total_episodios || 1
          }
        });

        formDinamico.remove();
        const selectStatus = containerAlvo.querySelector(`#status-buscar-${mediaId}`);
        if (selectStatus) selectStatus.value = "";

        await this.atualizarVisualizacoes();
        const novoId = registroSalvo?.id ?? registroSalvo?.registro?.id ?? registroSalvo?.dados?.id;
        if (novoId !== null && novoId !== undefined && novoId !== "") {
          await this.abrirModalEditarCatalogo(novoId, { abaInicial: isSerie ? "tmdb-tab" : "dados-tab" });
        }
      } catch (error) {
        if (erroEl) {
          erroEl.textContent = error?.message || "Erro ao salvar título.";
          erroEl.classList.remove("d-none");
        }
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Salvar na coleção";
        }
      }
    });
  }
}