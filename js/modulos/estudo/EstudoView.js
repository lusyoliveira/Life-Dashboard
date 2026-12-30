import utils from "../../Utils/utils.js";
import { StatusViewModel } from "../status/StatusViewModel.js";
import { AreaViewModel } from "../areas/AreasViewModel.js";
import { PlataformaViewModel } from "../plataformas/PlataformasViewModel.js";
import { criarDataTable } from "../../componentes/tabelas/DataTable.js";
import { abrirModalAcao } from "../../Utils/modal.js";
import {
  graficoBarraHorizontalCategorias,
  graficoEstudoDistribuicao,
  graficoEstudoHorasArea,
  graficoEstudoProgressoAtivos
} from "../../componentes/graficos/GraficosFactory.js";
import { CORES_GRAFICOS } from "../../componentes/graficos/coresGraficos.js";
import {
  renderEtiquetaComIconeHTML,
  renderIconeColoridoHTML
} from "../../Utils/aparencia.js";

const CHAVE_CRONOGRAMA = "estudo_cronograma_semanal_v1";
const DIAS_CRONOGRAMA = [
  { id: "seg", label: "Segunda-feira" },
  { id: "ter", label: "Terça-feira" },
  { id: "qua", label: "Quarta-feira" },
  { id: "qui", label: "Quinta-feira" },
  { id: "sex", label: "Sexta-feira" },
  { id: "sab", label: "Sábado" },
  { id: "dom", label: "Domingo" }
];

const CRONOGRAMA_PADRAO = {
  seg: { foco: "Tecnologia", minutos: 60 },
  ter: { foco: "Design", minutos: 45 },
  qua: { foco: "Tecnologia", minutos: 60 },
  qui: { foco: "Desenho", minutos: 45 },
  sex: { foco: "Aquarela", minutos: 45 },
  sab: { foco: "Revisão e projetos", minutos: 90 },
  dom: { foco: "Descanso", minutos: 0 }
};

function obterIconeArea(nome = "") {
  const t = String(nome)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (t.includes("tecnolog") || t.includes("program") || t.includes("dados") || t.includes("dev")) return "bi-code-slash";
  if (t.includes("design") || t.includes("ui") || t.includes("ux")) return "bi-vector-pen";
  if (t.includes("desenh")) return "bi-pencil";
  if (t.includes("letter")) return "bi-type";
  if (t.includes("aquarel") || t.includes("pintur") || t.includes("arte")) return "bi-palette";
  if (t.includes("encadern") || t.includes("livro")) return "bi-book";
  if (t.includes("idiom") || t.includes("ingl")) return "bi-translate";
  if (t.includes("financ")) return "bi-graph-up";
  return "bi-journal-bookmark";
}

function escapar(texto) {
  return utils.escaparHTML(texto);
}

export class EstudoView {
  constructor(vm) {
    this.vm = vm;
    this.statusVM = new StatusViewModel();
    this.areaVM = new AreaViewModel();
    this.plataformaVM = new PlataformaViewModel();
    this.dimensaoDistribuicao = "area";
    this.dimensaoInvestimento = "area";
    this.filtros = {
      busca: "",
      areaId: "",
      plataformaId: "",
      statusId: "",
      apenasCertificados: false,
      apenasGratuitos: false
    };
    this.listaFiltradaAtual = [];
    this.areasCache = [];
    this.registrarEventosTabela();
  }

  registrarEventosTabela() {
    const tabela = document.getElementById("tabelaCursos");
    if (!tabela || tabela.dataset.eventosRegistrados === "1") return;
    tabela.dataset.eventosRegistrados = "1";

    tabela.addEventListener("click", async (e) => {
      const btnMaisAula = e.target.closest(".btn-mais-aula");
      const btnConcluir = e.target.closest(".btn-concluir-curso");
      const btnDuplicar = e.target.closest(".btn-duplicar-curso");
      const btnEditar = e.target.closest(".btn-editar");
      const btnExcluir = e.target.closest(".btn-excluir");

      if (btnMaisAula) {
        await this.vm.incrementarAula(btnMaisAula.dataset.id, 1);
        await this.atualizarVisualizacoes();
      } else if (btnConcluir) {
        await this.alternarConclusao(btnConcluir.dataset.id);
      } else if (btnDuplicar) {
        await this.vm.duplicarCurso(btnDuplicar.dataset.id);
        await this.atualizarVisualizacoes();
      } else if (btnEditar) {
        await this.abrirModalEditarCursos(btnEditar.dataset.id);
      } else if (btnExcluir) {
        await this.abrirModalExcluirCursos(btnExcluir.dataset.id);
      }
    });
  }

