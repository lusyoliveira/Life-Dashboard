import utils from "../../Utils/utils.js";
import { CategoriaViewModel } from "../categorias/CategoriasViewModel.js";
import { StatusViewModel } from "../status/StatusViewModel.js";
import { TipoViewModel } from "../tipos/TipoViewModel.js";
import { GrupoViewModel } from "../grupos/GruposViewModel.js";
import { renderEtiquetaComIconeHTML } from "../../Utils/aparencia.js";
import {
  graficoAgendaDiasSemana,
  graficoAgendaDistribuicao,
  graficoAgendaTendencia,
  graficoAgendaTurnos
} from "../../componentes/graficos/GraficosFactory.js";
import { CORES_GRAFICOS } from "../../componentes/graficos/coresGraficos.js";
import { criarDataTable } from "../../componentes/tabelas/DataTable.js";
import { abrirModalAcao } from "../../Utils/modal.js";
import { ContatosViewModel } from "../contatos/ContatosViewModel.js";
import {
  aplicarFallbackImagensAvatar,
  calcularIdadeNoAno,
  criarAvatarElemento,
  ehAniversarioNoDia,
  escaparHTML,
  gerarAvatarHTML,
  obterNomeCompleto
} from "../contatos/contatosUI.js";

export class AgendaView {
  constructor(vm) {
    this.vm = vm;
    this.contatosVM = new ContatosViewModel("contatos");
    this.statusVM = new StatusViewModel();
    this.categoriaVM = new CategoriaViewModel();
    this.tipoVM = new TipoViewModel();
    this.grupoVM = new GrupoViewModel();
    this.contatosSelecionadosIds = [];
    this.calendarioAtivo = null;
    this.termoBuscaCalendario = "";

    const hoje = new Date();
    this.anoRef = hoje.getFullYear();
    this.mesRef = hoje.getMonth();
    this.dimensaoDistribuicao = "categoria";
    this.modoRadar = "proximos";
    this.filtros = {
      busca: "",
      periodo: "todos",
      grupoId: "",
      categoriaId: "",
      tipoId: "",
      statusId: "",
      apenasRecorrentes: false
    };
    this.listaFiltradaAtual = [];

    this.registrarEventosTabela();
  }

  registrarEventosTabela() {
    const tabela = document.getElementById("tabelaAgenda");
    if (!tabela || tabela.dataset.eventosRegistrados === "1") return;
    tabela.dataset.eventosRegistrados = "1";

    tabela.addEventListener("click", async (e) => {
      const btnConcluir = e.target.closest(".btn-concluir-agenda");
      const btnDuplicar = e.target.closest(".btn-duplicar-agenda");
      const btnEditar = e.target.closest(".btn-editar");
      const btnExcluir = e.target.closest(".btn-excluir");

      if (btnConcluir) {
        await this.alternarConclusao(btnConcluir.dataset.id);
      } else if (btnDuplicar) {
        await this.vm.duplicarAgenda(btnDuplicar.dataset.id);
        await this.atualizarVisualizacoes();
      } else if (btnEditar) {
        await this.abrirModalEditarAgenda(btnEditar.dataset.id);
      } else if (btnExcluir) {
        await this.abrirModalExcluirAgenda(btnExcluir.dataset.id);
      }
    });
  }

