import Chart from "chart.js/auto";
import {
  REFEICOES_META,
  DIAS_SEMANA,
  QUALIDADE_SONO_LABEL,
  INTENSIDADE_LABEL,
  FLUXO_LABEL,
  hojeISO,
  somarDiasISO,
  formatarDataBR,
  formatarDataCurtaBR,
  formatarNumero,
  escaparHTML,
  calcularHorasEntre
} from "./cuidadosModel.js";

import { UnidadesViewModel } from "../unidades/UnidadesViewModel.js";

export class CuidadosPessoaisView {
  constructor(viewModel) {
    this.vm = viewModel;
    this.unidadesVM = new UnidadesViewModel();
    this.unidades = [];
    this.abaAtiva = "geral";
    this.graficos = {};
    this.modalInstance = null;
    this.modalConfirmHandler = null;
    this.feedbackTimer = null;
  }

  async inicializar() {
    this.root = document.getElementById("cuidados-root");
    if (!this.root) return;

    this.inputData = document.getElementById("cp-data-ref");
    this.feedbackEl = document.getElementById("cp-feedback");
    this.loadingEl = document.getElementById("cp-loading");
    this.conteudoEl = document.getElementById("cp-conteudo");

    this.inputData.value = this.vm.dataRef;
    this.vincularEventos();
    await this.recarregar();
  }

  vincularEventos() {
    this.inputData?.addEventListener("change", () => {
      if (this.inputData.value) this.recarregar(this.inputData.value);
    });

    document.getElementById("cp-btn-dia-anterior")?.addEventListener("click", () => {
      const nova = somarDiasISO(this.vm.dataRef, -1);
      this.inputData.value = nova;
      this.recarregar(nova);
    });

    document.getElementById("cp-btn-dia-proximo")?.addEventListener("click", () => {
      const nova = somarDiasISO(this.vm.dataRef, 1);
      this.inputData.value = nova;
      this.recarregar(nova);
    });

    document.getElementById("cp-btn-hoje")?.addEventListener("click", () => {
      const hoje = hojeISO();
      this.inputData.value = hoje;
      this.recarregar(hoje);
    });

    this.root.addEventListener("click", (event) => {
      const tabBtn = event.target.closest("[data-cp-tab]");
      if (tabBtn) {
        this.trocarAba(tabBtn.dataset.cpTab);
        return;
      }

      const gotoBtn = event.target.closest("[data-cp-goto]");
      if (gotoBtn) {
        this.trocarAba(gotoBtn.dataset.cpGoto);
        return;
      }

      const actionBtn = event.target.closest("[data-cp-action]");
      if (actionBtn) {
        this.executarAcao(actionBtn.dataset.cpAction, actionBtn.dataset);
      }
    });

    this.root.addEventListener("change", async (event) => {
      const checkHabito = event.target.closest("[data-cp-habito-check]");
      if (checkHabito) {
        try {
          await this.vm.alternarCheckinHabito(checkHabito.dataset.cpHabitoCheck, checkHabito.checked);
          this.renderizarTudo();
          this.mostrarFeedback(checkHabito.checked ? "Hábito marcado como concluído." : "Check-in desmarcado.");
        } catch (err) {
          this.mostrarFeedback(err.message, "danger");
        }
      }
    });
  }