  async obterStatusConclusaoECursando() {
    const lista = await this.statusVM.obterStatus("Geral");
    const concluido =
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("conclu")) ||
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("complet")) ||
      null;
    const cursando =
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("cursando")) ||
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("andamento")) ||
      lista[0] ||
      null;
    return { concluido, cursando };
  }

  async alternarConclusao(id) {
    const curso = this.vm.cursos.find((c) => String(c.id) === String(id))
      || await this.vm.obterCursoPorID(id);
    if (!curso) return;

    const { concluido, cursando } = await this.obterStatusConclusaoECursando();
    const jaConcluido = this.vm.ehConcluido(curso);
    const destino = jaConcluido ? cursando : concluido;
    if (!destino?.id) return;

    await this.vm.alterarStatusCurso(id, destino.id, { marcarConcluido: !jaConcluido });
    await this.atualizarVisualizacoes();
  }

  classeStatusTexto(curso) {
    if (this.vm.ehConcluido(curso)) return "text-success";
    if (this.vm.ehEmAndamento(curso)) return "text-primary";
    if (this.vm.ehCancelado(curso)) return "text-body-secondary";
    return "text-warning";
  }

  async popularSelectsFiltros(areas, plataformas, statusLista) {
    const preencher = (id, itens, placeholder, valorAtual) => {
      const select = document.getElementById(id);
      if (!select) return;
      select.options.length = 0;
      select.add(new Option(placeholder, ""));
      itens.forEach((item) => select.add(new Option(item.Descricao, item.id)));
      if (valorAtual && itens.some((i) => String(i.id) === String(valorAtual))) {
        select.value = String(valorAtual);
      }
    };

    preencher("estudo-filtro-area", areas, "Todas as áreas", this.filtros.areaId);
    preencher("estudo-filtro-plataforma", plataformas, "Todas as plataformas", this.filtros.plataformaId);
    preencher("estudo-filtro-status", statusLista, "Todos os status", this.filtros.statusId);
  }

  async atualizarVisualizacoes() {
    const [, areas, plataformas, statusLista] = await Promise.all([
      this.vm.obterCursos(),
      this.areaVM.obterArea(),
      this.plataformaVM.obterPlataforma("Cursos"),
      this.statusVM.obterStatus("Geral")
    ]);
    this.areasCache = areas;

    await this.popularSelectsFiltros(areas, plataformas, statusLista);

    const stats = this.vm.calcularEstatisticas(areas);

    if (document.getElementById("kpi-estudo-progresso")) {
      this.renderEstatisticas(stats);
    }
    if (document.getElementById("estudo-cards-areas")) {
      this.renderCardsAreas(stats.resumoAreas);
    }
    if (document.getElementById("tabelaCursos")) {
      this.registrarEventosTabela();
      this.renderTabelaCursos();
    }
    if (document.getElementById("estudo-cronograma-grid")) {
      this.renderCronogramaSemanal(stats);
    }
    if (document.getElementById("estudo-plano-areas")) {
      this.renderPlanoPorArea(stats.resumoAreas);
    }
    if (document.getElementById("lista-cursando")) {
      this.renderCursando("lista-cursando");
    }
  }

  renderEstatisticas(stats = this.vm.calcularEstatisticas(this.areasCache)) {
    const elProg = document.getElementById("kpi-estudo-progresso");
    const elProgBarra = document.getElementById("kpi-estudo-progresso-barra");
    const elProgMeta = document.getElementById("kpi-estudo-progresso-meta");
    if (elProg) elProg.textContent = `${stats.progressoGeral}%`;
    if (elProgBarra) {
      elProgBarra.style.width = `${stats.progressoGeral}%`;
      elProgBarra.setAttribute("aria-valuenow", String(stats.progressoGeral));
    }
    if (elProgMeta) {
      elProgMeta.textContent = `${stats.totalAssistidas} de ${stats.totalAulas} aulas · ${stats.emAndamento} em andamento`;
    }

    const elHoras = document.getElementById("kpi-estudo-horas");
    const elHorasMeta = document.getElementById("kpi-estudo-horas-meta");
    if (elHoras) elHoras.textContent = `${stats.horasConcluidas.toLocaleString("pt-BR")} h`;
    if (elHorasMeta) {
      elHorasMeta.textContent = `de ${stats.totalHoras.toLocaleString("pt-BR")} h · ${stats.horasRestantes.toLocaleString("pt-BR")} h restantes`;
    }

    const elConc = document.getElementById("kpi-estudo-concluidos");
    const elConcMeta = document.getElementById("kpi-estudo-concluidos-meta");
    if (elConc) elConc.textContent = `${stats.concluidos} / ${stats.baseConclusao}`;
    if (elConcMeta) {
      elConcMeta.textContent = `${stats.taxaConclusao}% concluído · ${stats.totalCertificados} ${stats.totalCertificados === 1 ? "certificado" : "certificados"}`;
    }

    const elInv = document.getElementById("kpi-estudo-investimento");
    const elInvMeta = document.getElementById("kpi-estudo-investimento-meta");
    if (elInv) elInv.textContent = utils.formatarMoeda(stats.investimentoTotal);
    if (elInvMeta) {
      elInvMeta.textContent = `${utils.formatarMoeda(stats.custoPorHoraConcluida)} / h estudada`;
    }

    // Faixa de destaques automáticos
    const insightsEl = document.getElementById("estudo-insights");
    if (insightsEl) {
      if (stats.totalCursos === 0) {
        insightsEl.textContent = "Cadastre seu primeiro curso para acompanhar estatísticas de estudo.";
      } else {
        const itens = [];
        if (stats.insights.areaMaisHoras) {
          itens.push(`<span>Área com mais horas: <strong class="text-body">${escapar(stats.insights.areaMaisHoras.nome)}</strong> (${stats.insights.areaMaisHoras.horas.toLocaleString("pt-BR")} h)</span>`);
        }
        if (stats.insights.plataformaLider) {
          itens.push(`<span>Plataforma líder: <strong class="text-body">${escapar(stats.insights.plataformaLider.nome)}</strong> (${stats.insights.plataformaLider.qtd} ${stats.insights.plataformaLider.qtd === 1 ? "curso" : "cursos"})</span>`);
        }
        itens.push(`<span>Média nos cursos ativos: <strong class="text-body tabular-nums">${stats.progressoMedioAtivos}%</strong></span>`);
        itens.push(`<span>Ticket médio (pagos): <strong class="text-body tabular-nums">${utils.formatarMoeda(stats.custoPorCurso)}</strong></span>`);
        itens.push(`<span><strong class="text-body tabular-nums">${stats.cursosPagos}</strong> pagos · <strong class="text-body tabular-nums">${stats.cursosGratuitos}</strong> gratuitos</span>`);
        insightsEl.innerHTML = itens.join(`<span class="text-body-tertiary" aria-hidden="true">·</span>`);
      }
    }

    this.renderGraficos(stats);
  }

  renderCardsAreas(resumoAreas = []) {
    const container = document.getElementById("estudo-cards-areas");
    if (!container) return;

    if (resumoAreas.length === 0) {
      container.innerHTML = `<div class="col-12 small text-body-secondary">Nenhuma área cadastrada ainda.</div>`;
      return;
    }

    container.innerHTML = resumoAreas
      .map((area) => {
        const ativa = String(this.filtros.areaId) === String(area.id);
        const icone = area.icone || obterIconeArea(area.descricao);
        return `
          <div class="col-6 col-md-4 col-xl-2">
            <button
              type="button"
              class="estudo-area-card w-100 h-100 text-start ${ativa ? "ativo" : ""}"
              data-filtrar-area="${escapar(area.id)}"
              title="Filtrar cursos de ${escapar(area.descricao)}"
            >
              <div class="d-flex justify-content-between align-items-center mb-2">
                ${area.cor || area.icone
                  ? renderIconeColoridoHTML(icone, area.cor, { tamanho: "sm" })
                  : `<i class="bi ${icone} fs-5 ${ativa ? "text-primary" : "text-body-secondary"}"></i>`}
                <span class="small text-body-secondary tabular-nums">${area.progresso}%</span>
              </div>
              <div class="fw-semibold text-truncate mb-1">${escapar(area.descricao)}</div>
              <div class="small text-body-secondary tabular-nums mb-2">
                ${area.totalCursos} ${area.totalCursos === 1 ? "curso" : "cursos"} · ${area.horasTotal.toLocaleString("pt-BR")} h
              </div>
              <div class="progress fin-cat-bar">
                <div class="progress-bar ${area.progresso === 100 && area.totalCursos > 0 ? "bg-success" : "bg-primary"}" role="progressbar" style="width:${area.progresso}%;"></div>
              </div>
            </button>
          </div>
        `;
      })
      .join("");

    container.onclick = (e) => {
      const btn = e.target.closest("[data-filtrar-area]");
      if (!btn) return;
      const areaId = btn.dataset.filtrarArea;
      this.filtros.areaId = String(this.filtros.areaId) === String(areaId) ? "" : areaId;

      const select = document.getElementById("estudo-filtro-area");
      if (select) select.value = this.filtros.areaId;

      this.renderCardsAreas(resumoAreas);
      this.renderTabelaCursos();
    };
  }

  renderGraficos(stats = this.vm.calcularEstatisticas(this.areasCache)) {
    if (document.getElementById("graficoEstudoHorasArea")) {
      graficoEstudoHorasArea("graficoEstudoHorasArea", stats.porArea);
    }

    this.renderGraficoDistribuicao(stats);
    this.renderGraficoInvestimento(stats);

    const wrapProg = document.getElementById("wrap-estudo-progresso");
    const emptyProg = document.getElementById("empty-estudo-progresso");
    if (document.getElementById("graficoEstudoProgressoAtivos")) {
      if (stats.emAndamentoLista.length === 0) {
        wrapProg?.classList.add("d-none");
        emptyProg?.classList.remove("d-none");
      } else {
        wrapProg?.classList.remove("d-none");
        emptyProg?.classList.add("d-none");
        graficoEstudoProgressoAtivos("graficoEstudoProgressoAtivos", stats.emAndamentoLista.slice(0, 8));
      }
    }
  }

  renderGraficoDistribuicao(stats = this.vm.calcularEstatisticas(this.areasCache)) {
    const canvas = document.getElementById("graficoEstudoDistribuicao");
    if (!canvas) return;

    const dados =
      this.dimensaoDistribuicao === "plataforma"
        ? stats.porPlataforma
        : this.dimensaoDistribuicao === "status"
        ? stats.porStatus
        : stats.porArea;

    const wrap = document.getElementById("wrap-estudo-rosca");
    const empty = document.getElementById("empty-estudo-rosca");
    const totalEl = document.getElementById("total-estudo-rosca");
    const legendaEl = document.getElementById("legenda-estudo-ranking");

    if (!dados.labels.length || dados.total === 0) {
      wrap?.classList.add("d-none");
      empty?.classList.remove("d-none");
      return;
    }

    wrap?.classList.remove("d-none");
    empty?.classList.add("d-none");
    if (totalEl) totalEl.textContent = String(dados.total);

    graficoEstudoDistribuicao("graficoEstudoDistribuicao", dados);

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

  renderGraficoInvestimento(stats = this.vm.calcularEstatisticas(this.areasCache)) {
    const canvas = document.getElementById("graficoEstudoInvestimento");
    if (!canvas) return;

    const dados =
      this.dimensaoInvestimento === "plataforma"
        ? stats.investimentoPorPlataforma
        : stats.investimentoPorArea;

    const wrap = document.getElementById("wrap-estudo-investimento");
    const empty = document.getElementById("empty-estudo-investimento");

    if (!dados.labels.length) {
      wrap?.classList.add("d-none");
      empty?.classList.remove("d-none");
      return;
    }

    wrap?.classList.remove("d-none");
    empty?.classList.add("d-none");
    graficoBarraHorizontalCategorias("graficoEstudoInvestimento", dados);
  }

  // ===== Cronograma Semanal (localStorage) =====
  carregarCronograma() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_CRONOGRAMA) || "null");
      if (salvo && typeof salvo === "object") {
        const mesclado = {};
        DIAS_CRONOGRAMA.forEach(({ id }) => {
          mesclado[id] = {
            foco: typeof salvo[id]?.foco === "string" ? salvo[id].foco : CRONOGRAMA_PADRAO[id].foco,
            minutos: Math.max(0, Number(salvo[id]?.minutos) || 0)
          };
        });
        return mesclado;
      }
    } catch {
      // ignora erro de parse e usa padrão
    }
    return structuredClone(CRONOGRAMA_PADRAO);
  }

  salvarCronograma(cronograma) {
    localStorage.setItem(CHAVE_CRONOGRAMA, JSON.stringify(cronograma));
  }

  renderCronogramaSemanal(stats = this.vm.calcularEstatisticas(this.areasCache)) {
    const grid = document.getElementById("estudo-cronograma-grid");
    const resumo = document.getElementById("estudo-cronograma-resumo");
    if (!grid) return;

    const cronograma = this.carregarCronograma();
    const opcoesFoco = [
      "Descanso",
      "Revisão e projetos",
      ...this.areasCache.map((a) => a.Descricao)
    ];

    const atualizarResumo = (dados) => {
      if (!resumo) return;
      const totalMin = DIAS_CRONOGRAMA.reduce((acc, d) => acc + (Number(dados[d.id]?.minutos) || 0), 0);
      const horasSem = Number((totalMin / 60).toFixed(1));
      const previsao =
        horasSem > 0 && stats.horasEmAndamentoRestantes > 0
          ? ` · Estimativa para concluir ativos: ~${Math.ceil(stats.horasEmAndamentoRestantes / horasSem)} sem.`
          : "";
      resumo.textContent = `Meta semanal: ${horasSem.toLocaleString("pt-BR")} h (${totalMin} min)${previsao}`;
    };

    atualizarResumo(cronograma);

    grid.innerHTML = DIAS_CRONOGRAMA.map(({ id, label }) => {
      const atual = cronograma[id] || { foco: "Descanso", minutos: 0 };
      const listaOpcoes = opcoesFoco.includes(atual.foco)
        ? opcoesFoco
        : [atual.foco, ...opcoesFoco];

      return `
        <div class="estudo-dia-card" data-dia-id="${id}">
          <div class="fw-semibold small mb-2">${label}</div>
          <label class="form-label small text-body-secondary mb-1">Foco</label>
          <select class="form-select form-select-sm mb-2 estudo-crono-foco" data-dia="${id}" aria-label="Foco de ${label}">
            ${listaOpcoes.map((opt) => `<option value="${escapar(opt)}" ${opt === atual.foco ? "selected" : ""}>${escapar(opt)}</option>`).join("")}
          </select>
          <label class="form-label small text-body-secondary mb-1">Meta (min)</label>
          <input type="number" min="0" max="600" step="15" class="form-control form-control-sm tabular-nums estudo-crono-min" data-dia="${id}" value="${atual.minutos}" aria-label="Minutos de ${label}">
        </div>
      `;
    }).join("");

    grid.onchange = (e) => {
      const alvo = e.target;
      const diaId = alvo.dataset?.dia;
      if (!diaId || !cronograma[diaId]) return;

      if (alvo.classList.contains("estudo-crono-foco")) {
        cronograma[diaId].foco = alvo.value;
      } else if (alvo.classList.contains("estudo-crono-min")) {
        cronograma[diaId].minutos = Math.max(0, Math.min(600, Number(alvo.value) || 0));
        alvo.value = String(cronograma[diaId].minutos);
      }

      this.salvarCronograma(cronograma);
      atualizarResumo(cronograma);
    };
  }

  // ===== Plano de estudo dinâmico por Área =====
  renderPlanoPorArea(resumoAreas = []) {
    const container = document.getElementById("estudo-plano-areas");
    if (!container) return;

    if (resumoAreas.length === 0) {
      container.innerHTML = `<div class="col-12 small text-body-secondary">Nenhuma área cadastrada ainda.</div>`;
      return;
    }

    container.innerHTML = resumoAreas
      .map((area) => {
        const icone = area.icone || obterIconeArea(area.descricao);
        const listaCursosHTML = area.cursos.length === 0
          ? `<div class="small text-body-secondary py-3 text-center">Nenhum curso nesta área ainda.</div>`
          : area.cursos
              .map((c) => {
                const concluido = this.vm.ehConcluido(c);
                return `
                  <div class="py-2 border-bottom estudo-plano-item">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <div class="min-width-0 flex-grow-1">
                        <div class="small fw-semibold text-truncate ${concluido ? "text-decoration-line-through text-body-secondary" : ""}">${escapar(c.Descricao)}</div>
                        <div class="small text-body-secondary tabular-nums">${c.Assistido}/${c.Aulas} aulas · ${c.Progresso}% · ${escapar(c.Status?.descricao || "—")}</div>
                      </div>
                      <div class="d-flex align-items-center gap-1 flex-shrink-0">
                        ${!concluido && c.Aulas > c.Assistido ? `
                          <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1 estudo-plano-mais-aula" data-id="${escapar(c.id)}" title="Registrar +1 aula assistida">+1</button>
                        ` : ""}
                        <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 estudo-plano-editar" data-id="${escapar(c.id)}" title="Editar curso">
                          <i class="bi bi-pencil"></i>
                        </button>
                      </div>
                    </div>
                    <div class="progress fin-cat-bar mt-2">
                      <div class="progress-bar ${concluido ? "bg-success" : "bg-primary"}" style="width:${c.Progresso}%;"></div>
                    </div>
                  </div>
                `;
              })
              .join("");

        return `
          <div class="col-12 col-md-6 col-xl-4">
            <section class="fin-panel h-100 d-flex flex-column">
              <div class="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
                <div class="d-flex align-items-center gap-2">
                  <i class="bi ${icone} text-primary"></i>
                  <h3 class="h6 mb-0 fw-semibold">${escapar(area.descricao)}</h3>
                </div>
                <span class="small text-body-secondary tabular-nums">${area.concluidos}/${area.totalCursos} · ${area.horasTotal.toLocaleString("pt-BR")} h</span>
              </div>
              <div class="flex-grow-1">${listaCursosHTML}</div>
            </section>
          </div>
        `;
      })
      .join("");

    container.onclick = async (e) => {
      const btnMais = e.target.closest(".estudo-plano-mais-aula");
      const btnEditar = e.target.closest(".estudo-plano-editar");
      if (btnMais) {
        await this.vm.incrementarAula(btnMais.dataset.id, 1);
        await this.atualizarVisualizacoes();
      } else if (btnEditar && this.formHTML) {
        await this.abrirModalEditarCursos(btnEditar.dataset.id);
      }
    };
  }

  // ===== Modais de criação / edição / exclusão =====
  configurarPreviewProgressoForm() {
    const inputAulas = document.getElementById("aulas-adicionar");
    const inputAssistidos = document.getElementById("assistidos-adicionar");
    const preview = document.getElementById("curso-progresso-preview");
    if (!inputAulas || !inputAssistidos || !preview) return;

    const atualizar = () => {
      const aulas = Math.max(0, Number(inputAulas.value) || 0);
      const assistidos = Math.max(0, Number(inputAssistidos.value) || 0);
      const pct = aulas > 0 ? Math.min(100, Math.round((assistidos / aulas) * 100)) : 0;
      preview.textContent =
        aulas > 0
          ? `Progresso calculado: ${Math.min(assistidos, aulas)} de ${aulas} aulas (${pct}%)`
          : "Informe o total de aulas para calcular o progresso automaticamente.";
    };

    inputAulas.oninput = atualizar;
    inputAssistidos.oninput = atualizar;
    atualizar();
  }

  async abrirModalExcluirCursos(id) {
    const curso = this.vm.cursos.find((c) => String(c.id) === String(id));
    const nome = curso ? escapar(curso.Descricao) : "este curso";

    abrirModalAcao({
      titulo: "Excluir curso",
      conteudoHTML: `<p class="mb-0">Deseja realmente excluir <strong>${nome}</strong>?</p>`,
      textoConfirmar: "Excluir",
      classeBotao: "btn-danger",
      onConfirmar: async () => {
        await this.vm.excluirCurso(id);
        await this.atualizarVisualizacoes();
      }
    });
  }

  async abrirModalCriarCursos() {
    abrirModalAcao({
      titulo: "Novo curso",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar",
      onConfirmar: async () => {
        const form = document.getElementById("formCurso");
        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }
        await this.salvarFormularioCursos(form);
        await this.atualizarVisualizacoes();
      }
    });

    utils.limparFormulario("formCurso", ["id-adicionar"]);

    const hoje = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const compraInput = document.getElementById("compra-adicionar");
    if (compraInput) {
      compraInput.value = `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}-${pad(hoje.getDate())}`;
    }

    this.configurarPreviewProgressoForm();

    await Promise.all([
      this.listarArea("area-adicionar"),
      this.listarPlataforma("escola-adicionar"),
      this.listarStatus("status-adicionar")
    ]);
  }

  async abrirModalEditarCursos(id) {
    const curso = await this.vm.obterCursoPorID(id);
    if (!curso) return;

    abrirModalAcao({
      titulo: "Editar curso",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar alterações",
      onConfirmar: async () => {
        const form = document.getElementById("formCurso");
        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }
        await this.salvarFormularioCursos(form);
        await this.atualizarVisualizacoes();
      }
    });

    await Promise.all([
      this.listarArea("area-adicionar"),
      this.listarPlataforma("escola-adicionar"),
      this.listarStatus("status-adicionar")
    ]);

    document.getElementById("id-adicionar").value = curso.id;
    document.getElementById("curso-adicionar").value = curso.Descricao || "";
    document.getElementById("instrutor-adicionar").value = curso.Professor || "";
    document.getElementById("capa-adicionar").value = curso.Capa || "";
    document.getElementById("link-adicionar").value = curso.Link || "";
    document.getElementById("anotacoes-adicionar").value = curso.Anotacoes || "";
    document.getElementById("aulas-adicionar").value = String(curso.Aulas);
    document.getElementById("assistidos-adicionar").value = String(curso.Assistido);
    document.getElementById("horas-adicionar").value = String(curso.Horas);
    document.getElementById("valor-adicionar").value = String(curso.Valor);
    document.getElementById("compra-adicionar").value = this.vm.formatarDateInput(curso.Comprado);
    document.getElementById("certificado-adicionar").checked = Boolean(curso.Certificado);

    if (curso.Area?.id) document.getElementById("area-adicionar").value = String(curso.Area.id);
    if (curso.Plataforma?.id) document.getElementById("escola-adicionar").value = String(curso.Plataforma.id);
    if (curso.Status?.id) document.getElementById("status-adicionar").value = String(curso.Status.id);

    this.configurarPreviewProgressoForm();
  }

  async salvarFormularioCursos(form) {
    const idInput = form.querySelector("#id-adicionar")?.value || null;
    const aulas = Math.max(0, parseInt(form.querySelector("#aulas-adicionar").value, 10) || 0);
    const assistidoBruto = Math.max(0, parseInt(form.querySelector("#assistidos-adicionar").value, 10) || 0);
    const assistido = aulas > 0 ? Math.min(aulas, assistidoBruto) : assistidoBruto;

    const payload = {
      descricao: form.querySelector("#curso-adicionar").value.trim(),
      professor: form.querySelector("#instrutor-adicionar").value.trim(),
      capa: form.querySelector("#capa-adicionar").value.trim(),
      link: form.querySelector("#link-adicionar")?.value.trim() || "",
      anotacoes: form.querySelector("#anotacoes-adicionar")?.value.trim() || "",
      plataformaId: form.querySelector("#escola-adicionar").value,
      areaId: form.querySelector("#area-adicionar").value,
      statusId: form.querySelector("#status-adicionar").value,
      aulas,
      assistido,
      horas: Math.max(0, parseFloat(form.querySelector("#horas-adicionar").value) || 0),
      valor: Math.max(0, parseFloat(form.querySelector("#valor-adicionar").value) || 0),
      comprado: utils.formatarParaISO(form.querySelector("#compra-adicionar").value),
      certificado: Boolean(form.querySelector("#certificado-adicionar").checked)
    };

    if (idInput) {
      payload.id = parseInt(idInput, 10);
    }

    await this.vm.salvarCurso(payload);
  }

  async listarCursos() {
    await this.vm.obterCursos();
    this.renderTabelaCursos();
  }

  renderTabelaCursos() {
    const lista = this.vm.filtrarCursos(this.filtros);
    this.listaFiltradaAtual = lista;

    const resumoEl = document.getElementById("estudo-lista-resumo");
    if (resumoEl) {
      const total = this.vm.cursos.length;
      resumoEl.textContent =
        lista.length === total
          ? `${total} ${total === 1 ? "curso" : "cursos"} cadastrados`
          : `Exibindo ${lista.length} de ${total} cursos`;
    }

    criarDataTable({
      tabelaId: "tabelaCursos",
      dados: lista,
      colunas: [
        {
          title: "Curso",
          data: "Descricao",
          render: (titulo, type, row) => {
            if (type === "sort" || type === "filter") {
              return `${titulo} ${row.Professor || ""} ${row.Plataforma?.descricao || ""}`;
            }
            const sub = [];
            if (row.Professor) sub.push(escapar(row.Professor));
            if (row.Plataforma?.descricao) {
              sub.push(renderEtiquetaComIconeHTML(row.Plataforma, { tamanho: "xs" }));
            }
            if (row.Certificado) sub.push(`<span class="text-success">Certificado</span>`);
            return `
              <div class="estudo-tabela-titulo">
                <div class="fw-semibold ${this.vm.ehConcluido(row) ? "text-body-secondary" : ""}">${escapar(titulo)}</div>
                ${sub.length ? `<div class="small text-body-secondary d-flex flex-wrap align-items-center gap-1">${sub.join(" · ")}</div>` : ""}
              </div>
            `;
          }
        },
        {
          title: "Área",
          data: "Area",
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
                  <span>${row.Assistido}/${row.Aulas}</span>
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
          title: "Horas",
          data: "Horas",
          render: (h, type) => {
            if (type === "sort" || type === "type") return h;
            return `<span class="small tabular-nums text-nowrap">${Number(h).toLocaleString("pt-BR")} h</span>`;
          }
        },
        {
          title: "Investimento",
          data: "Valor",
          render: (v, type) => {
            if (type === "sort" || type === "type") return v;
            return `<span class="small tabular-nums text-nowrap ${v === 0 ? "text-body-secondary" : ""}">${v === 0 ? "Gratuito" : utils.formatarMoeda(v)}</span>`;
          }
        },
        {
          title: "Status",
          data: "Status",
          render: (data, type, row) => {
            const desc = data?.descricao || "—";
            if (type === "sort" || type === "filter") return desc;
            return `<span class="small">${renderEtiquetaComIconeHTML(data, { fallback: "—", tamanho: "xs", classeTexto: `fw-medium ${this.classeStatusTexto(row)}` })}</span>`;
          }
        },
        {
          title: "Aquisição",
          data: "Comprado",
          render: (data, type) => {
            if (type === "sort" || type === "type") {
              return this.vm.obterDateLocal(data)?.getTime() ?? 0;
            }
            return `<span class="small tabular-nums text-nowrap">${this.vm.formatarDataBR(data)}</span>`;
          }
        },
        {
          title: "Ações",
          data: null,
          orderable: false,
          searchable: false,
          className: "text-end text-nowrap",
          render: (_data, _type, row) => {
            const concluido = this.vm.ehConcluido(row);
            const idEsc = escapar(row.id);
            return `
              <div class="d-inline-flex align-items-center gap-1">
                ${!concluido && row.Aulas > row.Assistido ? `
                  <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1 btn-mais-aula" data-id="${idEsc}" title="Registrar +1 aula assistida">+1</button>
                ` : ""}
                <button type="button" class="btn btn-sm btn-link p-1 ${concluido ? "text-success" : "text-body-secondary"} btn-concluir-curso" data-id="${idEsc}" title="${concluido ? "Reabrir curso" : "Marcar como concluído"}">
                  <i class="bi ${concluido ? "bi-arrow-counterclockwise" : "bi-check2-circle"}"></i>
                </button>
                <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 btn-duplicar-curso" data-id="${idEsc}" title="Duplicar curso">
                  <i class="bi bi-copy"></i>
                </button>
                <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 btn-editar" data-id="${idEsc}" title="Editar curso">
                  <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir btn-excluir" data-id="${idEsc}" title="Excluir curso">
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

  // ===== Card "Cursando" na Home (corrigido!) =====
  renderCursando(elementoId) {
    const cursando = this.vm.cursando(3);
    const elementoDestino = document.getElementById(elementoId);
    if (!elementoDestino) return;

    elementoDestino.innerHTML = "";
    if (cursando.length === 0) {
      const liMensagem = document.createElement("li");
      liMensagem.className = "list-group-item bg-transparent text-body-secondary small px-0 border-0";
      liMensagem.textContent = "Não há cursos em andamento no momento.";
      elementoDestino.appendChild(liMensagem);
      return;
    }

    cursando.forEach((curso) => {
      const li = document.createElement("li");
      li.className = "list-group-item bg-transparent px-0 py-2 border-bottom";

      const icone = curso.Area?.icone || obterIconeArea(curso.Area?.descricao);
      const progresso = curso.Progresso;
      const miniatura = utils.renderMiniatura(curso.Capa);
      const dataCompra = this.vm.obterDateLocal(curso.Comprado);
      const tempo = dataCompra ? utils.calculaTempoData(dataCompra) : "";

      li.innerHTML = `
        <div class="d-flex gap-3 align-items-center">
          ${miniatura
            ? `<img src="${escapar(miniatura)}" alt="${escapar(curso.Descricao)}" class="estudo-home-thumb flex-shrink-0" referrerpolicy="no-referrer">`
            : `<div class="estudo-home-thumb estudo-home-thumb-fallback flex-shrink-0">${curso.Area?.cor ? renderIconeColoridoHTML(icone, curso.Area.cor, { tamanho: "sm" }) : `<i class="bi ${icone}"></i>`}</div>`
          }
          <div class="flex-grow-1 min-width-0">
            <div class="fw-semibold small text-truncate">${escapar(curso.Descricao)}</div>
            <div class="small text-body-secondary mb-1 d-flex align-items-center gap-1 text-truncate">${curso.Area?.descricao ? renderEtiquetaComIconeHTML(curso.Area, { tamanho: "xs" }) : ""}${tempo ? ` · ${escapar(tempo)}` : ""}</div>
            <div class="d-flex align-items-center gap-2">
              <div class="progress fin-cat-bar flex-grow-1">
                <div class="progress-bar bg-primary" style="width:${progresso}%;"></div>
              </div>
              <span class="small tabular-nums text-body-secondary">${progresso}%</span>
            </div>
          </div>
        </div>
      `;

      const img = li.querySelector("img");
      if (img) {
        img.addEventListener("error", () => {
          const fallback = document.createElement("div");
          fallback.className = "estudo-home-thumb estudo-home-thumb-fallback flex-shrink-0";
          fallback.innerHTML = `<i class="bi ${icone}"></i>`;
          img.replaceWith(fallback);
        });
      }

      elementoDestino.appendChild(li);
    });
  }

  exportarCSV() {
    const linhas = this.listaFiltradaAtual.length > 0 ? this.listaFiltradaAtual : this.vm.cursos;
    const escaparCampo = (valor) => `"${String(valor ?? "").replace(/"/g, '""')}"`;

    const cabecalho = [
      "ID",
      "Curso",
      "Instrutor",
      "Área",
      "Plataforma",
      "Status",
      "Aulas assistidas",
      "Total de aulas",
      "Progresso (%)",
      "Horas",
      "Valor (R$)",
      "Certificado",
      "Data de aquisição",
      "Anotações"
    ];

    const corpo = linhas.map((c) => [
      c.id,
      c.Descricao,
      c.Professor,
      c.Area?.descricao || "",
      c.Plataforma?.descricao || "",
      c.Status?.descricao || "",
      c.Assistido,
      c.Aulas,
      c.Progresso,
      c.Horas,
      c.Valor.toFixed(2).replace(".", ","),
      c.Certificado ? "Sim" : "Não",
      this.vm.formatarDataBR(c.Comprado),
      c.Anotacoes || ""
    ]);

    const csv = "\uFEFF" + [cabecalho, ...corpo]
      .map((row) => row.map(escaparCampo).join(";"))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "estudo-cursos.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async listarStatus(elementoId) {
    const status = await this.statusVM.obterStatus("Geral");
    utils.popularSelect(status, elementoId);
  }

  async listarArea(elementoId) {
    const area = await this.areaVM.obterArea();
    utils.popularSelect(area, elementoId);
  }

  async listarPlataforma(elementoId) {
    const plataforma = await this.plataformaVM.obterPlataforma("Cursos");
    utils.popularSelect(plataforma, elementoId);
  }
}