  async obterStatusConclusaoEPendente() {
    const lista = await this.statusVM.obterStatus("Geral");
    const concluido =
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("conclu")) ||
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("finaliz")) ||
      null;
    const pendente =
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("pend")) ||
      lista.find((s) => this.vm.normalizarTexto(s.Descricao).includes("andamento")) ||
      lista[0] ||
      null;
    return { concluido, pendente };
  }

  async alternarConclusao(id) {
    const item = this.vm.agenda.find((a) => String(a.id) === String(id))
      || await this.vm.obterAgendaPorID(id);
    if (!item) return;

    const { concluido, pendente } = await this.obterStatusConclusaoEPendente();
    const novoStatus = this.vm.ehConcluido(item) ? pendente : concluido;
    if (!novoStatus?.id) return;

    await this.vm.alterarStatus(id, novoStatus.id);
    await this.atualizarVisualizacoes();
  }

  classeStatusTexto(item) {
    if (this.vm.ehConcluido(item)) return "text-success";
    if (this.vm.ehCancelado(item)) return "text-body-secondary";
    if (this.vm.ehAtrasado(item)) return "text-danger";
    if (this.vm.ehEmAndamento(item)) return "text-primary";
    return "text-warning";
  }

  classeStatusCalendario(item) {
    if (this.vm.ehConcluido(item)) return "agenda-cal-evento-concluido";
    if (this.vm.ehCancelado(item)) return "agenda-cal-evento-cancelado";
    if (this.vm.ehAtrasado(item)) return "agenda-cal-evento-atrasado";
    if (this.vm.ehEmAndamento(item)) return "agenda-cal-evento-andamento";
    return "agenda-cal-evento-pendente";
  }

  async abrirModalExcluirAgenda(id) {
    const item = this.vm.agenda.find((a) => String(a.id) === String(id));
    const titulo = item ? escaparHTML(item.Titulo) : "este agendamento";

    abrirModalAcao({
      titulo: "Excluir agendamento",
      conteudoHTML: `<p class="mb-0">Deseja realmente excluir <strong>${titulo}</strong>?</p>`,
      textoConfirmar: "Excluir",
      classeBotao: "btn-danger",
      onConfirmar: async () => {
        await this.vm.excluirAgenda(id);
        await this.atualizarVisualizacoes();
      }
    });
  }

  async popularSelectsFiltros() {
    const [grupos, categorias, tipos, statusLista] = await Promise.all([
      this.grupoVM.obterGrupos("Agenda"),
      this.categoriaVM.obterCategoria("Agenda"),
      this.tipoVM.obterTipos("Agenda"),
      this.statusVM.obterStatus("Geral")
    ]);

    const preencher = (id, itens, placeholder, valorAtual) => {
      const select = document.getElementById(id);
      if (!select) return;
      select.options.length = 0;
      select.add(new Option(placeholder, ""));
      itens.forEach((item) => {
        select.add(new Option(item.Descricao ?? item.Nome, item.id));
      });
      if (valorAtual && itens.some((i) => String(i.id) === String(valorAtual))) {
        select.value = String(valorAtual);
      }
    };

    preencher("agenda-filtro-grupo", grupos, "Todos grupos", this.filtros.grupoId);
    preencher("agenda-filtro-categoria", categorias, "Todas categorias", this.filtros.categoriaId);
    preencher("agenda-filtro-tipo", tipos, "Todos tipos", this.filtros.tipoId);
    preencher("agenda-filtro-status", statusLista, "Todos status", this.filtros.statusId);
  }

  atualizarLabelMesReferencia() {
    const el = document.getElementById("agendaMesAno");
    if (!el) return;
    const data = new Date(this.anoRef, this.mesRef, 1);
    const texto = data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    el.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  async atualizarVisualizacoes() {
    await this.vm.obterAgenda();
    this.atualizarLabelMesReferencia();
    await this.popularSelectsFiltros();

    if (document.getElementById("kpi-agenda-mes")) {
      this.renderEstatisticas();
    }
    if (document.getElementById("tabelaAgenda")) {
      this.registrarEventosTabela();
      this.renderTabelaAgenda();
    }
    if (document.getElementById("proximos-compromissos")) {
      this.renderProximosCompromissos("proximos-compromissos", 10);
    }
    if (this.calendarioAtivo) {
      const { mes, ano, elementoId } = this.calendarioAtivo;
      if (document.getElementById(elementoId)) {
        await this.preencherCalendario(mes, ano, elementoId);
      }
    }
  }

  renderEstatisticas() {
    const stats = this.vm.calcularEstatisticas(this.anoRef, this.mesRef);

    // KPIs
    const elMes = document.getElementById("kpi-agenda-mes");
    const elMesMeta = document.getElementById("kpi-agenda-mes-meta");
    if (elMes) elMes.textContent = String(stats.totalMes);
    if (elMesMeta) {
      const deltaTexto =
        stats.deltaMes === 0
          ? "Igual ao mês anterior"
          : `${stats.deltaMes > 0 ? "+" : ""}${stats.deltaMes} vs. mês anterior`;
      elMesMeta.textContent = `${stats.ativosMes} em aberto · ${deltaTexto}`;
    }

    const el7 = document.getElementById("kpi-agenda-7dias");
    const el7Meta = document.getElementById("kpi-agenda-7dias-meta");
    if (el7) el7.textContent = String(stats.proximos7Dias);
    if (el7Meta) {
      const partes = [
        stats.ativosHoje === 0
          ? "Nenhum para hoje"
          : `${stats.ativosHoje} ${stats.ativosHoje === 1 ? "para hoje" : "para hoje"}`
      ];
      if (stats.atrasados > 0) {
        partes.push(`${stats.atrasados} ${stats.atrasados === 1 ? "atrasado" : "atrasados"}`);
      }
      el7Meta.textContent = partes.join(" · ");
      el7Meta.className = `small mt-1 ${stats.atrasados > 0 ? "text-danger" : "text-body-secondary"}`;
    }

    const elConc = document.getElementById("kpi-agenda-conclusao");
    const elConcMeta = document.getElementById("kpi-agenda-conclusao-meta");
    if (elConc) elConc.textContent = `${stats.taxaConclusao}%`;
    if (elConcMeta) {
      elConcMeta.textContent = `${stats.concluidosGeral} de ${stats.baseConclusao} válidos · ${stats.canceladosGeral} cancelados`;
    }

    const elRec = document.getElementById("kpi-agenda-recorrentes");
    const elRecMeta = document.getElementById("kpi-agenda-recorrentes-meta");
    if (elRec) elRec.textContent = String(stats.totalRecorrentes);
    if (elRecMeta) {
      const det = stats.recorrenciaDetalhe;
      elRecMeta.textContent = `${det.semanal} sem · ${det.mensal} men · ${det.anual} anu`;
    }

    // Atualizar contagem no botão de atrasados
    const btnAtrasados = document.getElementById("btn-radar-atrasados");
    if (btnAtrasados) {
      btnAtrasados.textContent = stats.atrasados > 0 ? `Atrasados (${stats.atrasados})` : "Atrasados";
    }

    // Faixa de destaques automáticos (unboxed metadata com separador ·)
    const insightsEl = document.getElementById("agenda-insights");
    if (insightsEl) {
      if (stats.totalGeral === 0) {
        insightsEl.textContent = "Cadastre seus primeiros compromissos para visualizar padrões da sua rotina.";
      } else {
        const itens = [];
        if (stats.insights.diaMaisCheio) {
          itens.push(`<span>Dia mais cheio: <strong class="text-body">${escaparHTML(stats.insights.diaMaisCheio.nome)}</strong> (${stats.insights.diaMaisCheio.qtd})</span>`);
        }
        if (stats.insights.turnoMaisComum) {
          itens.push(`<span>Turno de pico: <strong class="text-body">${escaparHTML(stats.insights.turnoMaisComum.label)}</strong></span>`);
        }
        if (stats.insights.topCategoria) {
          itens.push(`<span>Categoria líder: <strong class="text-body">${escaparHTML(stats.insights.topCategoria.nome)}</strong> (${stats.insights.topCategoria.pct}%)</span>`);
        }
        itens.push(`<span>Média semanal (6 meses): <strong class="text-body tabular-nums">${stats.insights.mediaSemanal.toLocaleString("pt-BR")}</strong></span>`);
        if (stats.comContatos > 0) {
          itens.push(`<span>Com contatos: <strong class="text-body tabular-nums">${stats.comContatos}</strong></span>`);
        }
        insightsEl.innerHTML = itens.join(`<span class="text-body-tertiary" aria-hidden="true">·</span>`);
      }
    }

    // Gráficos
    this.renderGraficos(stats);
  }

  renderGraficos(stats = this.vm.calcularEstatisticas(this.anoRef, this.mesRef)) {
    if (document.getElementById("graficoAgendaTendencia")) {
      graficoAgendaTendencia("graficoAgendaTendencia", stats.tendencia);
    }

    if (document.getElementById("graficoAgendaDiasSemana")) {
      graficoAgendaDiasSemana("graficoAgendaDiasSemana", stats.porDiaSemana);
    }

    if (document.getElementById("graficoAgendaTurnos")) {
      graficoAgendaTurnos("graficoAgendaTurnos", stats.porTurno);
    }

    this.renderGraficoDistribuicao(stats);
  }

  renderGraficoDistribuicao(stats = this.vm.calcularEstatisticas(this.anoRef, this.mesRef)) {
    const canvas = document.getElementById("graficoCategoria");
    if (!canvas) return;

    const dados =
      this.dimensaoDistribuicao === "tipo"
        ? stats.porTipo
        : this.dimensaoDistribuicao === "status"
        ? stats.porStatus
        : this.dimensaoDistribuicao === "grupo"
        ? stats.porGrupo
        : stats.porCategoria;

    const wrap = document.getElementById("wrap-grafico-categoria");
    const empty = document.getElementById("empty-grafico-categoria");
    const totalEl = document.getElementById("total-agenda-rosca");
    const legendaEl = document.getElementById("legenda-agenda-ranking");

    if (!dados.labels.length || dados.total === 0) {
      wrap?.classList.add("d-none");
      empty?.classList.remove("d-none");
      return;
    }

    wrap?.classList.remove("d-none");
    empty?.classList.add("d-none");
    if (totalEl) totalEl.textContent = String(dados.total);

    graficoAgendaDistribuicao("graficoCategoria", dados);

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
                  <span class="text-truncate">${escaparHTML(label)}</span>
                </span>
                <span class="tabular-nums text-body-secondary text-nowrap">${val} · ${pct}%</span>
              </div>
              <div class="progress fin-cat-bar">
                <div class="progress-bar" role="progressbar" style="width:${pct}%; background-color:${cor};" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }
  }

  // ===== Seletor de contatos =====
  async configurarSeletorContatos(idsIniciais = []) {
    const selecionadosEl = document.getElementById("agenda-contatos-selecionados");
    const buscaEl = document.getElementById("agenda-contatos-busca");
    const sugestoesEl = document.getElementById("agenda-contatos-sugestoes");
    if (!selecionadosEl || !buscaEl || !sugestoesEl) return;

    await this.contatosVM.obterContatos();
    const todos = this.contatosVM.contatos;

    this.contatosSelecionadosIds = [...new Set(
      (Array.isArray(idsIniciais) ? idsIniciais : [])
        .filter((id) => id !== null && id !== undefined && id !== "")
        .map((id) => (Number.isNaN(Number(id)) ? String(id) : Number(id)))
    )].filter((id) => todos.some((c) => String(c.id) === String(id)));

    const renderSelecionados = () => {
      if (this.contatosSelecionadosIds.length === 0) {
        selecionadosEl.innerHTML = `<span class="text-body-secondary small">Nenhum contato vinculado ainda.</span>`;
        return;
      }

      selecionadosEl.innerHTML = this.contatosSelecionadosIds
        .map((id) => {
          const contato = todos.find((c) => String(c.id) === String(id));
          if (!contato) return "";
          const nome = escaparHTML(obterNomeCompleto(contato));
          return `
            <span class="agenda-contato-chip" data-chip-id="${escaparHTML(contato.id)}">
              ${gerarAvatarHTML(contato, { tamanho: 22, classeExtra: "flex-shrink-0" })}
              <span class="text-truncate" style="max-width:160px;">${nome}</span>
              <button
                type="button"
                class="agenda-contato-chip-remover"
                data-remover-contato="${escaparHTML(contato.id)}"
                title="Remover ${nome}"
                aria-label="Remover ${nome}"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </span>
          `;
        })
        .join("");

      aplicarFallbackImagensAvatar(selecionadosEl);
    };

    const renderSugestoes = () => {
      if (todos.length === 0) {
        sugestoesEl.innerHTML = `
          <div class="p-2 text-body-secondary small text-center">
            Nenhum contato cadastrado ainda. Cadastre contatos no menu lateral.
          </div>
        `;
        return;
      }

      const termo = buscaEl.value.trim().toLowerCase();
      const disponiveis = todos.filter((contato) => {
        if (this.contatosSelecionadosIds.some((id) => String(id) === String(contato.id))) {
          return false;
        }
        if (!termo) return true;
        const texto = [contato.nome, contato.sobrenome, contato.apelido, contato.email, contato.telefone, contato.empresa]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return texto.includes(termo);
      });

      if (disponiveis.length === 0) {
        sugestoesEl.innerHTML = `
          <div class="p-2 text-body-secondary small text-center">
            ${termo ? "Nenhum contato disponível para essa busca." : "Todos os contatos cadastrados já foram vinculados."}
          </div>
        `;
        return;
      }

      sugestoesEl.innerHTML = disponiveis
        .slice(0, 12)
        .map((contato) => {
          const nome = escaparHTML(obterNomeCompleto(contato));
          const detalhe = escaparHTML(contato.telefone || contato.email || contato.grupo || "");
          return `
            <button type="button" class="agenda-contato-opcao" data-adicionar-contato="${escaparHTML(contato.id)}">
              <span class="d-flex align-items-center gap-2 min-width-0">
                ${gerarAvatarHTML(contato, { tamanho: 26, classeExtra: "flex-shrink-0" })}
                <span class="text-truncate">
                  <strong class="fw-medium">${nome}</strong>
                  ${detalhe ? `<span class="text-body-secondary ms-1 small">${detalhe}</span>` : ""}
                </span>
              </span>
              <span class="text-primary small text-nowrap"><i class="bi bi-plus-lg me-1"></i>Adicionar</span>
            </button>
          `;
        })
        .join("");

      aplicarFallbackImagensAvatar(sugestoesEl);
    };

    selecionadosEl.onclick = (e) => {
      const btn = e.target.closest("[data-remover-contato]");
      if (!btn) return;
      const idRemover = btn.dataset.removerContato;
      this.contatosSelecionadosIds = this.contatosSelecionadosIds.filter(
        (id) => String(id) !== String(idRemover)
      );
      renderSelecionados();
      renderSugestoes();
    };

    sugestoesEl.onclick = (e) => {
      const btn = e.target.closest("[data-adicionar-contato]");
      if (!btn) return;
      const idRaw = btn.dataset.adicionarContato;
      const idNovo = Number.isNaN(Number(idRaw)) ? String(idRaw) : Number(idRaw);
      if (!this.contatosSelecionadosIds.some((id) => String(id) === String(idNovo))) {
        this.contatosSelecionadosIds.push(idNovo);
      }
      renderSelecionados();
      renderSugestoes();
    };

    buscaEl.oninput = renderSugestoes;

    renderSelecionados();
    renderSugestoes();
  }

  configurarToggleRecorrencia() {
    const checkbox = document.getElementById("recorrente-adicionar");
    const container = document.getElementById("periodicidade");
    if (!checkbox || !container) return;

    const aplicar = () => {
      container.classList.toggle("d-none", !checkbox.checked);
    };

    checkbox.onchange = aplicar;
    aplicar();
  }

  async abrirModalCriarAgenda(dataInicial = null) {
    abrirModalAcao({
      titulo: "Novo agendamento",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar",
      onConfirmar: async () => {
        const form = document.getElementById("formAgenda");
        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }
        await this.salvarFormularioAgenda(form);
        await this.atualizarVisualizacoes();
      }
    });

    utils.limparFormulario("formAgenda", ["id-adicionar"]);

    const agora = new Date();
    agora.setMinutes(0, 0, 0);
    agora.setHours(agora.getHours() + 1);
    const pad = (n) => String(n).padStart(2, "0");
    const padraoData = dataInicial || `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}T${pad(agora.getHours())}:00`;
    const dataInput = document.getElementById("data-adicionar");
    if (dataInput) dataInput.value = padraoData;

    this.configurarToggleRecorrencia();

    await Promise.all([
      this.listarGrupos("grupo-adicionar"),
      this.listarTipos("tipo-adicionar"),
      this.listarCategoria("categoria-adicionar"),
      this.listarStatus("status-adicionar"),
      this.configurarSeletorContatos([])
    ]);
  }

  async abrirModalEditarAgenda(id) {
    const agenda = await this.vm.obterAgendaPorID(id);
    if (!agenda) return;

    abrirModalAcao({
      titulo: "Editar agendamento",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar alterações",
      onConfirmar: async () => {
        const form = document.getElementById("formAgenda");
        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }
        await this.salvarFormularioAgenda(form);
        await this.atualizarVisualizacoes();
      }
    });

    await Promise.all([
      this.listarGrupos("grupo-adicionar"),
      this.listarTipos("tipo-adicionar"),
      this.listarCategoria("categoria-adicionar"),
      this.listarStatus("status-adicionar")
    ]);

    document.getElementById("id-adicionar").value = agenda.id;
    document.getElementById("titulo-adicionar").value = agenda.Titulo || "";
    document.getElementById("data-adicionar").value = this.vm.formatarDatetimeLocal(agenda.Data);
    document.getElementById("local-adicionar").value = agenda.Local || "";
    document.getElementById("descricao-adicionar").value = agenda.Descricao || "";

    if (agenda.Grupo?.id && document.getElementById("grupo-adicionar")) {
      document.getElementById("grupo-adicionar").value = String(agenda.Grupo.id);
    }
    if (agenda.Categoria?.id) {
      document.getElementById("categoria-adicionar").value = String(agenda.Categoria.id);
    }
    if (agenda.Tipo?.id) {
      document.getElementById("tipo-adicionar").value = String(agenda.Tipo.id);
    }
    if (agenda.Status?.id) {
      document.getElementById("status-adicionar").value = String(agenda.Status.id);
    }

    document.getElementById("recorrente-adicionar").checked = Boolean(agenda.Recorrente);
    document.getElementById("periodicidade-adicionar").value = agenda.Periodicidade || "Mensal";
    this.configurarToggleRecorrencia();

    await this.configurarSeletorContatos(agenda.ContatosIds || []);
  }

  async salvarFormularioAgenda(form) {
    const idInput = form.querySelector("#id-adicionar")?.value || null;
    const titulo = form.querySelector("#titulo-adicionar").value.trim();
    const data = form.querySelector("#data-adicionar").value;
    const grupoRaw = form.querySelector("#grupo-adicionar")?.value || "";
    const grupoId = grupoRaw ? Number(grupoRaw) || grupoRaw : null;
    const categoriaId = form.querySelector("#categoria-adicionar").value;
    const tipoId = form.querySelector("#tipo-adicionar").value;
    const statusId = form.querySelector("#status-adicionar").value;
    const recorrente = Boolean(form.querySelector("#recorrente-adicionar").checked);
    const periodicidade = recorrente
      ? form.querySelector("#periodicidade-adicionar").value || "Mensal"
      : null;
    const local = form.querySelector("#local-adicionar")?.value.trim() || "";
    const descricao = form.querySelector("#descricao-adicionar")?.value.trim() || "";

    const payload = {
      titulo,
      data: utils.formatarParaISO(data),
      grupoId,
      categoriaId,
      tipoId,
      statusId,
      recorrente,
      periodicidade,
      local,
      descricao,
      contatosIds: [...this.contatosSelecionadosIds]
    };

    if (idInput) {
      payload.id = parseInt(idInput, 10);
    }

    await this.vm.salvarAgenda(payload);
  }

  async listarAgenda() {
    await this.vm.obterAgenda();
    this.renderTabelaAgenda();
  }

  renderTabelaAgenda() {
    const lista = this.vm.filtrarCompromissos({
      ...this.filtros,
      anoRef: this.anoRef,
      mesRef: this.mesRef
    });
    this.listaFiltradaAtual = lista;

    const resumoEl = document.getElementById("agenda-lista-resumo");
    if (resumoEl) {
      const total = this.vm.agenda.length;
      resumoEl.textContent =
        lista.length === total
          ? `${total} ${total === 1 ? "agendamento" : "agendamentos"} cadastrados`
          : `Exibindo ${lista.length} de ${total} agendamentos`;
    }

    criarDataTable({
      tabelaId: "tabelaAgenda",
      dados: lista,
      colunas: [
        {
          title: "Compromisso",
          data: "Titulo",
          render: (titulo, type, row) => {
            if (type === "sort" || type === "filter") {
              return `${titulo} ${row.Local || ""} ${row.Descricao || ""}`;
            }
            const concluido = this.vm.ehConcluido(row);
            const atrasado = this.vm.ehAtrasado(row);
            const subPartes = [];
            if (row.Local) subPartes.push(escaparHTML(row.Local));
            if (row.Recorrente && row.Periodicidade) subPartes.push(`Recorrente · ${escaparHTML(row.Periodicidade)}`);
            if (atrasado) subPartes.push(`<span class="text-danger">Em atraso</span>`);
            return `
              <div class="agenda-tabela-titulo ${concluido ? "text-decoration-line-through text-body-secondary" : ""}">
                <div class="fw-semibold">${escaparHTML(titulo)}</div>
                ${subPartes.length ? `<div class="small text-body-secondary">${subPartes.join(" · ")}</div>` : ""}
              </div>
            `;
          }
        },
        {
          title: "Grupo / Categoria / Tipo",
          data: "Categoria",
          render: (categoria, type, row) => {
            const grp = row.Grupo?.nome || "";
            const cat = categoria?.descricao || "—";
            const tipo = row.Tipo?.descricao || "—";
            if (type === "sort" || type === "filter") return `${grp} ${cat} ${tipo}`;
            return `
              <div class="d-flex flex-wrap align-items-center gap-2 small">
                ${row.Grupo ? renderEtiquetaComIconeHTML(row.Grupo, { tamanho: "xs", classeTexto: "fw-medium" }) : ""}
                ${renderEtiquetaComIconeHTML(categoria, { fallback: "—", tamanho: "xs" })}
                ${renderEtiquetaComIconeHTML(row.Tipo, { fallback: "—", tamanho: "xs", classeTexto: "text-body-secondary" })}
              </div>
            `;
          }
        },
        {
          title: "Status",
          data: "Status",
          render: (status, type, row) => {
            const desc = status?.descricao || "—";
            if (type === "sort" || type === "filter") return desc;
            return renderEtiquetaComIconeHTML(status, { fallback: "—", tamanho: "xs", classeTexto: `fw-medium ${this.classeStatusTexto(row)}` });
          }
        },
        {
          title: "Contatos",
          data: "Contatos",
          orderable: false,
          render: (contatos) => {
            if (!Array.isArray(contatos) || contatos.length === 0) {
              return `<span class="text-body-secondary small">—</span>`;
            }
            const visiveis = contatos.slice(0, 3);
            const restante = contatos.length - visiveis.length;
            const nomes = escaparHTML(contatos.map((c) => obterNomeCompleto(c)).join(", "));
            return `
              <div class="d-flex align-items-center gap-2" title="${nomes}">
                <span class="agenda-contatos-grupo">
                  ${visiveis.map((c) => gerarAvatarHTML(c, { tamanho: 24 })).join("")}
                </span>
                ${
                  contatos.length === 1
                    ? `<span class="small">${escaparHTML(obterNomeCompleto(contatos[0]))}</span>`
                    : restante > 0
                    ? `<span class="small text-body-secondary tabular-nums">+${restante}</span>`
                    : `<span class="small text-body-secondary tabular-nums">${contatos.length}</span>`
                }
              </div>
            `;
          }
        },
        {
          title: "Data e hora",
          data: "Data",
          render: (data, type) => {
            if (type === "sort" || type === "type") {
              return this.vm.obterDateLocal(data)?.getTime() ?? 0;
            }
            const texto = this.vm.formatarDataHoraBR(data);
            return `<span class="small tabular-nums text-nowrap">${escaparHTML(texto)}</span>`;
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
            const idEsc = escaparHTML(row.id);
            return `
              <div class="d-inline-flex align-items-center gap-1">
                <button
                  type="button"
                  class="btn btn-sm btn-link p-1 ${concluido ? "text-success" : "text-body-secondary"} btn-concluir-agenda"
                  data-id="${idEsc}"
                  title="${concluido ? "Reabrir agendamento" : "Marcar como concluído"}"
                  aria-label="${concluido ? "Reabrir agendamento" : "Marcar como concluído"}"
                >
                  <i class="bi ${concluido ? "bi-arrow-counterclockwise" : "bi-check2-circle"}"></i>
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-body-secondary p-1 btn-duplicar-agenda"
                  data-id="${idEsc}"
                  title="Duplicar agendamento"
                  aria-label="Duplicar agendamento"
                >
                  <i class="bi bi-copy"></i>
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-body-secondary p-1 btn-editar"
                  data-id="${idEsc}"
                  title="Editar agendamento"
                  aria-label="Editar agendamento"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir btn-excluir"
                  data-id="${idEsc}"
                  title="Excluir agendamento"
                  aria-label="Excluir agendamento"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            `;
          }
        }
      ],
      opcoes: {
        searching: false,
        order: [[4, "asc"]],
        pageLength: 8,
        drawCallback: () => {
          const tabela = document.getElementById("tabelaAgenda");
          if (tabela) aplicarFallbackImagensAvatar(tabela);
        }
      }
    });
  }

  renderProximosCompromissos(elementoDestinoId, qtd = 10) {
    const elementoDestino = document.getElementById(elementoDestinoId);
    if (!elementoDestino) return;

    const lista =
      this.modoRadar === "atrasados"
        ? this.vm.filtrarAtrasados()
        : this.vm.filtrarProximosCompromissos(qtd);

    if (lista.length === 0) {
      elementoDestino.innerHTML = `
        <div class="text-body-secondary small text-center py-4 px-2">
          ${
            this.modoRadar === "atrasados"
              ? "Nenhum compromisso em atraso."
              : "Nenhum próximo compromisso em aberto."
          }
        </div>
      `;
      return;
    }

    elementoDestino.innerHTML = lista
      .map((compromisso) => {
        const contatos = Array.isArray(compromisso.Contatos) ? compromisso.Contatos : [];
        const relativo = this.vm.descreverTempoRelativo(compromisso.Data);
        const atrasado = this.vm.ehAtrasado(compromisso);
        const metaPartes = [];
        if (compromisso.Grupo?.nome) {
          metaPartes.push(renderEtiquetaComIconeHTML(compromisso.Grupo, { tamanho: "xs" }));
        }
        metaPartes.push(renderEtiquetaComIconeHTML(compromisso.Categoria, { fallback: "Sem categoria", tamanho: "xs" }));
        metaPartes.push(renderEtiquetaComIconeHTML(compromisso.Tipo, { fallback: "Sem tipo", tamanho: "xs" }));
        if (compromisso.Local) metaPartes.push(`<span>${escaparHTML(compromisso.Local)}</span>`);

        const contatosHTML = contatos.length > 0
          ? `<div class="d-flex align-items-center gap-2 mt-2">
               <span class="agenda-contatos-grupo">
                 ${contatos.slice(0, 3).map((c) => gerarAvatarHTML(c, { tamanho: 20 })).join("")}
               </span>
               <span class="small text-body-secondary text-truncate">
                 ${escaparHTML(contatos.map((c) => obterNomeCompleto(c)).join(", "))}
               </span>
             </div>`
          : "";

        return `
          <div class="list-group-item bg-transparent px-0 py-3 border-bottom agenda-radar-item">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div class="min-width-0 flex-grow-1" role="button" tabindex="0" data-agenda-editar="${escaparHTML(compromisso.id)}">
                <div class="d-flex justify-content-between align-items-baseline gap-2">
                  <div class="fw-semibold text-truncate">${escaparHTML(compromisso.Titulo)}</div>
                  <span class="small tabular-nums text-nowrap ${atrasado ? "text-danger" : "text-body-secondary"}">${escaparHTML(relativo)}</span>
                </div>
                <div class="small text-body-secondary d-flex flex-wrap align-items-center gap-2 mt-1">${metaPartes.join("")}</div>
                ${contatosHTML}
              </div>
              <button
                type="button"
                class="btn btn-sm btn-link text-body-secondary p-1 flex-shrink-0"
                data-agenda-concluir="${escaparHTML(compromisso.id)}"
                title="Marcar como concluído"
                aria-label="Marcar ${escaparHTML(compromisso.Titulo)} como concluído"
              >
                <i class="bi bi-check2-circle"></i>
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    aplicarFallbackImagensAvatar(elementoDestino);

    elementoDestino.onclick = async (e) => {
      const btnConcluir = e.target.closest("[data-agenda-concluir]");
      if (btnConcluir) {
        e.preventDefault();
        e.stopPropagation();
        await this.alternarConclusao(btnConcluir.dataset.agendaConcluir);
        return;
      }

      const item = e.target.closest("[data-agenda-editar]");
      if (!item) return;
      e.preventDefault();
      if (this.formHTML) {
        await this.abrirModalEditarAgenda(item.dataset.agendaEditar);
      }
    };
  }

  exportarCSV() {
    const linhas = this.listaFiltradaAtual.length > 0 ? this.listaFiltradaAtual : this.vm.agenda;
    const escaparCampo = (valor) => `"${String(valor ?? "").replace(/"/g, '""')}"`;

    const cabecalho = [
      "ID",
      "Título",
      "Data e hora",
      "Grupo",
      "Categoria",
      "Tipo",
      "Status",
      "Recorrente",
      "Periodicidade",
      "Local",
      "Observações",
      "Contatos"
    ];

    const corpo = linhas.map((item) => [
      item.id,
      item.Titulo,
      this.vm.formatarDataHoraBR(item.Data),
      item.Grupo?.nome || "",
      item.Categoria?.descricao || "",
      item.Tipo?.descricao || "",
      item.Status?.descricao || "",
      item.Recorrente ? "Sim" : "Não",
      item.Periodicidade || "",
      item.Local || "",
      item.Descricao || "",
      Array.isArray(item.Contatos) ? item.Contatos.map((c) => obterNomeCompleto(c)).join("; ") : ""
    ]);

    const csv = "\uFEFF" + [cabecalho, ...corpo]
      .map((row) => row.map(escaparCampo).join(";"))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `agenda-${this.anoRef}-${String(this.mesRef + 1).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // ===== Calendário (usado na Home e na aba Calendário da Agenda) =====
  async preencherCalendario(mes, ano, elementoId) {
    this.calendarioAtivo = { mes, ano, elementoId };
    const calendarioContainer = document.getElementById(elementoId);
    if (!calendarioContainer) return;

    const [agendaConvertida, contatosLista] = await Promise.all([
      this.vm.obterAgenda(),
      this.contatosVM.obterContatos()
    ]);

    const termo = this.vm.normalizarTexto(this.termoBuscaCalendario);
    const agendaFiltradaGeral = termo
      ? agendaConvertida.filter((item) => {
          const alvo = this.vm.normalizarTexto(
            `${item.Titulo} ${item.Categoria?.descricao || ""} ${item.Tipo?.descricao || ""} ${item.Status?.descricao || ""} ${item.Local || ""}`
          );
          return alvo.includes(termo);
        })
      : agendaConvertida;

    const divAntigo = calendarioContainer.querySelector(".calendario-dias");
    if (divAntigo) divAntigo.remove();

    const primeiroDia = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();
    const hoje = new Date();
    const p = (n) => String(n).padStart(2, "0");

    const divDiasContainer = document.createElement("div");
    divDiasContainer.classList.add("calendario-dias");

    for (let i = 0; i < primeiroDia; i++) {
      const divVazio = document.createElement("div");
      divVazio.classList.add("calendario-dia-vazio");
      divDiasContainer.appendChild(divVazio);
    }

    for (let i = 1; i <= totalDias; i++) {
      const agendaDia = agendaFiltradaGeral
        .filter((compromisso) => {
          const dataLocal = this.vm.obterDateLocal(compromisso.Data);
          if (!dataLocal) return false;
          return (
            dataLocal.getDate() === i &&
            dataLocal.getMonth() === mes &&
            dataLocal.getFullYear() === ano
          );
        })
        .sort((a, b) => {
          const da = this.vm.obterDateLocal(a.Data)?.getTime() ?? 0;
          const db = this.vm.obterDateLocal(b.Data)?.getTime() ?? 0;
          return da - db;
        });

      const aniversariantes = termo
        ? []
        : contatosLista.filter((contato) => ehAniversarioNoDia(contato.dataNascimento, i, mes, ano));

      const ehHojeDia =
        i === hoje.getDate() && mes === hoje.getMonth() && ano === hoje.getFullYear();

      const divDia = document.createElement("div");
      divDia.classList.add("calendario-celula");
      if (ehHojeDia) divDia.classList.add("agenda-cal-hoje");

      const divNumero = document.createElement("div");
      divNumero.className = "calendario-numero-dia tabular-nums";
      divNumero.textContent = String(i);
      divDia.appendChild(divNumero);

      // Clicar na célula vazia abre o modal de criação com o dia preenchido
      divDia.title = `Clique para agendar em ${p(i)}/${p(mes + 1)}/${ano}`;
      divDia.addEventListener("click", async () => {
        if (this.formHTML) {
          await this.abrirModalCriarAgenda(`${ano}-${p(mes + 1)}-${p(i)}T09:00`);
        }
      });

      if (agendaDia.length > 0 || aniversariantes.length > 0) {
        const divCompromisso = document.createElement("div");
        divCompromisso.classList.add("compromissos-dia");

        aniversariantes.forEach((contato) => {
          const idade = calcularIdadeNoAno(contato.dataNascimento, ano);
          const nomeCompleto = obterNomeCompleto(contato);

          const btnAniv = document.createElement("button");
          btnAniv.type = "button";
          btnAniv.className = "aniversario-dia-item";
          btnAniv.title = idade !== null
            ? `Aniversário de ${nomeCompleto} (${idade} ${idade === 1 ? "ano" : "anos"})`
            : `Aniversário de ${nomeCompleto}`;

          btnAniv.appendChild(criarAvatarElemento(contato, { tamanho: 20, classeExtra: "flex-shrink-0" }));

          const divTexto = document.createElement("span");
          divTexto.className = "aniversario-dia-texto";

          const spanNome = document.createElement("span");
          spanNome.className = "aniversario-dia-nome";
          spanNome.innerHTML = `<i class="bi bi-cake2-fill me-1"></i>${escaparHTML(nomeCompleto)}`;

          const spanSub = document.createElement("span");
          spanSub.className = "aniversario-dia-sub tabular-nums";
          spanSub.textContent = idade !== null
            ? `Aniversário · ${idade} ${idade === 1 ? "ano" : "anos"}`
            : "Aniversário";

          divTexto.appendChild(spanNome);
          divTexto.appendChild(spanSub);
          btnAniv.appendChild(divTexto);

          btnAniv.addEventListener("click", (e) => {
            e.stopPropagation();
            sessionStorage.setItem("contato_selecionado_id", String(contato.id));
            const linkContatos = document.querySelector('a[href="/pages/contatos.html"][data-link]');
            if (linkContatos) {
              linkContatos.click();
            } else {
              window.location.href = "/pages/contatos.html";
            }
          });

          divCompromisso.appendChild(btnAniv);
        });

        agendaDia.forEach((compromisso) => {
          const blocoComp = document.createElement("div");
          blocoComp.className = `agenda-cal-evento ${this.classeStatusCalendario(compromisso)}`;
          blocoComp.title = `${compromisso.Titulo} · ${compromisso.Categoria?.descricao || ""} · ${compromisso.Status?.descricao || ""}`;

          const linhaTopo = document.createElement("div");
          linhaTopo.className = "d-flex justify-content-between align-items-center gap-1";

          const hora = this.vm.formatarHoraBR(compromisso.Data);
          const spanHora = document.createElement("span");
          spanHora.className = "agenda-cal-hora tabular-nums";
          spanHora.textContent = hora;

          linhaTopo.appendChild(spanHora);
          if (compromisso.Recorrente) {
            const iconeRec = document.createElement("i");
            iconeRec.className = "bi bi-arrow-repeat small opacity-75";
            iconeRec.title = `Recorrente (${compromisso.Periodicidade || "Mensal"})`;
            linhaTopo.appendChild(iconeRec);
          }

          const divTitulo = document.createElement("div");
          divTitulo.className = `agenda-cal-titulo ${this.vm.ehConcluido(compromisso) ? "text-decoration-line-through opacity-75" : ""}`;
          divTitulo.textContent = compromisso.Titulo;

          const divMeta = document.createElement("div");
          divMeta.className = "agenda-cal-meta";
          divMeta.textContent = `${compromisso.Categoria?.descricao || "—"} · ${compromisso.Status?.descricao || "—"}`;

          blocoComp.appendChild(linhaTopo);
          blocoComp.appendChild(divTitulo);
          blocoComp.appendChild(divMeta);

          const contatos = Array.isArray(compromisso.Contatos) ? compromisso.Contatos : [];
          if (contatos.length > 0) {
            const divContatos = document.createElement("div");
            divContatos.className = "d-flex align-items-center gap-1 mt-1";
            const grupoAvatares = document.createElement("span");
            grupoAvatares.className = "agenda-contatos-grupo";
            contatos.slice(0, 3).forEach((c) => {
              grupoAvatares.appendChild(criarAvatarElemento(c, { tamanho: 16 }));
            });
            const spanNomes = document.createElement("span");
            spanNomes.className = "text-body-secondary text-truncate";
            spanNomes.textContent = contatos.length === 1
              ? obterNomeCompleto(contatos[0])
              : `${contatos.length} contatos`;
            divContatos.appendChild(grupoAvatares);
            divContatos.appendChild(spanNomes);
            blocoComp.appendChild(divContatos);
          }

          blocoComp.addEventListener("click", async (e) => {
            e.stopPropagation();
            if (this.formHTML) {
              await this.abrirModalEditarAgenda(compromisso.id);
            }
          });

          divCompromisso.appendChild(blocoComp);
        });

        divDia.appendChild(divCompromisso);
      }

      divDiasContainer.appendChild(divDia);
    }

    calendarioContainer.appendChild(divDiasContainer);
    aplicarFallbackImagensAvatar(divDiasContainer);
  }

  renderCalendario(elementoId, { mostrarAtalhoPagina = true } = {}) {
    const calendarioContainer = document.getElementById(elementoId);
    if (!calendarioContainer) return;

    calendarioContainer.innerHTML = "";
    this.termoBuscaCalendario = "";

    const hoje = new Date();
    let mes = this.calendarioAtivo?.mes ?? hoje.getMonth();
    let ano = this.calendarioAtivo?.ano ?? hoje.getFullYear();

    const formatarTituloMes = (a, m) => {
      const txt = new Date(a, m, 1).toLocaleString("pt-BR", { month: "long", year: "numeric" });
      return txt.charAt(0).toUpperCase() + txt.slice(1);
    };

    const divCabecalhoContainer = document.createElement("div");
    divCabecalhoContainer.className = "d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3";

    const divNavegacao = document.createElement("div");
    divNavegacao.className = "d-flex align-items-center gap-2";

    const btnAnterior = document.createElement("button");
    btnAnterior.type = "button";
    btnAnterior.className = "btn btn-outline-secondary btn-sm";
    btnAnterior.title = "Mês anterior";
    btnAnterior.innerHTML = `<i class="bi bi-chevron-left"></i>`;

    const h4MesAno = document.createElement("h4");
    h4MesAno.className = "h5 mb-0 fw-semibold text-center agenda-cal-mes-titulo";
    h4MesAno.textContent = formatarTituloMes(ano, mes);

    const btnProximo = document.createElement("button");
    btnProximo.type = "button";
    btnProximo.className = "btn btn-outline-secondary btn-sm";
    btnProximo.title = "Próximo mês";
    btnProximo.innerHTML = `<i class="bi bi-chevron-right"></i>`;

    const btnHoje = document.createElement("button");
    btnHoje.type = "button";
    btnHoje.className = "btn btn-outline-secondary btn-sm text-nowrap";
    btnHoje.textContent = "Hoje";

    const atualizarMes = () => {
      h4MesAno.textContent = formatarTituloMes(ano, mes);
      this.preencherCalendario(mes, ano, elementoId);
    };

    btnAnterior.onclick = () => {
      mes--;
      if (mes < 0) { mes = 11; ano--; }
      atualizarMes();
    };
    btnProximo.onclick = () => {
      mes++;
      if (mes > 11) { mes = 0; ano++; }
      atualizarMes();
    };
    btnHoje.onclick = () => {
      const agora = new Date();
      mes = agora.getMonth();
      ano = agora.getFullYear();
      atualizarMes();
    };

    divNavegacao.append(btnAnterior, h4MesAno, btnProximo, btnHoje);

    const divAcoes = document.createElement("div");
    divAcoes.className = "d-flex align-items-center gap-2";

    const inputBusca = document.createElement("input");
    inputBusca.type = "search";
    inputBusca.className = "form-control form-control-sm d-none agenda-cal-busca";
    inputBusca.placeholder = "Filtrar no calendário...";
    inputBusca.addEventListener("input", () => {
      this.termoBuscaCalendario = inputBusca.value;
      this.preencherCalendario(mes, ano, elementoId);
    });

    const btnPesquisar = document.createElement("button");
    btnPesquisar.type = "button";
    btnPesquisar.className = "btn btn-outline-secondary btn-sm";
    btnPesquisar.title = "Pesquisar no calendário";
    btnPesquisar.innerHTML = `<i class="bi bi-search"></i>`;
    btnPesquisar.onclick = () => {
      const oculto = inputBusca.classList.contains("d-none");
      inputBusca.classList.toggle("d-none", !oculto);
      if (oculto) {
        inputBusca.focus();
      } else {
        inputBusca.value = "";
        this.termoBuscaCalendario = "";
        this.preencherCalendario(mes, ano, elementoId);
      }
    };

    const btnAdicionar = document.createElement("button");
    btnAdicionar.type = "button";
    btnAdicionar.className = "btn btn-primary btn-sm text-nowrap";
    btnAdicionar.title = "Adicionar evento";
    btnAdicionar.innerHTML = `<i class="bi bi-plus-lg me-1"></i>Novo`;
    btnAdicionar.onclick = async () => {
      await this.abrirModalCriarAgenda();
    };

    divAcoes.append(inputBusca, btnPesquisar, btnAdicionar);

    if (mostrarAtalhoPagina && !document.getElementById("agenda-secao-geral")) {
      const linkAgenda = document.createElement("a");
      linkAgenda.href = "/pages/agenda.html";
      linkAgenda.setAttribute("data-link", "");
      linkAgenda.className = "btn btn-outline-secondary btn-sm text-nowrap";
      linkAgenda.title = "Abrir módulo completo da Agenda";
      linkAgenda.innerHTML = `<i class="bi bi-bar-chart-line me-1"></i>Ver agenda`;
      divAcoes.appendChild(linkAgenda);
    }

    divCabecalhoContainer.append(divNavegacao, divAcoes);
    calendarioContainer.appendChild(divCabecalhoContainer);

    const divSemanaContainer = document.createElement("div");
    divSemanaContainer.className = "calendario-semana";
    ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].forEach((dia) => {
      const divDia = document.createElement("div");
      divDia.textContent = dia;
      divSemanaContainer.appendChild(divDia);
    });
    calendarioContainer.appendChild(divSemanaContainer);

    this.preencherCalendario(mes, ano, elementoId);
  }

  async listarGrupos(elementoId) {
    const grupos = await this.grupoVM.obterGrupos("Agenda");
    utils.popularSelect(grupos, elementoId, { placeholder: "Sem grupo" });
  }

  async listarTipos(elementoId) {
    const tipos = await this.tipoVM.obterTipos("Agenda");
    utils.popularSelect(tipos, elementoId);
  }

  async listarStatus(elementoId) {
    const status = await this.statusVM.obterStatus("Geral");
    utils.popularSelect(status, elementoId);
  }

  async listarCategoria(elementoId) {
    const categorias = await this.categoriaVM.obterCategoria("Agenda");
    utils.popularSelect(categorias, elementoId);
  }
}