  trocarAba(aba) {
    this.abaAtiva = aba;
    this.root.querySelectorAll("[data-cp-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cpTab === aba);
    });
    this.root.querySelectorAll("[data-cp-panel]").forEach((panel) => {
      panel.classList.toggle("d-none", panel.dataset.cpPanel !== aba);
    });
    if (aba === "calorias" || aba === "saude") {
      requestAnimationFrame(() => this.renderizarGraficos());
    }
  }

  mostrarFeedback(mensagem, tipo = "success") {
    if (!this.feedbackEl) return;
    clearTimeout(this.feedbackTimer);
    this.feedbackEl.className = `alert alert-${tipo} alert-dismissible fade show py-2 small mb-3`;
    this.feedbackEl.textContent = mensagem;
    this.feedbackTimer = setTimeout(() => {
      this.feedbackEl.className = "d-none mb-3";
    }, 3500);
  }

  async carregarUnidades() {
    try {
      this.unidades = await this.unidadesVM.obterUnidades();
    } catch {
      this.unidades = [];
    }
    return this.unidades;
  }

  obterUnidadeRefeicao(item) {
    if (item?.Unidade && (item.Unidade.sigla || item.Unidade.descricao || item.Unidade.Sigla || item.Unidade.Descricao)) {
      return {
        id: item.Unidade.id ?? item.unidadeId ?? null,
        sigla: item.Unidade.sigla ?? item.Unidade.Sigla ?? "",
        descricao: item.Unidade.descricao ?? item.Unidade.Descricao ?? ""
      };
    }
    if (item?.unidadeId !== null && item?.unidadeId !== undefined) {
      const encontrada = this.unidades.find((u) => String(u.id) === String(item.unidadeId));
      if (encontrada) {
        return {
          id: encontrada.id,
          sigla: encontrada.Sigla,
          descricao: encontrada.Descricao
        };
      }
    }
    return null;
  }

  formatarQuantidadeRefeicao(item) {
    const qtd = item?.quantidade;
    if (qtd === null || qtd === undefined || qtd === "") return "";
    const numero = Number(qtd);
    const qtdTexto = Number.isFinite(numero)
      ? formatarNumero(numero, Number.isInteger(numero) ? 0 : 2)
      : String(qtd);
    const unidade = this.obterUnidadeRefeicao(item);
    const rotuloUnidade = unidade ? (unidade.sigla || unidade.descricao) : "";
    return rotuloUnidade ? `${qtdTexto} ${rotuloUnidade}` : qtdTexto;
  }

  calcularGastoPorOrigem(r) {
    const listaHoje = Array.isArray(r?.exerciciosHoje) ? r.exerciciosHoje : [];
    let smartwatch = 0;
    let exercicios = 0;
    let minutosExercicios = 0;

    listaHoje.forEach((item) => {
      const kcal = Number(item?.caloriasGastas) || 0;
      if (this.vm.ehRegistroSmartwatch(item)) {
        smartwatch += kcal;
      } else {
        exercicios += kcal;
        minutosExercicios += Number(item?.duracaoMinutos) || 0;
      }
    });

    return { smartwatch, exercicios, minutosExercicios };
  }

  mostrarErroCarregamento(mensagem) {
    if (!this.feedbackEl) return;
    clearTimeout(this.feedbackTimer);
    const ehErroGenerico = /^bad request$/i.test(String(mensagem || "").trim());
    const detalheExtra = ehErroGenerico
      ? ` Verifique o detalhe retornado pelo backend em DevTools → Rede → resumo?data=${this.vm.dataRef} → Resposta (ou no log do servidor Node.js).`
      : "";
    this.feedbackEl.className = "alert alert-danger py-3 px-3 small mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2";
    this.feedbackEl.innerHTML = `
      <div>
        <strong class="d-block mb-1"><i class="bi bi-exclamation-triangle me-1"></i>Não foi possível carregar os dados de ${escaparHTML(formatarDataBR(this.vm.dataRef))}.</strong>
        <span>${escaparHTML(mensagem)}${escaparHTML(detalheExtra)}</span>
      </div>
      <button type="button" class="btn btn-outline-danger btn-sm text-nowrap" data-cp-action="tentar-novamente">
        <i class="bi bi-arrow-clockwise me-1"></i>Tentar novamente
      </button>
    `;
  }

  async recarregar(data = this.vm.dataRef) {
    try {
      this.loadingEl.classList.remove("d-none");
      this.conteudoEl.classList.add("d-none");
      this.feedbackEl.className = "d-none mb-3";
      await Promise.all([this.vm.carregarResumo(data), this.carregarUnidades()]);
      this.renderizarTudo();
      this.loadingEl.classList.add("d-none");
      this.conteudoEl.classList.remove("d-none");
      requestAnimationFrame(() => this.renderizarGraficos());
    } catch (erro) {
      this.loadingEl.classList.add("d-none");
      this.conteudoEl.classList.add("d-none");
      this.mostrarErroCarregamento(erro?.message || "Erro ao carregar cuidados pessoais.");
    }
  }

  renderizarTudo() {
    const r = this.vm.resumo;
    if (!r) return;
    this.renderizarGeral(r);
    this.renderizarHabitos(r);
    this.renderizarCaloriasEExercicios(r);
    this.renderizarCronograma(r);
    this.renderizarSaude(r);
    this.renderizarMedicamentos(r);
  }

  // ---------------- ABA 1: VISÃO GERAL ----------------
  renderizarGeral(r) {
    const habitosTotal = r.habitos.length;
    const habitosFeitos = r.habitos.filter((h) => h.concluidoHoje).length;
    const pctHabitos = habitosTotal ? Math.round((habitosFeitos / habitosTotal) * 100) : 0;

    const { smartwatch, exercicios, minutosExercicios } = this.calcularGastoPorOrigem(r);
    document.getElementById("cp-kpis-geral").innerHTML = `
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card h-100 bg-body-tertiary border">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="small text-body-secondary">Hábitos concluídos</span>
              <i class="bi bi-check2-circle text-success"></i>
            </div>
            <div class="fs-3 fw-bold tabular-nums">${habitosFeitos}/${habitosTotal}</div>
            <div class="progress mt-2" style="height: 5px;">
              <div class="progress-bar bg-success" role="progressbar" style="width: ${pctHabitos}%;"></div>
            </div>
            <div class="small text-body-secondary mt-1 tabular-nums">${pctHabitos}% da rotina do dia</div>
          </div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card h-100 bg-body-tertiary border">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="small text-body-secondary">Calorias consumidas</span>
              <i class="bi bi-egg-fried text-warning"></i>
            </div>
            <div class="fs-3 fw-bold tabular-nums">${formatarNumero(r.totalCaloriasConsumidas)} kcal</div>
            <div class="small text-body-secondary mt-1 tabular-nums">
              Café ${formatarNumero(r.caloriasPorRefeicao.cafe_manha)} · Almoço ${formatarNumero(r.caloriasPorRefeicao.almoco)} · Jantar ${formatarNumero(r.caloriasPorRefeicao.jantar)}
            </div>
          </div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card h-100 bg-body-tertiary border">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="small text-body-secondary">Calorias gastas hoje</span>
              <i class="bi bi-fire text-danger"></i>
            </div>
            <div class="fs-3 fw-bold tabular-nums">-${formatarNumero(r.totalCaloriasGastas)} kcal</div>
            <div class="small text-body-secondary mt-1 tabular-nums">
              ${smartwatch > 0 ? `Smartwatch ${formatarNumero(smartwatch)} kcal · ` : ""}${minutosExercicios} min treino · Saldo ${formatarNumero(r.saldoCalorico)} kcal
            </div>
          </div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card h-100 bg-body-tertiary border">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="small text-body-secondary">Sono e peso</span>
              <i class="bi bi-moon-stars text-primary"></i>
            </div>
            <div class="fs-3 fw-bold tabular-nums">${r.mediaSono !== null ? `${formatarNumero(r.mediaSono, 1)} h` : "—"}</div>
            <div class="small text-body-secondary mt-1 tabular-nums">
              Média recente · Último peso: ${r.ultimoPeso ? `${formatarNumero(r.ultimoPeso.pesoKg, 1)} kg` : "—"}
            </div>
          </div>
        </div>
      </div>
    `;

    // Hábitos resumo
    const habitosEl = document.getElementById("cp-geral-habitos");
    if (!r.habitos.length) {
      habitosEl.innerHTML = `<div class="list-group-item bg-transparent text-body-secondary small py-4 text-center">Nenhum hábito cadastrado ainda.</div>`;
    } else {
      habitosEl.innerHTML = r.habitos.map((h) => `
        <label class="list-group-item bg-transparent d-flex align-items-center justify-content-between gap-3 py-2">
          <div class="d-flex align-items-center gap-3 min-width-0">
            <input class="form-check-input mt-0 flex-shrink-0" type="checkbox" data-cp-habito-check="${h.id}" ${h.concluidoHoje ? "checked" : ""}>
            <div class="min-width-0">
              <div class="fw-semibold text-truncate ${h.concluidoHoje ? "text-decoration-line-through text-body-secondary" : ""}">${escaparHTML(h.nome)}</div>
              <div class="small text-body-secondary tabular-nums">${escaparHTML(h.categoria)} · ${h.concluidosSemana}/${h.metaSemanal} na semana · ${h.sequenciaAtual}d seguidos</div>
            </div>
          </div>
        </label>
      `).join("");
    }

    // Calorias resumo
    const metaCalorica = 2000;
    const pctCal = Math.min(100, Math.round((r.totalCaloriasConsumidas / metaCalorica) * 100));
    document.getElementById("cp-geral-calorias").innerHTML = `
      <div class="row g-2 text-center">
        ${REFEICOES_META.map((m) => `
          <div class="col-4">
            <div class="border rounded-3 p-2 h-100">
              <div class="small text-body-secondary">${m.label}</div>
              <div class="fs-5 fw-bold tabular-nums mt-1">${formatarNumero(r.caloriasPorRefeicao[m.key])}</div>
              <div class="small text-body-secondary">kcal</div>
            </div>
          </div>
        `).join("")}
      </div>
      <div>
        <div class="d-flex justify-content-between small mb-1 tabular-nums">
          <span class="text-body-secondary">Consumo do dia (ref. ${formatarNumero(metaCalorica)} kcal)</span>
          <span class="fw-semibold">${formatarNumero(r.totalCaloriasConsumidas)} kcal</span>
        </div>
        <div class="progress" style="height: 8px;">
          <div class="progress-bar bg-warning" role="progressbar" style="width: ${pctCal}%;"></div>
        </div>
      </div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 small text-body-secondary border-top pt-2 tabular-nums">
        <span>
          Gasto do dia: <strong class="text-body-emphasis">${formatarNumero(r.totalCaloriasGastas)} kcal</strong>
          ${smartwatch > 0 || exercicios > 0 ? ` (Smartwatch ${formatarNumero(smartwatch)} · Exercícios ${formatarNumero(exercicios)})` : ""}
        </span>
        <div class="d-flex align-items-center gap-2">
          <span>Saldo: <strong class="text-body-emphasis">${formatarNumero(r.saldoCalorico)} kcal</strong></span>
          <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2 text-nowrap" data-cp-action="registrar-gasto-dia">
            <i class="bi bi-smartwatch me-1"></i>${smartwatch > 0 ? "Editar gasto" : "Smartwatch"}
          </button>
        </div>
      </div>
    `;

    // Medicamentos do dia
    const medsAtivos = r.medicamentos.filter((m) => m.ativo);
    const medsEl = document.getElementById("cp-geral-medicamentos");
    if (!medsAtivos.length) {
      medsEl.innerHTML = `<div class="list-group-item bg-transparent text-body-secondary small py-4 text-center">Nenhum medicamento ativo.</div>`;
    } else {
      medsEl.innerHTML = medsAtivos.map((m) => {
        const regHoje = r.registrosMedHoje.filter((reg) => reg.medicamentoId === m.id);
        const tomado = regHoje.some((reg) => reg.status === "tomado");
        return `
          <div class="list-group-item bg-transparent d-flex align-items-center justify-content-between gap-2 py-2">
            <div class="min-width-0">
              <div class="fw-semibold text-truncate">${escaparHTML(m.nome)} <span class="fw-normal text-body-secondary">${escaparHTML(m.dosagem)}</span></div>
              <div class="small text-body-secondary tabular-nums">${escaparHTML(m.frequencia)}${m.horarios ? ` · ${escaparHTML(m.horarios)}` : ""}${tomado ? " · Tomado hoje" : ""}</div>
            </div>
            <button type="button" class="btn btn-sm ${tomado ? "btn-outline-success" : "btn-primary"} text-nowrap" data-cp-action="tomar-med" data-id="${m.id}">
              <i class="bi ${tomado ? "bi-check2" : "bi-check-lg"} me-1"></i>${tomado ? "Tomado" : "Registrar"}
            </button>
          </div>
        `;
      }).join("");
    }

    // Monitoramento de saúde resumo
    const prev = r.previsaoCiclo || {};
    document.getElementById("cp-geral-saude").innerHTML = `
      <div class="list-group list-group-flush">
        <div class="list-group-item bg-transparent px-0 d-flex justify-content-between align-items-center">
          <div>
            <div class="fw-semibold">Sono</div>
            <div class="small text-body-secondary">Média dos últimos registros</div>
          </div>
          <div class="fw-bold tabular-nums">${r.mediaSono !== null ? `${formatarNumero(r.mediaSono, 1)} h` : "Sem registros"}</div>
        </div>
        <div class="list-group-item bg-transparent px-0 d-flex justify-content-between align-items-center">
          <div>
            <div class="fw-semibold">Peso atual</div>
            <div class="small text-body-secondary">${r.ultimoPeso ? formatarDataBR(r.ultimoPeso.data) : "Sem registro"}</div>
          </div>
          <div class="fw-bold tabular-nums">${r.ultimoPeso ? `${formatarNumero(r.ultimoPeso.pesoKg, 1)} kg` : "—"}</div>
        </div>
        <div class="list-group-item bg-transparent px-0 d-flex justify-content-between align-items-center">
          <div>
            <div class="fw-semibold">Próximo ciclo estimado</div>
            <div class="small text-body-secondary tabular-nums">Ciclo médio de ${prev.mediaCicloDias || 28} dias</div>
          </div>
          <div class="fw-bold tabular-nums">${prev.proximaPrevisao ? formatarDataBR(prev.proximaPrevisao) : "—"}</div>
        </div>
      </div>
    `;
  }

  // ---------------- ABA 2: HÁBITOS ----------------
  renderizarHabitos(r) {
    const container = document.getElementById("cp-habitos-container");
    if (!r.habitos.length) {
      container.innerHTML = `
        <div class="card bg-body-tertiary border text-center py-5">
          <div class="card-body">
            <p class="text-body-secondary mb-3">Você ainda não cadastrou nenhum hábito.</p>
            <button type="button" class="btn btn-primary btn-sm" data-cp-action="novo-habito">Cadastrar primeiro hábito</button>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="card bg-body-tertiary border">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr class="small text-body-secondary">
                <th class="ps-3">Hoje</th>
                <th>Hábito</th>
                <th>Últimos 7 dias</th>
                <th class="text-end">Meta semanal</th>
                <th class="text-end">Sequência</th>
                <th class="text-end pe-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              ${r.habitos.map((h) => {
                const pct = Math.min(100, Math.round((h.concluidosSemana / Math.max(1, h.metaSemanal)) * 100));
                const quadrados = (h.historicoSemana || []).map((dia) => `
                  <span class="d-inline-block rounded-1 border ${dia.concluido ? "bg-success border-success" : "bg-body"}"
                    style="width: 14px; height: 14px;"
                    title="${formatarDataBR(dia.data)}: ${dia.concluido ? "Concluído" : "Não feito"}"></span>
                `).join(" ");
                return `
                  <tr>
                    <td class="ps-3" style="width: 56px;">
                      <input class="form-check-input" type="checkbox" data-cp-habito-check="${h.id}" ${h.concluidoHoje ? "checked" : ""} aria-label="Marcar ${escaparHTML(h.nome)}">
                    </td>
                    <td>
                      <div class="fw-semibold">${escaparHTML(h.nome)}</div>
                      <div class="small text-body-secondary">${escaparHTML(h.categoria)} · ${h.frequencia === "diario" ? "Diário" : "Semanal"}</div>
                    </td>
                    <td><div class="d-flex align-items-center gap-1">${quadrados}</div></td>
                    <td class="text-end tabular-nums" style="min-width: 140px;">
                      <div class="small fw-semibold">${h.concluidosSemana}/${h.metaSemanal}</div>
                      <div class="progress mt-1" style="height: 4px;">
                        <div class="progress-bar bg-success" style="width: ${pct}%;"></div>
                      </div>
                    </td>
                    <td class="text-end tabular-nums fw-semibold">${h.sequenciaAtual} dia(s)</td>
                    <td class="text-end pe-3">
                      <button type="button" class="btn btn-outline-danger btn-sm" data-cp-action="excluir-habito" data-id="${h.id}" title="Excluir hábito">
                        <i class="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ---------------- ABA 3: REFEIÇÕES E EXERCÍCIOS ----------------
  renderizarCaloriasEExercicios(r) {
    const { smartwatch, exercicios } = this.calcularGastoPorOrigem(r);
    document.getElementById("cp-calorias-resumo").innerHTML = `
      <div class="col-12 col-md-4">
        <div class="card bg-body-tertiary border h-100">
          <div class="card-body">
            <div class="small text-body-secondary">Total ingerido (${formatarDataBR(r.data)})</div>
            <div class="fs-3 fw-bold tabular-nums text-warning mt-1">${formatarNumero(r.totalCaloriasConsumidas)} kcal</div>
          </div>
        </div>
      </div>
      <div class="col-12 col-md-4">
        <div class="card bg-body-tertiary border h-100">
          <div class="card-body d-flex flex-column justify-content-between gap-2">
            <div>
              <div class="small text-body-secondary">Gasto calórico do dia</div>
              <div class="fs-3 fw-bold tabular-nums text-danger mt-1">-${formatarNumero(r.totalCaloriasGastas)} kcal</div>
              <div class="small text-body-secondary tabular-nums mt-1">
                Smartwatch: ${formatarNumero(smartwatch)} kcal · Exercícios: ${formatarNumero(exercicios)} kcal
              </div>
            </div>
            <div>
              <button type="button" class="btn btn-outline-danger btn-sm text-nowrap" data-cp-action="registrar-gasto-dia">
                <i class="bi bi-smartwatch me-1"></i>${smartwatch > 0 ? "Editar gasto do dia" : "Registrar gasto do dia"}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="col-12 col-md-4">
        <div class="card bg-body-tertiary border h-100">
          <div class="card-body">
            <div class="small text-body-secondary">Saldo calórico do dia</div>
            <div class="fs-3 fw-bold tabular-nums text-primary mt-1">${formatarNumero(r.saldoCalorico)} kcal</div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("cp-refeicoes-grid").innerHTML = REFEICOES_META.map((meta) => {
      const itens = r.refeicoesHoje.filter((item) => item.tipoRefeicao === meta.key);
      const subtotal = itens.reduce((acc, item) => acc + (Number(item.calorias) || 0), 0);
      return `
        <div class="col-12 col-lg-4">
          <div class="card h-100 bg-body-tertiary border d-flex flex-column">
            <div class="card-header bg-transparent d-flex justify-content-between align-items-center py-3">
              <div>
                <h3 class="h6 mb-0 fw-semibold"><i class="bi ${meta.icone} me-1 text-body-secondary"></i>${meta.label}</h3>
                <div class="small text-body-secondary tabular-nums">${formatarNumero(subtotal)} kcal registradas</div>
              </div>
              <button type="button" class="btn btn-outline-primary btn-sm text-nowrap" data-cp-action="nova-refeicao" data-tipo="${meta.key}">
                <i class="bi bi-plus-lg"></i>
              </button>
            </div>
            <div class="list-group list-group-flush flex-grow-1">
              ${itens.length === 0
                ? `<div class="list-group-item bg-transparent small text-body-secondary py-4 text-center">Nenhum item registrado.</div>`
                : itens.map((item) => {
                  const qtdTxt = this.formatarQuantidadeRefeicao(item);
                  return `
                    <div class="list-group-item bg-transparent d-flex justify-content-between align-items-start gap-2">
                      <div class="min-width-0">
                        <div class="fw-semibold small">${escaparHTML(item.descricao)}</div>
                        <div class="small text-body-secondary tabular-nums">
                          ${item.horario ? `${escaparHTML(item.horario)} · ` : ""}${qtdTxt ? `${escaparHTML(qtdTxt)} · ` : ""}${formatarNumero(item.calorias)} kcal
                        </div>
                      </div>
                      <div class="d-flex align-items-center gap-2 flex-shrink-0">
                        <button type="button" class="btn btn-link btn-sm text-body-secondary p-0" data-cp-action="editar-refeicao" data-id="${item.id}" title="Editar refeição">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-refeicao" data-id="${item.id}" title="Remover">
                          <i class="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  `;
                }).join("")}
            </div>
          </div>
        </div>
      `;
    }).join("");

    const listaEx = r.todosExercicios || r.exerciciosHoje || [];
    const exEl = document.getElementById("cp-exercicios-lista");
    if (!listaEx.length) {
      exEl.innerHTML = `<div class="text-body-secondary small py-4 text-center">Nenhum exercício registrado ainda.</div>`;
    } else {
      exEl.innerHTML = `
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr class="small text-body-secondary">
              <th class="ps-3">Data</th>
              <th>Atividade</th>
              <th class="text-end">Duração</th>
              <th class="text-end">Calorias</th>
              <th class="text-end pe-3">Ação</th>
            </tr>
          </thead>
          <tbody>
            ${listaEx.slice(0, 15).map((e) => {
              const ehSmartwatch = this.vm.ehRegistroSmartwatch(e);
              return `
                <tr>
                  <td class="ps-3 small text-body-secondary tabular-nums text-nowrap">${formatarDataCurtaBR(e.data)}</td>
                  <td>
                    <div class="fw-semibold small d-flex align-items-center gap-1">
                      ${ehSmartwatch ? `<i class="bi bi-smartwatch text-danger" title="Smartwatch"></i>` : ""}
                      <span>${escaparHTML(e.atividade)}</span>
                    </div>
                    <div class="small text-body-secondary">
                      ${ehSmartwatch ? "Leitura diária (Smartwatch)" : `${escaparHTML(e.categoria)} · ${INTENSIDADE_LABEL[e.intensidade] || e.intensidade}`}
                      ${e.observacao ? ` · ${escaparHTML(e.observacao)}` : ""}
                    </div>
                  </td>
                  <td class="text-end small tabular-nums text-nowrap">${ehSmartwatch && Number(e.duracaoMinutos) <= 1 ? "Dia todo" : `${e.duracaoMinutos} min`}</td>
                  <td class="text-end small fw-semibold tabular-nums text-nowrap text-danger">-${formatarNumero(e.caloriasGastas)} kcal</td>
                  <td class="text-end pe-3 text-nowrap">
                    ${ehSmartwatch ? `
                      <button type="button" class="btn btn-link btn-sm text-body-secondary p-0 me-2" data-cp-action="registrar-gasto-dia" data-data="${escaparHTML(e.data)}" title="Editar gasto do dia">
                        <i class="bi bi-pencil"></i>
                      </button>
                    ` : ""}
                    <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-exercicio" data-id="${e.id}" title="Excluir">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      `;
    }
  }

  // ---------------- ABA 4: CRONOGRAMA SEMANAL ----------------
  renderizarCronograma(r) {
    const totalTreinos = r.cronograma.length;
    const totalMin = r.cronograma.reduce((acc, c) => acc + (Number(c.duracaoMinutos) || 0), 0);
    const totalKcal = r.cronograma.reduce((acc, c) => acc + (Number(c.caloriasEstimadas) || 0), 0);
    document.getElementById("cp-cronograma-resumo").textContent =
      `${totalTreinos} treino(s) planejado(s) · ${totalMin} min por semana · ${formatarNumero(totalKcal)} kcal estimadas`;

    document.getElementById("cp-cronograma-grid").innerHTML = DIAS_SEMANA.map((dia) => {
      const itens = r.cronograma.filter((c) => Number(c.diaSemana) === dia.id);
      return `
        <div class="col">
          <div class="card h-100 bg-body-tertiary border">
            <div class="card-header bg-transparent d-flex justify-content-between align-items-center py-2">
              <span class="fw-semibold small">${dia.nome}</span>
              <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" data-cp-action="novo-cronograma" data-dia="${dia.id}" title="Adicionar neste dia">
                <i class="bi bi-plus-lg"></i>
              </button>
            </div>
            <div class="card-body d-flex flex-column gap-2 p-2">
              ${itens.length === 0
                ? `<div class="small text-body-secondary text-center py-3">Descanso</div>`
                : itens.map((item) => `
                  <div class="border rounded-2 p-2 bg-body">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <div class="fw-semibold small">${escaparHTML(item.atividade)}</div>
                      <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-cronograma" data-id="${item.id}" title="Remover">
                        <i class="bi bi-x-lg"></i>
                      </button>
                    </div>
                    <div class="small text-body-secondary tabular-nums mt-1">
                      ${item.horario ? `${escaparHTML(item.horario)} · ` : ""}${item.duracaoMinutos} min · ${formatarNumero(item.caloriasEstimadas)} kcal
                    </div>
                    <div class="small text-body-secondary">${escaparHTML(item.categoria)} · ${INTENSIDADE_LABEL[item.intensidade] || item.intensidade}</div>
                    <button type="button" class="btn btn-outline-success btn-sm w-100 mt-2 py-0"
                      data-cp-action="realizar-cronograma"
                      data-atividade="${escaparHTML(item.atividade)}"
                      data-categoria="${escaparHTML(item.categoria)}"
                      data-duracao="${item.duracaoMinutos}"
                      data-calorias="${item.caloriasEstimadas}"
                      data-intensidade="${escaparHTML(item.intensidade)}">
                      Registrar feito hoje
                    </button>
                  </div>
                `).join("")}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  // ---------------- ABA 5: SAÚDE (SONO, PESO, CICLO) ----------------
  renderizarSaude(r) {
    // Sono
    const sonoLista = r.todosSono || r.sonoRecente || [];
    document.getElementById("cp-sono-lista").innerHTML = !sonoLista.length
      ? `<div class="small text-body-secondary text-center py-4">Nenhum registro de sono ainda.</div>`
      : `
        <table class="table table-hover align-middle mb-0 small">
          <thead>
            <tr class="text-body-secondary">
              <th>Data</th>
              <th>Horas</th>
              <th>Qualidade</th>
              <th class="text-end">Ação</th>
            </tr>
          </thead>
          <tbody>
            ${sonoLista.slice(0, 7).map((s) => `
              <tr>
                <td class="tabular-nums">${formatarDataCurtaBR(s.data)}</td>
                <td class="tabular-nums fw-semibold">${formatarNumero(s.horasDormidas, 1)} h</td>
                <td>${QUALIDADE_SONO_LABEL[s.qualidade] || s.qualidade}</td>
                <td class="text-end">
                  <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-sono" data-id="${s.id}">
                    <i class="bi bi-trash"></i>
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;

    // Peso
    const pesosDesc = [...(r.pesosRecentes || [])].reverse();
    document.getElementById("cp-peso-lista").innerHTML = !pesosDesc.length
      ? `<div class="small text-body-secondary text-center py-4">Nenhum registro de peso ainda.</div>`
      : `
        <table class="table table-hover align-middle mb-0 small">
          <thead>
            <tr class="text-body-secondary">
              <th>Data</th>
              <th class="text-end">Peso</th>
              <th class="text-end">Variação</th>
              <th class="text-end">Ação</th>
            </tr>
          </thead>
          <tbody>
            ${pesosDesc.slice(0, 7).map((p, idx) => {
              const anterior = pesosDesc[idx + 1];
              const diff = anterior ? Number((p.pesoKg - anterior.pesoKg).toFixed(1)) : null;
              const diffTxt = diff === null ? "—" : `${diff > 0 ? "+" : ""}${formatarNumero(diff, 1)} kg`;
              return `
                <tr>
                  <td class="tabular-nums">${formatarDataBR(p.data)}</td>
                  <td class="text-end tabular-nums fw-semibold">${formatarNumero(p.pesoKg, 1)} kg</td>
                  <td class="text-end tabular-nums text-body-secondary">${diffTxt}</td>
                  <td class="text-end">
                    <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-peso" data-id="${p.id}">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      `;

    // Ciclo menstrual
    const prev = r.previsaoCiclo || {};
    document.getElementById("cp-ciclo-resumo").innerHTML = `
      <div class="col-12 col-md-4">
        <div class="border rounded-3 p-3 bg-body">
          <div class="small text-body-secondary">Último início</div>
          <div class="fs-5 fw-bold tabular-nums mt-1">${prev.ultimoInicio ? formatarDataBR(prev.ultimoInicio) : "—"}</div>
        </div>
      </div>
      <div class="col-12 col-md-4">
        <div class="border rounded-3 p-3 bg-body">
          <div class="small text-body-secondary">Média do ciclo</div>
          <div class="fs-5 fw-bold tabular-nums mt-1">${prev.mediaCicloDias || 28} dias</div>
        </div>
      </div>
      <div class="col-12 col-md-4">
        <div class="border rounded-3 p-3 bg-body">
          <div class="small text-body-secondary">Próxima previsão</div>
          <div class="fs-5 fw-bold tabular-nums text-primary mt-1">${prev.proximaPrevisao ? formatarDataBR(prev.proximaPrevisao) : "—"}</div>
        </div>
      </div>
    `;

    document.getElementById("cp-ciclo-lista").innerHTML = !r.ciclos.length
      ? `<div class="small text-body-secondary text-center py-4">Nenhum ciclo registrado.</div>`
      : `
        <table class="table table-hover align-middle mb-0 small">
          <thead>
            <tr class="text-body-secondary">
              <th>Início</th>
              <th>Término</th>
              <th>Fluxo</th>
              <th>Sintomas / Observações</th>
              <th class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            ${r.ciclos.map((c) => `
              <tr>
                <td class="tabular-nums fw-semibold">${formatarDataBR(c.dataInicio)}</td>
                <td class="tabular-nums">${c.dataFim ? formatarDataBR(c.dataFim) : "Em aberto"}</td>
                <td>${FLUXO_LABEL[c.fluxo] || c.fluxo}</td>
                <td>${escaparHTML([c.sintomas, c.observacao].filter(Boolean).join(" · ") || "—")}</td>
                <td class="text-end text-nowrap">
                  ${!c.dataFim ? `<button type="button" class="btn btn-outline-secondary btn-sm me-1 py-0" data-cp-action="encerrar-ciclo" data-id="${c.id}">Encerrar hoje</button>` : ""}
                  <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-ciclo" data-id="${c.id}">
                    <i class="bi bi-trash"></i>
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
  }

  // ---------------- ABA 6: MEDICAMENTOS ----------------
  renderizarMedicamentos(r) {
    const cardsEl = document.getElementById("cp-medicamentos-cards");
    if (!r.medicamentos.length) {
      cardsEl.innerHTML = `
        <div class="col-12">
          <div class="card bg-body-tertiary border text-center py-5">
            <div class="card-body">
              <p class="text-body-secondary mb-3">Nenhum medicamento cadastrado ainda.</p>
              <button type="button" class="btn btn-primary btn-sm" data-cp-action="novo-medicamento">Adicionar medicamento</button>
            </div>
          </div>
        </div>
      `;
    } else {
      cardsEl.innerHTML = r.medicamentos.map((m) => `
        <div class="col-12 col-md-6">
          <div class="card h-100 bg-body-tertiary border ${m.ativo ? "" : "opacity-75"}">
            <div class="card-body d-flex flex-column justify-content-between gap-3">
              <div>
                <div class="d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <h3 class="h6 mb-0 fw-semibold">${escaparHTML(m.nome)}</h3>
                    <div class="small text-body-secondary">${escaparHTML(m.dosagem)} · ${escaparHTML(m.forma)}</div>
                  </div>
                  <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-med" data-id="${m.id}" title="Excluir medicamento">
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
                <div class="small text-body-secondary mt-2 tabular-nums">
                  ${escaparHTML(m.frequencia)}${m.horarios ? ` · ${escaparHTML(m.horarios)}` : ""}
                  ${m.estoque !== null && m.estoque !== undefined ? ` · Estoque: ${m.estoque}` : ""}
                </div>
                ${m.observacao ? `<div class="small text-body-secondary mt-1">${escaparHTML(m.observacao)}</div>` : ""}
              </div>
              <div class="d-flex gap-2">
                <button type="button" class="btn btn-primary btn-sm flex-grow-1" data-cp-action="tomar-med" data-id="${m.id}">
                  <i class="bi bi-check2 me-1"></i>Tomar agora
                </button>
                <button type="button" class="btn btn-outline-secondary btn-sm" data-cp-action="pular-med" data-id="${m.id}">
                  Pular
                </button>
              </div>
            </div>
          </div>
        </div>
      `).join("");
    }

    const hist = r.todosRegistrosMed || r.registrosMedHoje || [];
    const medMapa = new Map(r.medicamentos.map((m) => [m.id, m]));
    document.getElementById("cp-medicamentos-historico").innerHTML = !hist.length
      ? `<div class="small text-body-secondary text-center py-4">Nenhuma dose registrada ainda.</div>`
      : `
        <table class="table table-hover align-middle mb-0 small">
          <thead>
            <tr class="text-body-secondary">
              <th class="ps-3">Data</th>
              <th>Medicamento</th>
              <th>Status</th>
              <th class="text-end pe-3">Ação</th>
            </tr>
          </thead>
          <tbody>
            ${hist.slice(0, 15).map((reg) => {
              const med = medMapa.get(reg.medicamentoId);
              return `
                <tr>
                  <td class="ps-3 tabular-nums text-nowrap">${formatarDataCurtaBR(reg.data)}${reg.horario ? ` ${escaparHTML(reg.horario)}` : ""}</td>
                  <td class="fw-semibold">${escaparHTML(med?.nome || "Medicamento")}</td>
                  <td class="${reg.status === "tomado" ? "text-success" : "text-body-secondary"}">${reg.status === "tomado" ? "Tomado" : "Pulado"}</td>
                  <td class="text-end pe-3">
                    <button type="button" class="btn btn-link btn-sm text-danger p-0" data-cp-action="excluir-dose" data-id="${reg.id}">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      `;
  }

  // ---------------- GRÁFICOS (CHART.JS) ----------------
  destruirGrafico(chave) {
    if (this.graficos[chave]) {
      this.graficos[chave].destroy();
      delete this.graficos[chave];
    }
  }

  renderizarGraficos() {
    const r = this.vm.resumo;
    if (!r) return;
    const isDark = (document.documentElement.getAttribute("data-bs-theme") || "dark") === "dark";
    const corTexto = isDark ? "#adb5bd" : "#495057";
    const corGrade = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";

    // Gráfico de calorias gastas em exercícios (últimos 7 dias)
    const canvasEx = document.getElementById("cp-chart-exercicios");
    if (canvasEx && canvasEx.offsetParent !== null) {
      this.destruirGrafico("exercicios");
      const labels = [];
      const valores = [];
      for (let i = 6; i >= 0; i--) {
        const d = somarDiasISO(r.data, -i);
        labels.push(formatarDataCurtaBR(d));
        const soma = (r.exerciciosSemana || [])
          .filter((e) => e.data === d)
          .reduce((acc, e) => acc + (Number(e.caloriasGastas) || 0), 0);
        valores.push(soma);
      }
      this.graficos.exercicios = new Chart(canvasEx, {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Calorias gastas (kcal)",
            data: valores,
            backgroundColor: "rgba(220, 53, 69, 0.72)",
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: corTexto }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { color: corTexto }, grid: { color: corGrade } }
          }
        }
      });
    }

    // Gráfico de sono
    const canvasSono = document.getElementById("cp-chart-sono");
    if (canvasSono && canvasSono.offsetParent !== null) {
      this.destruirGrafico("sono");
      const serieSono = [...(r.sonoRecente || [])];
      this.graficos.sono = new Chart(canvasSono, {
        type: "line",
        data: {
          labels: serieSono.map((s) => formatarDataCurtaBR(s.data)),
          datasets: [{
            label: "Horas dormidas",
            data: serieSono.map((s) => Number(s.horasDormidas)),
            borderColor: "#0d6efd",
            backgroundColor: "rgba(13, 110, 253, 0.14)",
            fill: true,
            tension: 0.3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: corTexto }, grid: { display: false } },
            y: { beginAtZero: true, suggestedMax: 10, ticks: { color: corTexto }, grid: { color: corGrade } }
          }
        }
      });
    }

    // Gráfico de peso
    const canvasPeso = document.getElementById("cp-chart-peso");
    if (canvasPeso && canvasPeso.offsetParent !== null) {
      this.destruirGrafico("peso");
      const seriePeso = [...(r.pesosRecentes || [])];
      this.graficos.peso = new Chart(canvasPeso, {
        type: "line",
        data: {
          labels: seriePeso.map((p) => formatarDataCurtaBR(p.data)),
          datasets: [{
            label: "Peso (kg)",
            data: seriePeso.map((p) => Number(p.pesoKg)),
            borderColor: "#198754",
            backgroundColor: "rgba(25, 135, 84, 0.14)",
            fill: true,
            tension: 0.25
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: corTexto }, grid: { display: false } },
            y: { ticks: { color: corTexto }, grid: { color: corGrade } }
          }
        }
      });
    }
  }

  // ---------------- MODAL E AÇÕES ----------------
  abrirModal(titulo, bodyHtml, labelConfirmar, aoConfirmar, { classeConfirmar = "btn-primary" } = {}) {
    const modalEl = document.getElementById("modalAcao");
    const tituloEl = document.getElementById("modalAcaoTitulo");
    const bodyEl = document.getElementById("modalAcaoBody");
    const btnConfirmar = document.getElementById("modalAcaoConfirmar");
    if (!modalEl || !window.bootstrap?.Modal) return;

    tituloEl.textContent = titulo;
    bodyEl.innerHTML = bodyHtml;
    btnConfirmar.textContent = labelConfirmar || "Salvar";
    btnConfirmar.className = `btn ${classeConfirmar}`;

    if (this.modalConfirmHandler) {
      btnConfirmar.removeEventListener("click", this.modalConfirmHandler);
    }

    this.modalInstance = window.bootstrap.Modal.getOrCreateInstance(modalEl);
    this.modalConfirmHandler = async () => {
      try {
        btnConfirmar.disabled = true;
        if (aoConfirmar) {
          await aoConfirmar(bodyEl);
        }
        this.modalInstance.hide();
        this.renderizarTudo();
        requestAnimationFrame(() => this.renderizarGraficos());
      } catch (err) {
        this.mostrarFeedback(err?.message || "Não foi possível salvar.", "danger");
      } finally {
        btnConfirmar.disabled = false;
      }
    };
    btnConfirmar.addEventListener("click", this.modalConfirmHandler);
    this.modalInstance.show();
    return bodyEl;
  }

  abrirModalRefeicao(refeicao = null, tipoPadrao = "cafe_manha") {
    const ehEdicao = Boolean(refeicao && refeicao.id !== undefined && refeicao.id !== null);
    const tipoAtual = refeicao?.tipoRefeicao || tipoPadrao || "cafe_manha";
    const dataAtual = refeicao?.data || this.vm.dataRef;
    const horaAtual = refeicao?.horario || "";
    const descAtual = refeicao?.descricao || "";
    const kcalAtual = refeicao?.calorias ?? "";
    const qtdAtual = refeicao?.quantidade ?? 1;
    const unidadeIdAtual = refeicao?.unidadeId ?? refeicao?.Unidade?.id ?? "";

    const unidadesAtivas = this.unidades.filter(
      (u) => u.Ativo || String(u.id) === String(unidadeIdAtual)
    );
    const opcoesUnidade = unidadesAtivas
      .map(
        (u) =>
          `<option value="${escaparHTML(u.id)}" data-frac="${u.PermiteFracionado ? "1" : "0"}" ${
            String(u.id) === String(unidadeIdAtual) ? "selected" : ""
          }>${escaparHTML(u.Descricao)} (${escaparHTML(u.Sigla)})${u.Ativo ? "" : " — inativa"}</option>`
      )
      .join("");

    const bodyEl = this.abrirModal(
      ehEdicao ? "Editar refeição" : "Registrar refeição",
      `
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="cp-r-tipo">Refeição</label>
            <select class="form-select" id="cp-r-tipo">
              ${REFEICOES_META.map((m) => `<option value="${m.key}" ${m.key === tipoAtual ? "selected" : ""}>${m.label}</option>`).join("")}
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label" for="cp-r-data">Data</label>
            <input type="date" class="form-control" id="cp-r-data" value="${escaparHTML(dataAtual)}">
          </div>
          <div class="col-md-3">
            <label class="form-label" for="cp-r-hora">Horário</label>
            <input type="time" class="form-control" id="cp-r-hora" value="${escaparHTML(horaAtual)}">
          </div>
          <div class="col-md-8">
            <label class="form-label" for="cp-r-desc">Descrição dos alimentos</label>
            <input type="text" class="form-control" id="cp-r-desc" placeholder="Ex.: Ovos mexidos, pão integral e café" value="${escaparHTML(descAtual)}">
          </div>
          <div class="col-md-4">
            <label class="form-label" for="cp-r-kcal">Calorias (kcal)</label>
            <input type="number" class="form-control" id="cp-r-kcal" min="0" step="1" placeholder="450" value="${escaparHTML(kcalAtual)}">
          </div>
          <div class="col-md-5">
            <label class="form-label" for="cp-r-qtd">Quantidade</label>
            <input type="number" class="form-control" id="cp-r-qtd" min="0" step="any" value="${escaparHTML(qtdAtual)}">
            <div class="form-text" id="cp-r-qtd-hint"></div>
          </div>
          <div class="col-md-7">
            <label class="form-label" for="cp-r-unidade">Unidade de medida</label>
            <div class="input-group">
              <select class="form-select" id="cp-r-unidade">
                <option value="">Selecione...</option>
                ${opcoesUnidade}
              </select>
              <button type="button" class="btn btn-outline-secondary" id="cp-btn-nova-unidade-rapida" title="Gerenciar unidades de medida">
                <i class="bi bi-plus-lg"></i>
              </button>
            </div>
            ${
              unidadesAtivas.length === 0
                ? `<div class="form-text text-warning">Cadastre uma unidade pelo botão + ao lado.</div>`
                : ""
            }
          </div>
        </div>
      `,
      ehEdicao ? "Salvar alterações" : "Registrar",
      async (el) => {
        const descricao = el.querySelector("#cp-r-desc").value.trim();
        const calorias = Number(el.querySelector("#cp-r-kcal").value);
        const quantidadeBruta = el.querySelector("#cp-r-qtd").value;
        const quantidade = Number(quantidadeBruta);
        const unidadeIdBruto = el.querySelector("#cp-r-unidade").value;

        if (!descricao) throw new Error("Informe a descrição da refeição.");
        if (!Number.isFinite(calorias) || calorias < 0) throw new Error("Informe calorias válidas.");
        if (quantidadeBruta === "" || !Number.isFinite(quantidade) || quantidade < 0) {
          throw new Error("Informe uma quantidade válida.");
        }
        if (!unidadeIdBruto) throw new Error("Selecione a unidade de medida.");

        const unidadeSel = this.unidades.find((u) => String(u.id) === String(unidadeIdBruto));
        const quantidadeFinal = unidadeSel && !unidadeSel.PermiteFracionado ? Math.round(quantidade) : quantidade;

        const payload = {
          tipoRefeicao: el.querySelector("#cp-r-tipo").value,
          data: el.querySelector("#cp-r-data").value,
          horario: el.querySelector("#cp-r-hora").value,
          descricao,
          calorias,
          quantidade: quantidadeFinal,
          unidadeId: Number.isNaN(Number(unidadeIdBruto)) ? unidadeIdBruto : Number(unidadeIdBruto)
        };

        if (ehEdicao) {
          await this.vm.atualizarRefeicao(refeicao.id, payload);
          this.mostrarFeedback("Refeição atualizada com sucesso.");
        } else {
          await this.vm.criarRefeicao(payload);
          this.mostrarFeedback("Refeição registrada.");
        }
      }
    );

    if (!bodyEl) return;

    const selectUnidade = bodyEl.querySelector("#cp-r-unidade");
    const inputQtd = bodyEl.querySelector("#cp-r-qtd");
    const hintQtd = bodyEl.querySelector("#cp-r-qtd-hint");

    const atualizarRegraFracionado = () => {
      const opt = selectUnidade?.selectedOptions?.[0];
      if (!opt || !opt.value) {
        if (inputQtd) inputQtd.step = "any";
        if (hintQtd) hintQtd.textContent = "";
        return;
      }
      const permiteFrac = opt.dataset.frac === "1";
      if (inputQtd) {
        inputQtd.step = permiteFrac ? "any" : "1";
        if (!permiteFrac && inputQtd.value !== "") {
          const val = Number(inputQtd.value);
          if (Number.isFinite(val) && !Number.isInteger(val)) {
            inputQtd.value = String(Math.round(val));
          }
        }
      }
      if (hintQtd) {
        hintQtd.textContent = permiteFrac
          ? "Esta unidade permite valores fracionados."
          : "Esta unidade aceita apenas números inteiros.";
      }
    };

    selectUnidade?.addEventListener("change", atualizarRegraFracionado);
    atualizarRegraFracionado();

    bodyEl.querySelector("#cp-btn-nova-unidade-rapida")?.addEventListener("click", () => {
      const rascunho = {
        ...(ehEdicao ? { id: refeicao.id } : {}),
        tipoRefeicao: bodyEl.querySelector("#cp-r-tipo").value,
        data: bodyEl.querySelector("#cp-r-data").value,
        horario: bodyEl.querySelector("#cp-r-hora").value,
        descricao: bodyEl.querySelector("#cp-r-desc").value,
        calorias: bodyEl.querySelector("#cp-r-kcal").value,
        quantidade: bodyEl.querySelector("#cp-r-qtd").value,
        unidadeId: bodyEl.querySelector("#cp-r-unidade").value
      };
      this.abrirModalGerenciarUnidades({
        aoFechar: () => this.abrirModalRefeicao(rascunho, rascunho.tipoRefeicao)
      });
    });
  }

  abrirModalGerenciarUnidades({ aoFechar = null } = {}) {
    let editandoId = null;

    const bodyEl = this.abrirModal(
      "Gerenciar unidades de medida",
      `
        <div id="cp-unidade-form-wrap"></div>
        <div class="small fw-semibold text-body-secondary mb-2">Unidades cadastradas</div>
        <div class="list-group list-group-flush border rounded" id="cp-unidade-lista"></div>
      `,
      "Fechar",
      async () => {
        if (typeof aoFechar === "function") {
          setTimeout(() => aoFechar(), 250);
        }
      },
      { classeConfirmar: "btn-secondary" }
    );

    if (!bodyEl) return;

    const renderLista = () => {
      const listaEl = bodyEl.querySelector("#cp-unidade-lista");
      if (!listaEl) return;
      if (this.unidades.length === 0) {
        listaEl.innerHTML = `<div class="list-group-item bg-transparent small text-body-secondary text-center py-3">Nenhuma unidade cadastrada.</div>`;
        return;
      }
      listaEl.innerHTML = this.unidades
        .map(
          (u) => `
            <div class="list-group-item bg-transparent d-flex justify-content-between align-items-center gap-2 py-2">
              <div class="min-width-0">
                <div class="fw-semibold small ${u.Ativo ? "" : "text-body-secondary text-decoration-line-through"}">
                  ${escaparHTML(u.Descricao)} <span class="text-body-secondary fw-normal">(${escaparHTML(u.Sigla)})</span>
                </div>
                <div class="small text-body-secondary">
                  ${u.PermiteFracionado ? "Permite fracionado" : "Somente inteiro"} · ${u.Ativo ? "Ativa" : "Inativa"}
                </div>
              </div>
              <div class="d-flex align-items-center gap-1 flex-shrink-0">
                <button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2" data-un-editar="${escaparHTML(u.id)}" title="Editar unidade">
                  <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2" data-un-excluir="${escaparHTML(u.id)}" title="Excluir unidade">
                  <i class="bi bi-trash3"></i>
                </button>
              </div>
            </div>
          `
        )
        .join("");
    };

    const renderForm = (unidade = null) => {
      const formWrap = bodyEl.querySelector("#cp-unidade-form-wrap");
      if (!formWrap) return;
      editandoId = unidade?.id ?? null;

      formWrap.innerHTML = `
        <form id="cp-form-unidade" class="border rounded p-3 bg-body-tertiary mb-3" novalidate>
          <div class="small fw-semibold mb-2">${editandoId ? "Editar unidade" : "Nova unidade"}</div>
          <div class="row g-2 mb-2">
            <div class="col-4 col-sm-3">
              <label class="form-label small mb-1" for="cp-un-sigla">Sigla</label>
              <input type="text" class="form-control form-control-sm" id="cp-un-sigla" maxlength="3" placeholder="xic" value="${escaparHTML(unidade?.Sigla ?? "")}" required>
            </div>
            <div class="col-8 col-sm-9">
              <label class="form-label small mb-1" for="cp-un-desc">Descrição</label>
              <input type="text" class="form-control form-control-sm" id="cp-un-desc" maxlength="60" placeholder="Ex.: Xícara, Grama, Colher..." value="${escaparHTML(unidade?.Descricao ?? "")}" required>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-3 mb-2">
            <div class="form-check">
              <input class="form-check-input" type="checkbox" id="cp-un-frac" ${unidade ? (unidade.PermiteFracionado ? "checked" : "") : "checked"}>
              <label class="form-check-label small" for="cp-un-frac">Permite fracionado</label>
            </div>
            <div class="form-check">
              <input class="form-check-input" type="checkbox" id="cp-un-ativo" ${unidade ? (unidade.Ativo ? "checked" : "") : "checked"}>
              <label class="form-check-label small" for="cp-un-ativo">Ativa</label>
            </div>
          </div>
          <div class="alert alert-danger py-2 px-3 small d-none mb-2" id="cp-un-erro" role="alert"></div>
          <div class="d-flex justify-content-end gap-2">
            ${editandoId ? `<button type="button" class="btn btn-outline-secondary btn-sm" id="cp-un-cancelar">Cancelar edição</button>` : ""}
            <button type="submit" class="btn btn-primary btn-sm" id="cp-un-salvar">
              <i class="bi bi-check-lg me-1"></i>${editandoId ? "Atualizar" : "Salvar unidade"}
            </button>
          </div>
        </form>
      `;

      const form = formWrap.querySelector("#cp-form-unidade");
      const erroEl = formWrap.querySelector("#cp-un-erro");

      formWrap.querySelector("#cp-un-cancelar")?.addEventListener("click", () => renderForm(null));

      form?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const sigla = formWrap.querySelector("#cp-un-sigla").value.trim().slice(0, 3);
        const descricao = formWrap.querySelector("#cp-un-desc").value.trim().slice(0, 60);
        const permiteFracionado = formWrap.querySelector("#cp-un-frac").checked;
        const ativo = formWrap.querySelector("#cp-un-ativo").checked;
        const btnSalvar = formWrap.querySelector("#cp-un-salvar");

        if (!sigla || !descricao) {
          if (erroEl) {
            erroEl.textContent = "Informe a sigla (até 3 caracteres) e a descrição da unidade.";
            erroEl.classList.remove("d-none");
          }
          return;
        }

        if (btnSalvar) btnSalvar.disabled = true;
        try {
          this.unidades = await this.unidadesVM.salvarUnidade({
            id: editandoId || undefined,
            sigla,
            descricao,
            permiteFracionado,
            ativo
          });
          renderLista();
          renderForm(null);
          this.renderizarTudo();
          this.mostrarFeedback(editandoId ? "Unidade atualizada." : "Unidade cadastrada.");
        } catch (err) {
          if (erroEl) {
            erroEl.textContent = err?.message || "Erro ao salvar unidade.";
            erroEl.classList.remove("d-none");
          }
        } finally {
          if (btnSalvar) btnSalvar.disabled = false;
        }
      });
    };

    renderForm(null);
    renderLista();

    bodyEl.querySelector("#cp-unidade-lista")?.addEventListener("click", async (e) => {
      const btnEditar = e.target.closest("[data-un-editar]");
      if (btnEditar) {
        const u = this.unidades.find((item) => String(item.id) === String(btnEditar.dataset.unEditar));
        if (u) renderForm(u);
        return;
      }

      const btnExcluir = e.target.closest("[data-un-excluir]");
      if (btnExcluir) {
        const id = btnExcluir.dataset.unExcluir;
        btnExcluir.disabled = true;
        try {
          this.unidades = await this.unidadesVM.excluirUnidade(id);
          if (String(editandoId) === String(id)) renderForm(null);
          renderLista();
          this.renderizarTudo();
          this.mostrarFeedback("Unidade removida.");
        } catch (err) {
          this.mostrarFeedback(err?.message || "Erro ao remover unidade.", "danger");
          btnExcluir.disabled = false;
        }
      }
    });
  }

  abrirModalGastoDiario(dataAlvo = this.vm.dataRef) {
    const dataRef = dataAlvo || this.vm.dataRef;
    const existente = this.vm.obterGastoSmartwatchPorData(dataRef);
    const kcalInicial = existente?.caloriasGastas ?? "";
    const duracaoInicial = existente && Number(existente.duracaoMinutos) > 1 ? existente.duracaoMinutos : "";
    const obsInicial = existente?.observacao ?? "";

    this.abrirModal(
      existente ? "Editar gasto calórico do dia (Smartwatch)" : "Registrar gasto calórico do dia (Smartwatch)",
      `
        <div class="row g-3">
          <div class="col-12">
            <div class="small text-body-secondary">
              Informe o total de calorias gastas exibido pelo seu smartwatch no dia. Se já existir um registro nesta data, ele será atualizado.
            </div>
          </div>
          <div class="col-md-4">
            <label class="form-label" for="cp-sw-data">Data</label>
            <input type="date" class="form-control" id="cp-sw-data" value="${escaparHTML(dataRef)}">
          </div>
          <div class="col-md-4">
            <label class="form-label" for="cp-sw-kcal">Calorias gastas (kcal)</label>
            <input type="number" class="form-control" id="cp-sw-kcal" min="0" step="1" placeholder="Ex.: 2150" value="${escaparHTML(kcalInicial)}" required>
          </div>
          <div class="col-md-4">
            <label class="form-label" for="cp-sw-dur">Minutos ativos (opc.)</label>
            <input type="number" class="form-control" id="cp-sw-dur" min="1" step="1" placeholder="Ex.: 65" value="${escaparHTML(duracaoInicial)}">
          </div>
          <div class="col-12">
            <label class="form-label" for="cp-sw-obs">Observação (opcional)</label>
            <input type="text" class="form-control" id="cp-sw-obs" placeholder="Ex.: 8.400 passos, Apple Watch / Garmin" value="${escaparHTML(obsInicial)}">
          </div>
        </div>
      `,
      existente ? "Atualizar gasto" : "Salvar gasto do dia",
      async (el) => {
        const data = el.querySelector("#cp-sw-data").value || dataRef;
        const kcalRaw = el.querySelector("#cp-sw-kcal").value;
        if (kcalRaw === "") throw new Error("Informe as calorias gastas no dia.");
        const caloriasGastas = Number(kcalRaw);
        const durRaw = el.querySelector("#cp-sw-dur").value;
        const duracaoMinutos = durRaw !== "" ? Number(durRaw) : 1;
        const observacao = el.querySelector("#cp-sw-obs").value;

        await this.vm.salvarGastoDiarioSmartwatch({
          data,
          caloriasGastas,
          duracaoMinutos,
          observacao
        });
        this.mostrarFeedback("Gasto calórico diário registrado com sucesso.");
      }
    );
  }

  async executarAcao(acao, dataset = {}) {
    try {
      if (acao === "tentar-novamente") {
        await this.recarregar(this.vm.dataRef);
        return;
      }

      if (acao === "registrar-gasto-dia") {
        this.abrirModalGastoDiario(dataset.data || this.vm.dataRef);
        return;
      }

      if (acao === "novo-habito") {
        this.abrirModal(
          "Novo hábito",
          `
            <div class="row g-3">
              <div class="col-12">
                <label class="form-label">Nome do hábito</label>
                <input type="text" class="form-control" id="cp-f-nome" placeholder="Ex.: Beber 2L de água" required>
              </div>
              <div class="col-md-4">
                <label class="form-label">Categoria</label>
                <input type="text" class="form-control" id="cp-f-categoria" value="Saúde">
              </div>
              <div class="col-md-4">
                <label class="form-label">Frequência</label>
                <select class="form-select" id="cp-f-freq">
                  <option value="diario">Diário</option>
                  <option value="semanal">Semanal</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label">Meta por semana</label>
                <input type="number" class="form-control" id="cp-f-meta" min="1" max="7" value="7">
              </div>
            </div>
          `,
          "Salvar hábito",
          async (el) => {
            await this.vm.criarHabito({
              nome: el.querySelector("#cp-f-nome").value,
              categoria: el.querySelector("#cp-f-categoria").value,
              frequencia: el.querySelector("#cp-f-freq").value,
              metaSemanal: Number(el.querySelector("#cp-f-meta").value)
            });
            this.mostrarFeedback("Hábito criado com sucesso.");
          }
        );
        return;
      }

      if (acao === "excluir-habito") {
        await this.vm.excluirHabito(dataset.id);
        this.renderizarTudo();
        this.mostrarFeedback("Hábito removido.");
        return;
      }

      if (acao === "nova-refeicao") {
        this.abrirModalRefeicao(null, dataset.tipo || "cafe_manha");
        return;
      }

      if (acao === "editar-refeicao") {
        const todas = this.vm.resumo?.todasRefeicoes || this.vm.resumo?.refeicoesHoje || [];
        const refeicao = todas.find((item) => String(item.id) === String(dataset.id));
        if (refeicao) {
          this.abrirModalRefeicao(refeicao);
        }
        return;
      }

      if (acao === "gerenciar-unidades") {
        this.abrirModalGerenciarUnidades();
        return;
      }

      if (acao === "excluir-refeicao") {
        await this.vm.excluirRefeicao(dataset.id);
        this.renderizarTudo();
        this.mostrarFeedback("Refeição removida.");
        return;
      }

      if (acao === "novo-exercicio") {
        this.abrirModal(
          "Registrar exercício",
          `
            <div class="row g-3">
              <div class="col-md-8">
                <label class="form-label">Atividade</label>
                <input type="text" class="form-control" id="cp-e-atividade" placeholder="Ex.: Corrida leve">
              </div>
              <div class="col-md-4">
                <label class="form-label">Data</label>
                <input type="date" class="form-control" id="cp-e-data" value="${this.vm.dataRef}">
              </div>
              <div class="col-md-4">
                <label class="form-label">Categoria</label>
                <input type="text" class="form-control" id="cp-e-cat" value="Cardio">
              </div>
              <div class="col-md-4">
                <label class="form-label">Duração (min)</label>
                <input type="number" class="form-control" id="cp-e-duracao" min="1" value="40">
              </div>
              <div class="col-md-4">
                <label class="form-label">Calorias gastas</label>
                <input type="number" class="form-control" id="cp-e-kcal" min="0" value="300">
              </div>
              <div class="col-md-6">
                <label class="form-label">Intensidade</label>
                <select class="form-select" id="cp-e-int">
                  <option value="leve">Leve</option>
                  <option value="moderada" selected>Moderada</option>
                  <option value="intensa">Intensa</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label">Observação</label>
                <input type="text" class="form-control" id="cp-e-obs">
              </div>
            </div>
          `,
          "Registrar exercício",
          async (el) => {
            await this.vm.criarExercicio({
              atividade: el.querySelector("#cp-e-atividade").value,
              data: el.querySelector("#cp-e-data").value,
              categoria: el.querySelector("#cp-e-cat").value,
              duracaoMinutos: Number(el.querySelector("#cp-e-duracao").value),
              caloriasGastas: Number(el.querySelector("#cp-e-kcal").value),
              intensidade: el.querySelector("#cp-e-int").value,
              observacao: el.querySelector("#cp-e-obs").value
            });
            this.mostrarFeedback("Exercício registrado.");
          }
        );
        return;
      }

      if (acao === "excluir-exercicio") {
        await this.vm.excluirExercicio(dataset.id);
        this.renderizarTudo();
        requestAnimationFrame(() => this.renderizarGraficos());
        this.mostrarFeedback("Exercício removido.");
        return;
      }

      if (acao === "novo-cronograma") {
        const diaPadrao = dataset.dia !== undefined ? Number(dataset.dia) : 1;
        this.abrirModal(
          "Adicionar treino ao cronograma",
          `
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Dia da semana</label>
                <select class="form-select" id="cp-c-dia">
                  ${DIAS_SEMANA.map((d) => `<option value="${d.id}" ${d.id === diaPadrao ? "selected" : ""}>${d.nome}</option>`).join("")}
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label">Horário</label>
                <input type="time" class="form-control" id="cp-c-hora" value="07:00">
              </div>
              <div class="col-md-8">
                <label class="form-label">Atividade</label>
                <input type="text" class="form-control" id="cp-c-ativ" placeholder="Ex.: Musculação — Superiores">
              </div>
              <div class="col-md-4">
                <label class="form-label">Categoria</label>
                <input type="text" class="form-control" id="cp-c-cat" value="Musculação">
              </div>
              <div class="col-md-4">
                <label class="form-label">Duração (min)</label>
                <input type="number" class="form-control" id="cp-c-dur" min="1" value="45">
              </div>
              <div class="col-md-4">
                <label class="form-label">Calorias estimadas</label>
                <input type="number" class="form-control" id="cp-c-kcal" min="0" value="280">
              </div>
              <div class="col-md-4">
                <label class="form-label">Intensidade</label>
                <select class="form-select" id="cp-c-int">
                  <option value="leve">Leve</option>
                  <option value="moderada" selected>Moderada</option>
                  <option value="intensa">Intensa</option>
                </select>
              </div>
            </div>
          `,
          "Adicionar ao cronograma",
          async (el) => {
            await this.vm.criarCronograma({
              diaSemana: Number(el.querySelector("#cp-c-dia").value),
              horario: el.querySelector("#cp-c-hora").value,
              atividade: el.querySelector("#cp-c-ativ").value,
              categoria: el.querySelector("#cp-c-cat").value,
              duracaoMinutos: Number(el.querySelector("#cp-c-dur").value),
              caloriasEstimadas: Number(el.querySelector("#cp-c-kcal").value),
              intensidade: el.querySelector("#cp-c-int").value
            });
            this.mostrarFeedback("Treino adicionado ao cronograma.");
          }
        );
        return;
      }

      if (acao === "realizar-cronograma") {
        await this.vm.criarExercicio({
          data: this.vm.dataRef,
          atividade: dataset.atividade,
          categoria: dataset.categoria,
          duracaoMinutos: Number(dataset.duracao) || 40,
          caloriasGastas: Number(dataset.calorias) || 250,
          intensidade: dataset.intensidade || "moderada"
        });
        this.renderizarTudo();
        requestAnimationFrame(() => this.renderizarGraficos());
        this.mostrarFeedback(`"${dataset.atividade}" registrado nos exercícios de ${formatarDataBR(this.vm.dataRef)}.`);
        return;
      }

      if (acao === "excluir-cronograma") {
        await this.vm.excluirCronograma(dataset.id);
        this.renderizarTudo();
        this.mostrarFeedback("Treino removido do cronograma.");
        return;
      }

      if (acao === "novo-sono") {
        this.abrirModal(
          "Registrar sono",
          `
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label">Data</label>
                <input type="date" class="form-control" id="cp-s-data" value="${this.vm.dataRef}">
              </div>
              <div class="col-md-4">
                <label class="form-label">Dormiu às</label>
                <input type="time" class="form-control" id="cp-s-dormir" value="23:00">
              </div>
              <div class="col-md-4">
                <label class="form-label">Acordou às</label>
                <input type="time" class="form-control" id="cp-s-acordar" value="06:30">
              </div>
              <div class="col-md-6">
                <label class="form-label">Horas dormidas</label>
                <input type="number" class="form-control" id="cp-s-horas" min="0" max="24" step="0.1" value="7.5">
              </div>
              <div class="col-md-6">
                <label class="form-label">Qualidade</label>
                <select class="form-select" id="cp-s-qual">
                  <option value="otimo">Ótimo</option>
                  <option value="bom" selected>Bom</option>
                  <option value="regular">Regular</option>
                  <option value="ruim">Ruim</option>
                </select>
              </div>
              <div class="col-12">
                <label class="form-label">Observação</label>
                <input type="text" class="form-control" id="cp-s-obs">
              </div>
            </div>
          `,
          "Salvar sono",
          async (el) => {
            const dormir = el.querySelector("#cp-s-dormir").value;
            const acordar = el.querySelector("#cp-s-acordar").value;
            const informado = Number(el.querySelector("#cp-s-horas").value);
            await this.vm.salvarSono({
              data: el.querySelector("#cp-s-data").value,
              horaDormir: dormir,
              horaAcordar: acordar,
              horasDormidas: Number.isFinite(informado) ? informado : (calcularHorasEntre(dormir, acordar) || 0),
              qualidade: el.querySelector("#cp-s-qual").value,
              observacao: el.querySelector("#cp-s-obs").value
            });
            this.mostrarFeedback("Registro de sono salvo.");
          }
        );
        return;
      }

      if (acao === "excluir-sono") {
        await this.vm.excluirSono(dataset.id);
        this.renderizarTudo();
        requestAnimationFrame(() => this.renderizarGraficos());
        this.mostrarFeedback("Registro de sono removido.");
        return;
      }

      if (acao === "novo-peso") {
        this.abrirModal(
          "Registrar peso",
          `
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Data</label>
                <input type="date" class="form-control" id="cp-p-data" value="${this.vm.dataRef}">
              </div>
              <div class="col-md-6">
                <label class="form-label">Peso (kg)</label>
                <input type="number" class="form-control" id="cp-p-peso" min="1" max="500" step="0.1" placeholder="64.5">
              </div>
              <div class="col-12">
                <label class="form-label">Observação</label>
                <input type="text" class="form-control" id="cp-p-obs" placeholder="Ex.: Em jejum pela manhã">
              </div>
            </div>
          `,
          "Salvar peso",
          async (el) => {
            await this.vm.criarPeso({
              data: el.querySelector("#cp-p-data").value,
              pesoKg: Number(el.querySelector("#cp-p-peso").value),
              observacao: el.querySelector("#cp-p-obs").value
            });
            this.mostrarFeedback("Peso registrado.");
          }
        );
        return;
      }

      if (acao === "excluir-peso") {
        await this.vm.excluirPeso(dataset.id);
        this.renderizarTudo();
        requestAnimationFrame(() => this.renderizarGraficos());
        this.mostrarFeedback("Registro de peso removido.");
        return;
      }

      if (acao === "novo-ciclo") {
        this.abrirModal(
          "Registrar ciclo menstrual",
          `
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label">Data de início</label>
                <input type="date" class="form-control" id="cp-m-inicio" value="${this.vm.dataRef}">
              </div>
              <div class="col-md-4">
                <label class="form-label">Data de término (opcional)</label>
                <input type="date" class="form-control" id="cp-m-fim">
              </div>
              <div class="col-md-4">
                <label class="form-label">Fluxo</label>
                <select class="form-select" id="cp-m-fluxo">
                  <option value="leve">Leve</option>
                  <option value="moderado" selected>Moderado</option>
                  <option value="intenso">Intenso</option>
                </select>
              </div>
              <div class="col-12">
                <label class="form-label">Sintomas</label>
                <input type="text" class="form-control" id="cp-m-sint" placeholder="Ex.: Cólica leve, cansaço">
              </div>
              <div class="col-12">
                <label class="form-label">Observações</label>
                <input type="text" class="form-control" id="cp-m-obs">
              </div>
            </div>
          `,
          "Registrar ciclo",
          async (el) => {
            await this.vm.criarCiclo({
              dataInicio: el.querySelector("#cp-m-inicio").value,
              dataFim: el.querySelector("#cp-m-fim").value || null,
              fluxo: el.querySelector("#cp-m-fluxo").value,
              sintomas: el.querySelector("#cp-m-sint").value,
              observacao: el.querySelector("#cp-m-obs").value
            });
            this.mostrarFeedback("Ciclo registrado.");
          }
        );
        return;
      }

      if (acao === "encerrar-ciclo") {
        await this.vm.atualizarCiclo(dataset.id, { dataFim: this.vm.dataRef });
        this.renderizarTudo();
        this.mostrarFeedback("Ciclo atualizado com término em " + formatarDataBR(this.vm.dataRef) + ".");
        return;
      }

      if (acao === "excluir-ciclo") {
        await this.vm.excluirCiclo(dataset.id);
        this.renderizarTudo();
        this.mostrarFeedback("Registro de ciclo removido.");
        return;
      }

      if (acao === "novo-medicamento") {
        this.abrirModal(
          "Novo medicamento",
          `
            <div class="row g-3">
              <div class="col-md-7">
                <label class="form-label">Nome</label>
                <input type="text" class="form-control" id="cp-med-nome" placeholder="Ex.: Vitamina D3">
              </div>
              <div class="col-md-5">
                <label class="form-label">Dosagem</label>
                <input type="text" class="form-control" id="cp-med-dose" placeholder="Ex.: 2.000 UI">
              </div>
              <div class="col-md-4">
                <label class="form-label">Forma</label>
                <input type="text" class="form-control" id="cp-med-forma" value="Comprimido">
              </div>
              <div class="col-md-4">
                <label class="form-label">Frequência</label>
                <input type="text" class="form-control" id="cp-med-freq" value="1x ao dia">
              </div>
              <div class="col-md-4">
                <label class="form-label">Horários</label>
                <input type="text" class="form-control" id="cp-med-horarios" placeholder="08:00, 20:00">
              </div>
              <div class="col-md-4">
                <label class="form-label">Estoque (doses)</label>
                <input type="number" class="form-control" id="cp-med-estoque" min="0" placeholder="30">
              </div>
              <div class="col-md-8">
                <label class="form-label">Observações</label>
                <input type="text" class="form-control" id="cp-med-obs" placeholder="Ex.: Tomar após o almoço">
              </div>
            </div>
          `,
          "Cadastrar medicamento",
          async (el) => {
            await this.vm.criarMedicamento({
              nome: el.querySelector("#cp-med-nome").value,
              dosagem: el.querySelector("#cp-med-dose").value,
              forma: el.querySelector("#cp-med-forma").value,
              frequencia: el.querySelector("#cp-med-freq").value,
              horarios: el.querySelector("#cp-med-horarios").value,
              estoque: el.querySelector("#cp-med-estoque").value === "" ? null : Number(el.querySelector("#cp-med-estoque").value),
              observacao: el.querySelector("#cp-med-obs").value
            });
            this.mostrarFeedback("Medicamento cadastrado.");
          }
        );
        return;
      }

      if (acao === "tomar-med") {
        await this.vm.registrarDose(dataset.id, "tomado");
        this.renderizarTudo();
        this.mostrarFeedback("Dose registrada como tomada.");
        return;
      }

      if (acao === "pular-med") {
        await this.vm.registrarDose(dataset.id, "pulado");
        this.renderizarTudo();
        this.mostrarFeedback("Dose registrada como pulada.");
        return;
      }

      if (acao === "excluir-med") {
        await this.vm.excluirMedicamento(dataset.id);
        this.renderizarTudo();
        this.mostrarFeedback("Medicamento removido.");
        return;
      }

      if (acao === "excluir-dose") {
        await this.vm.excluirRegistroDose(dataset.id);
        this.renderizarTudo();
        this.mostrarFeedback("Registro de dose removido.");
      }
    } catch (err) {
      this.mostrarFeedback(err?.message || "Erro ao executar ação.", "danger");
    }
  }
}