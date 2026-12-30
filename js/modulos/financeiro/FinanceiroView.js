import utils from "../../Utils/utils.js";
import { CategoriaViewModel } from "../categorias/CategoriasViewModel.js";
import { ContasViewModel } from "../contas/ContasViewModel.js";
import {
  graficoRosca,
  graficoFluxoCaixaMensal,
  graficoSaldoDiario,
  graficoBarraHorizontalCategorias
} from "../../componentes/graficos/GraficosFactory.js";
import { CORES_GRAFICOS } from "../../componentes/graficos/coresGraficos.js";
import { abrirModalAcao } from "../../Utils/modal.js";
import Transacao from "./transacaoModel.js";
import {
  renderEtiquetaComIconeHTML,
  renderIconeColoridoHTML
} from "../../Utils/aparencia.js";

function hojeISO() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

export class FinanceiroView {
  constructor(vm, { onDadosAlterados = null } = {}) {
    this.vm = vm;
    this.onDadosAlterados = onDadosAlterados;

    const hoje = new Date();
    this.mesAtual = hoje.getMonth();
    this.anoAtual = hoje.getFullYear();
    this.tipoGraficoCategoria = "D";
    this.filtros = {
      busca: "",
      tipo: "todos",
      categoriaId: "",
      contaId: ""
    };
  }

  async notificarAlteracao(tabelaId = "tbtransacoes") {
    if (typeof this.onDadosAlterados === "function") {
      await this.onDadosAlterados();
      return;
    }
    if (document.getElementById(tabelaId)) {
      await this.listarTransacoes(tabelaId);
    }
    if (document.getElementById("proximos-transacoes")) {
      await this.renderTransacoesAVencer("proximos-transacoes", 6);
    }
  }

  configurarInteracoesFormulario(form) {
    if (!form) return;

    const radiosTipo = form.querySelectorAll('input[name="tipo-transacao"]');
    const radiosModo = form.querySelectorAll('input[name="modo-transacao"]');
    const divContaDestino = form.querySelector("#conta-destino-div");
    const selectContaDestino = form.querySelector("#conta-destino-adicionar");
    const divCategoria = form.querySelector("#categoria-div");
    const selectCategoria = form.querySelector("#categoria-adicionar");
    const secaoModo = form.querySelector("#secao-modo-transacao");
    const divParcelamento = form.querySelector("#parcelamento");
    const inputParcelas = form.querySelector("#parcela-adicionar");
    const divRecorrencia = form.querySelector("#recorrencia");
    const inputValor = form.querySelector("#valor-adicionar");
    const previewParcelas = form.querySelector("#preview-parcelamento");
    const labelContaOrigem = form.querySelector("#label-conta-origem");
    const labelPago = form.querySelector("#label-pago");

    const obterTipo = () => form.querySelector('input[name="tipo-transacao"]:checked')?.value || "D";
    const obterModo = () => form.querySelector('input[name="modo-transacao"]:checked')?.value || "unica";

    const atualizarPreviewParcelas = () => {
      if (!previewParcelas) return;
      const modo = obterModo();
      const total = utils.parseValorMonetario(inputValor?.value || 0);
      const parcelas = Math.max(2, parseInt(inputParcelas?.value || "2", 10) || 2);
      if (modo === "parcelada" && total > 0) {
        previewParcelas.textContent = `${parcelas}x de ${utils.formatarMoeda(total / parcelas)} (Total: ${utils.formatarMoeda(total)})`;
        previewParcelas.classList.remove("d-none");
      } else {
        previewParcelas.classList.add("d-none");
      }
    };

    const atualizarCampos = () => {
      const tipo = obterTipo();
      const isTransferencia = tipo === "T";

      if (divContaDestino) {
        divContaDestino.classList.toggle("d-none", !isTransferencia);
      }
      if (selectContaDestino) {
        selectContaDestino.required = isTransferencia;
      }
      if (divCategoria) {
        divCategoria.classList.toggle("d-none", isTransferencia);
      }
      if (selectCategoria) {
        selectCategoria.required = !isTransferencia;
      }
      if (labelContaOrigem) {
        labelContaOrigem.textContent = isTransferencia ? "Conta de Origem" : "Conta";
      }
      if (labelPago) {
        labelPago.textContent = tipo === "R" ? "Recebido / Efetivado" : (tipo === "T" ? "Transferência efetivada" : "Pago / Efetivado");
      }
      if (secaoModo) {
        secaoModo.classList.toggle("d-none", isTransferencia);
      }

      const modo = isTransferencia ? "unica" : obterModo();
      if (divParcelamento) divParcelamento.classList.toggle("d-none", modo !== "parcelada");
      if (inputParcelas) inputParcelas.required = modo === "parcelada";
      if (divRecorrencia) divRecorrencia.classList.toggle("d-none", modo !== "recorrente");

      atualizarPreviewParcelas();
    };

    radiosTipo.forEach((r) => r.addEventListener("change", atualizarCampos));
    radiosModo.forEach((r) => r.addEventListener("change", atualizarCampos));
    inputValor?.addEventListener("input", atualizarPreviewParcelas);
    inputParcelas?.addEventListener("input", atualizarPreviewParcelas);

    atualizarCampos();
  }

  async abrirModalExcluirTransacao(id) {
    abrirModalAcao({
      titulo: "Excluir transação",
      conteudoHTML: `<p class="mb-0">Deseja realmente excluir esta transação?</p>`,
      textoConfirmar: "Excluir",
      classeBotao: "btn-danger",

      onConfirmar: async () => {
        await this.vm.excluirTransacoes(id);
        await this.notificarAlteracao();
      }
    });
  }

  async abrirModalCriarTransacao(tipoInicial = "D") {
    abrirModalAcao({
      titulo: "Nova transação",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar",

      onConfirmar: async () => {
        const form = document.getElementById("formTransacao");
        const alerta = form.querySelector("#form-transacao-erro");
        if (alerta) {
          alerta.classList.add("d-none");
          alerta.textContent = "";
        }

        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }

        try {
          await this.salvarFormularioTransacao(form);
          await this.notificarAlteracao();
        } catch (erro) {
          if (alerta) {
            alerta.textContent = erro.message || "Erro ao salvar transação.";
            alerta.classList.remove("d-none");
          }
          return false;
        }
      }
    });

    const form = document.getElementById("formTransacao");
    utils.limparFormulario("formTransacao", ["id-adicionar"]);

    const radioTipo = form.querySelector(`input[name="tipo-transacao"][value="${tipoInicial}"]`);
    if (radioTipo) radioTipo.checked = true;
    const radioUnica = form.querySelector('input[name="modo-transacao"][value="unica"]');
    if (radioUnica) radioUnica.checked = true;
    const inputData = form.querySelector("#data-adicionar");
    if (inputData) inputData.value = hojeISO();
    const inputPago = form.querySelector("#pago-adicionar");
    if (inputPago) inputPago.checked = true;

    await Promise.all([
      this.listarCategoria("categoria-adicionar", { placeholder: "Selecione a categoria..." }),
      this.listarContasSelect("conta-origem-adicionar", { placeholder: "Selecione a conta..." }),
      this.listarContasSelect("conta-destino-adicionar", { placeholder: "Selecione o destino..." })
    ]);

    this.configurarInteracoesFormulario(form);
  }

  async abrirModalEditarTransacao(id) {
    const transacao = await this.vm.obterTransacaoPorID(id);
    if (!transacao) return;

    abrirModalAcao({
      titulo: "Editar transação",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar alterações",

      onConfirmar: async () => {
        const form = document.getElementById("formTransacao");
        const alerta = form.querySelector("#form-transacao-erro");
        if (alerta) {
          alerta.classList.add("d-none");
          alerta.textContent = "";
        }

        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }

        try {
          await this.salvarFormularioTransacao(form);
          await this.notificarAlteracao();
        } catch (erro) {
          if (alerta) {
            alerta.textContent = erro.message || "Erro ao atualizar transação.";
            alerta.classList.remove("d-none");
          }
          return false;
        }
      }
    });

    const form = document.getElementById("formTransacao");

    await Promise.all([
      this.listarCategoria("categoria-adicionar", { placeholder: "Selecione a categoria..." }),
      this.listarContasSelect("conta-origem-adicionar", { placeholder: "Selecione a conta..." }),
      this.listarContasSelect("conta-destino-adicionar", { placeholder: "Selecione o destino..." })
    ]);

    form.querySelector("#id-adicionar").value = transacao.id;
    form.querySelector("#descricao-adicionar").value = transacao.Descricao;
    form.querySelector("#data-adicionar").value = transacao.Data ? String(transacao.Data).slice(0, 10) : hojeISO();
    form.querySelector("#valor-adicionar").value = Math.abs(Number(transacao.Valor) || 0).toFixed(2).replace(".", ",");
    form.querySelector("#pago-adicionar").checked = transacao.Pago !== false;

    const radioTipo = form.querySelector(`input[name="tipo-transacao"][value="${transacao.Tipo || "D"}"]`);
    if (radioTipo) radioTipo.checked = true;

    const modo = transacao.Recorrente ? "recorrente" : (transacao.Parcelamento ? "parcelada" : "unica");
    const radioModo = form.querySelector(`input[name="modo-transacao"][value="${modo}"]`);
    if (radioModo) radioModo.checked = true;

    if (transacao.Categoria?.id != null) {
      form.querySelector("#categoria-adicionar").value = String(transacao.Categoria.id);
    }
    if (transacao.ContaOrigem?.id != null) {
      form.querySelector("#conta-origem-adicionar").value = String(transacao.ContaOrigem.id);
    }
    if (transacao.ContaDestino?.id != null) {
      form.querySelector("#conta-destino-adicionar").value = String(transacao.ContaDestino.id);
    }
    if (transacao.ParcelaInicio) {
      form.querySelector("#parcela-adicionar").value = String(transacao.ParcelaInicio);
    }
    if (transacao.Periodicidade) {
      form.querySelector("#periodicidade-adicionar").value = transacao.Periodicidade;
    }

    this.configurarInteracoesFormulario(form);
  }

  async salvarFormularioTransacao(form) {
    const idInput = form.querySelector("#id-adicionar")?.value || null;
    const descricao = form.querySelector("#descricao-adicionar").value.trim();
    const categoria = form.querySelector("#categoria-adicionar").value || null;
    const contaOrigem = form.querySelector("#conta-origem-adicionar").value || null;
    const contaDestino = form.querySelector("#conta-destino-adicionar").value || null;
    const data = form.querySelector("#data-adicionar").value;
    const valorNum = utils.parseValorMonetario(form.querySelector("#valor-adicionar").value);
    const tipo = form.querySelector('input[name="tipo-transacao"]:checked')?.value || "D";
    const modo = tipo === "T" ? "unica" : (form.querySelector('input[name="modo-transacao"]:checked')?.value || "unica");
    const parcelas = parseInt(form.querySelector("#parcela-adicionar")?.value || "", 10);
    const periodicidade = form.querySelector("#periodicidade-adicionar")?.value || "Mensal";
    const pago = Boolean(form.querySelector("#pago-adicionar")?.checked);

    if (valorNum <= 0) {
      throw new Error("Informe um valor maior que zero.");
    }

    if (tipo === "T" && (!contaDestino || String(contaOrigem) === String(contaDestino))) {
      throw new Error("A conta de destino deve ser diferente da conta de origem.");
    }

    if (modo === "parcelada" && (!Number.isFinite(parcelas) || parcelas < 2)) {
      throw new Error("Informe pelo menos 2 parcelas para o parcelamento.");
    }

    const transacao = new Transacao(
      idInput || null,
      descricao,
      data,
      tipo === "T" ? null : categoria,
      tipo === "T" ? contaDestino : null,
      contaOrigem,
      valorNum,
      modo === "parcelada" ? parcelas : null,
      modo === "parcelada",
      tipo,
      modo === "recorrente",
      modo === "recorrente" ? periodicidade : null,
      null,
      null,
      null,
      null,
      pago
    );

    await this.vm.salvarTransacao(transacao);
  }

  irParaHoje() {
    const hoje = new Date();
    this.mesAtual = hoje.getMonth();
    this.anoAtual = hoje.getFullYear();
    this.atualizarTituloMes();
  }

  mesAnterior() {
    this.mesAtual--;
    if (this.mesAtual < 0) {
      this.mesAtual = 11;
      this.anoAtual--;
    }
    this.atualizarTituloMes();
  }

  mesProximo() {
    this.mesAtual++;
    if (this.mesAtual > 11) {
      this.mesAtual = 0;
      this.anoAtual++;
    }
    this.atualizarTituloMes();
  }

  atualizarTituloMes() {
    const titulo = document.getElementById("mesAno");
    if (!titulo) return;

    const data = new Date(this.anoAtual, this.mesAtual, 1);
    const mesPorExtenso = data.toLocaleDateString("pt-BR", { month: "long" });
    const mesFormatado = mesPorExtenso.charAt(0).toUpperCase() + mesPorExtenso.slice(1);
    titulo.textContent = `${mesFormatado} / ${this.anoAtual}`;
  }

  aplicarFiltros(lista) {
    const termo = (this.filtros.busca || "").trim().toLowerCase();
    return lista.filter((t) => {
      if (this.filtros.tipo !== "todos" && t.Tipo !== this.filtros.tipo) return false;
      if (this.filtros.categoriaId && String(t.Categoria?.id ?? "") !== String(this.filtros.categoriaId)) return false;
      if (this.filtros.contaId) {
        const matchOrigem = String(t.ContaOrigem?.id ?? "") === String(this.filtros.contaId);
        const matchDestino = String(t.ContaDestino?.id ?? "") === String(this.filtros.contaId);
        if (!matchOrigem && !matchDestino) return false;
      }
      if (termo) {
        const alvo = `${t.Descricao} ${t.Categoria?.descricao || ""} ${t.ContaOrigem?.descricao || ""} ${t.ContaDestino?.descricao || ""}`.toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });
  }

  atualizarResumoTransacoesMes(listaMes) {
    const totais = this.vm.calcularTotaisLista(listaMes);
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    set("resumo-trans-receitas", utils.formatarMoeda(totais.receitas));
    set("resumo-trans-despesas", utils.formatarMoeda(totais.despesas));
    set("resumo-trans-resultado", utils.formatarMoeda(totais.resultado));
    set("resumo-trans-quantidade", `${totais.totalTransacoes} ${totais.totalTransacoes === 1 ? "lançamento" : "lançamentos"}`);

    const elResultado = document.getElementById("resumo-trans-resultado");
    if (elResultado) {
      elResultado.classList.toggle("text-success", totais.resultado >= 0);
      elResultado.classList.toggle("text-danger", totais.resultado < 0);
    }
  }

  async listarTransacoes(elementoId = "tbtransacoes", transacoesPreCarregadas = null) {
    const tabela = document.getElementById(elementoId);
    if (!tabela) return;
    const corpoTabela = tabela.getElementsByTagName("tbody")[0];
    if (!corpoTabela) return;

    const todas = Array.isArray(transacoesPreCarregadas)
      ? transacoesPreCarregadas
      : await this.vm.gerarRecorrencias();

    const doMes = this.vm.filtrarTransacoesMes(this.mesAtual, this.anoAtual, todas);
    const filtradas = this.aplicarFiltros(doMes);
    this.ultimaListaFiltrada = filtradas;
    this.atualizarResumoTransacoesMes(filtradas);

    corpoTabela.innerHTML = "";

    const listaOrdenada = [...filtradas].sort((a, b) => (a.Data || "").localeCompare(b.Data || ""));

    if (listaOrdenada.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.className = "text-center text-body-secondary py-5";
      td.textContent = "Nenhuma transação encontrada para os filtros selecionados.";
      tr.appendChild(td);
      corpoTabela.appendChild(tr);
      return;
    }

    const grupos = new Map();
    for (const transacao of listaOrdenada) {
      const chave = String(transacao.Data || "").slice(0, 10);
      if (!grupos.has(chave)) {
        grupos.set(chave, { data: chave, entradas: 0, saidas: 0, itens: [] });
      }
      const grupo = grupos.get(chave);
      const valAbs = Math.abs(Number(transacao.Valor) || 0);
      if (transacao.Tipo === "R") grupo.entradas += valAbs;
      if (transacao.Tipo === "D") grupo.saidas += valAbs;
      grupo.itens.push(transacao);
    }

    for (const [, grupo] of grupos) {
      const [ano, mes, dia] = grupo.data.split("-");
      const dataObj = new Date(Number(ano), Number(mes) - 1, Number(dia));
      const diaSemana = dataObj.toLocaleDateString("pt-BR", { weekday: "short" });
      const dataFormatada = `${dia}/${mes}/${ano}`;
      const saldoDia = grupo.entradas - grupo.saidas;

      const trCabecalho = document.createElement("tr");
      trCabecalho.className = "table-active";
      const tdCabecalho = document.createElement("td");
      tdCabecalho.colSpan = 6;
      tdCabecalho.className = "py-2 px-3";

      const saldoClasse = saldoDia > 0 ? "text-success" : (saldoDia < 0 ? "text-danger" : "text-body-secondary");
      tdCabecalho.innerHTML = `
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span class="fw-semibold">${utils.escaparHTML(dataFormatada)} · <span class="text-body-secondary fw-normal">${utils.escaparHTML(diaSemana)}</span></span>
          <span class="small tabular-nums ${saldoClasse}">
            ${grupo.entradas > 0 ? `Entradas ${utils.formatarMoeda(grupo.entradas)} · ` : ""}
            ${grupo.saidas > 0 ? `Saídas ${utils.formatarMoeda(grupo.saidas)} · ` : ""}
            Saldo do dia ${utils.formatarMoeda(saldoDia)}
          </span>
        </div>
      `;
      trCabecalho.appendChild(tdCabecalho);
      corpoTabela.appendChild(trCabecalho);

      for (const transacao of grupo.itens) {
        const tr = document.createElement("tr");
        if (transacao.Pago === false) tr.classList.add("transacao-pendente");

        // Status / Pago
        const tdStatus = document.createElement("td");
        tdStatus.className = "align-middle text-center";
        const btnStatus = document.createElement("button");
        btnStatus.type = "button";
        btnStatus.className = `btn btn-sm p-1 border-0 ${transacao.Pago !== false ? "text-success" : "text-warning"}`;
        btnStatus.title = transacao.Pago !== false ? "Efetivada (clique para marcar pendente)" : "Pendente (clique para marcar paga)";
        btnStatus.innerHTML = `<i class="bi ${transacao.Pago !== false ? "bi-check-circle-fill" : "bi-clock"}"></i>`;
        btnStatus.onclick = async () => {
          await this.vm.alternarStatusPago(transacao.id, transacao.Pago === false);
          await this.notificarAlteracao(elementoId);
        };
        tdStatus.appendChild(btnStatus);

        // Descrição + metadados limpos sem pills
        const tdDescricao = document.createElement("td");
        tdDescricao.className = "align-middle";
        const titulo = document.createElement("div");
        titulo.className = "fw-medium";
        titulo.textContent = transacao.Descricao;
        tdDescricao.appendChild(titulo);

        const metaPartes = [];
        if (transacao.Tipo === "R") metaPartes.push("Receita");
        else if (transacao.Tipo === "T") metaPartes.push("Transferência");
        else metaPartes.push("Despesa");

        if (transacao.Recorrente) metaPartes.push(`Recorrente (${transacao.Periodicidade || "Mensal"})`);
        if (transacao.Parcelamento) metaPartes.push("Parcelada");
        if (transacao.Pago === false) metaPartes.push("Pendente");

        const meta = document.createElement("div");
        meta.className = "small text-body-secondary";
        meta.textContent = metaPartes.join(" · ");
        tdDescricao.appendChild(meta);

        // Categoria
        const tdCategoria = document.createElement("td");
        tdCategoria.className = "align-middle text-body-secondary";
        tdCategoria.innerHTML = transacao.Tipo === "T"
          ? "Entre contas"
          : renderEtiquetaComIconeHTML(transacao.Categoria, { fallback: "Sem categoria", tamanho: "xs" });

        // Conta
        const tdConta = document.createElement("td");
        tdConta.className = "align-middle text-body-secondary";
        if (transacao.Tipo === "T") {
          const orig = transacao.ContaOrigem?.descricao || "Origem";
          const dest = transacao.ContaDestino?.descricao || "Destino";
          tdConta.textContent = `${orig} → ${dest}`;
        } else {
          tdConta.textContent = transacao.ContaOrigem?.descricao || "Não definida";
        }

        // Valor
        const tdValor = document.createElement("td");
        tdValor.className = "align-middle text-end tabular-nums fw-semibold text-nowrap";
        const valAbs = Math.abs(Number(transacao.Valor) || 0);
        if (transacao.Tipo === "R") {
          tdValor.classList.add("text-success");
          tdValor.textContent = `+ ${utils.formatarMoeda(valAbs)}`;
        } else if (transacao.Tipo === "D") {
          tdValor.classList.add("text-danger");
          tdValor.textContent = `- ${utils.formatarMoeda(valAbs)}`;
        } else {
          tdValor.classList.add("text-info");
          tdValor.textContent = utils.formatarMoeda(valAbs);
        }

        // Ações
        const tdAcoes = document.createElement("td");
        tdAcoes.className = "align-middle text-end text-nowrap";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1 me-1";
        btnEditar.title = "Editar transação";
        btnEditar.innerHTML = `<i class="bi bi-pencil"></i>`;
        btnEditar.onclick = async () => await this.abrirModalEditarTransacao(transacao.id);

        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.className = "btn btn-sm btn-link text-danger p-1";
        btnExcluir.title = "Excluir transação";
        btnExcluir.innerHTML = `<i class="bi bi-trash"></i>`;
        btnExcluir.onclick = async () => await this.abrirModalExcluirTransacao(transacao.id);

        tdAcoes.appendChild(btnEditar);
        tdAcoes.appendChild(btnExcluir);

        tr.appendChild(tdStatus);
        tr.appendChild(tdDescricao);
        tr.appendChild(tdCategoria);
        tr.appendChild(tdConta);
        tr.appendChild(tdValor);
        tr.appendChild(tdAcoes);
        corpoTabela.appendChild(tr);
      }
    }
  }

  async renderTransacoesAVencer(elementoDestinoId, qtd = 6, transacoesPreCarregadas = null) {
    const elementoDestino = document.getElementById(elementoDestinoId);
    if (!elementoDestino) return;

    const transacoes = await this.vm.filtrarTransacoesAVencer(qtd, transacoesPreCarregadas);
    elementoDestino.innerHTML = "";

    if (transacoes.length === 0) {
      const vazio = document.createElement("div");
      vazio.className = "text-body-secondary small text-center py-4";
      vazio.textContent = "Nenhuma conta pendente nos próximos dias.";
      elementoDestino.appendChild(vazio);
      return;
    }

    for (const transacao of transacoes) {
      const dataLocal = utils.parseDataLocal(transacao.Data);
      const dataBR = dataLocal ? dataLocal.toLocaleDateString("pt-BR") : "";
      const tempoRel = dataLocal ? utils.calculaTempoData(dataLocal) : "";
      const categoriaNome = transacao.Categoria?.descricao || "Sem categoria";

      const item = document.createElement("div");
      item.className = "list-group-item bg-transparent px-0 py-2 d-flex justify-content-between align-items-center gap-2";

      const info = document.createElement("div");
      info.className = "min-width-0 flex-grow-1";

      const titulo = document.createElement("div");
      titulo.className = "fw-medium text-truncate";
      titulo.textContent = transacao.Descricao;

      const meta = document.createElement("div");
      meta.className = "small text-body-secondary d-flex flex-wrap align-items-center gap-1";
      const catHTML = transacao.Categoria
        ? renderEtiquetaComIconeHTML(transacao.Categoria, { fallback: categoriaNome, tamanho: "xs" })
        : utils.escaparHTML(categoriaNome);
      meta.innerHTML = `${utils.escaparHTML(dataBR)} · ${utils.escaparHTML(tempoRel)} · ${catHTML}`;

      info.appendChild(titulo);
      info.appendChild(meta);

      const acao = document.createElement("div");
      acao.className = "d-flex align-items-center gap-2 flex-shrink-0";

      const valor = document.createElement("span");
      valor.className = "tabular-nums fw-semibold text-danger text-nowrap";
      valor.textContent = utils.formatarMoeda(Math.abs(transacao.Valor));

      const btnPagar = document.createElement("button");
      btnPagar.type = "button";
      btnPagar.className = "btn btn-sm btn-outline-success py-1 px-2";
      btnPagar.title = "Marcar como paga";
      btnPagar.setAttribute("aria-label", `Marcar ${transacao.Descricao} como paga`);
      btnPagar.innerHTML = `<i class="bi bi-check2"></i>`;
      btnPagar.onclick = async () => {
        await this.vm.alternarStatusPago(transacao.id, true);
        await this.notificarAlteracao();
      };

      acao.appendChild(valor);
      acao.appendChild(btnPagar);
      item.appendChild(info);
      item.appendChild(acao);
      elementoDestino.appendChild(item);
    }
  }

  renderKPIs(contasComSaldo, resumo) {
    const saldoTotal = contasComSaldo.reduce((acc, c) => acc + (Number(c.SaldoAtual) || 0), 0);

    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    const fmtVar = (val, invertido = false) => {
      if (val === null || !Number.isFinite(val)) return "Sem base no mês anterior";
      const sinal = val > 0 ? "+" : "";
      const dir = val === 0 ? "" : (val > 0 ? "↑ " : "↓ ");
      const classe = val === 0
        ? "text-body-secondary"
        : ((val > 0) !== invertido ? "text-success" : "text-danger");
      return { texto: `${dir}${sinal}${val.toFixed(1)}% vs mês anterior`, classe };
    };

    set("kpi-saldo-total", utils.formatarMoeda(saldoTotal));
    set("kpi-saldo-meta", `${contasComSaldo.length} ${contasComSaldo.length === 1 ? "conta ativa" : "contas ativas"}`);
    const elSaldo = document.getElementById("kpi-saldo-total");
    if (elSaldo) {
      elSaldo.classList.toggle("text-danger", saldoTotal < 0);
      elSaldo.classList.toggle("text-body-emphasis", saldoTotal >= 0);
    }

    set("kpi-receitas-mes", utils.formatarMoeda(resumo.receitas));
    const elVarRec = document.getElementById("kpi-receitas-meta");
    if (elVarRec) {
      const vRec = fmtVar(resumo.variacaoReceitas, false);
      if (typeof vRec === "string") {
        elVarRec.textContent = vRec;
        elVarRec.className = "small text-body-secondary";
      } else {
        elVarRec.textContent = vRec.texto;
        elVarRec.className = `small ${vRec.classe}`;
      }
    }

    set("kpi-despesas-mes", utils.formatarMoeda(resumo.despesas));
    const elVarDesp = document.getElementById("kpi-despesas-meta");
    if (elVarDesp) {
      const vDesp = fmtVar(resumo.variacaoDespesas, true);
      if (typeof vDesp === "string") {
        elVarDesp.textContent = vDesp;
        elVarDesp.className = "small text-body-secondary";
      } else {
        elVarDesp.textContent = vDesp.texto;
        elVarDesp.className = `small ${vDesp.classe}`;
      }
    }

    set("kpi-resultado-mes", utils.formatarMoeda(resumo.resultado));
    const elRes = document.getElementById("kpi-resultado-mes");
    if (elRes) {
      elRes.classList.toggle("text-success", resumo.resultado >= 0);
      elRes.classList.toggle("text-danger", resumo.resultado < 0);
    }
    const metaRes = resumo.receitas > 0
      ? `Taxa de economia: ${resumo.taxaEconomia.toFixed(1)}%`
      : `${resumo.qtdPendentes} pendente(s) · ${utils.formatarMoeda(resumo.pendentes)}`;
    set("kpi-resultado-meta", metaRes);
  }

  renderLegendaCategorias(dados) {
    const container = document.getElementById("legenda-categoria-ranking");
    const totalEl = document.getElementById("total-categoria-rosca");
    if (totalEl) totalEl.textContent = utils.formatarMoeda(dados.total);
    if (!container) return;

    container.innerHTML = "";
    if (!dados.itens || dados.itens.length === 0) {
      return;
    }

    dados.itens.slice(0, 6).forEach((item, idx) => {
      const cor = item.cor || CORES_GRAFICOS[idx % CORES_GRAFICOS.length];
      const row = document.createElement("div");
      row.className = "fin-cat-row";
      row.innerHTML = `
        <div class="d-flex justify-content-between align-items-center small mb-1 gap-2">
          <span class="d-flex align-items-center gap-2 text-truncate">
            ${item.icone
              ? renderIconeColoridoHTML(item.icone, cor, { tamanho: "xs" })
              : `<span class="fin-cat-swatch" style="background-color:${cor};"></span>`}
            <span class="text-truncate">${utils.escaparHTML(item.descricao)}</span>
          </span>
          <span class="tabular-nums text-nowrap">
            <span class="fw-semibold">${utils.formatarMoeda(item.valor)}</span>
            <span class="text-body-secondary ms-1">${item.percentual.toFixed(0)}%</span>
          </span>
        </div>
        <div class="progress fin-cat-bar" role="progressbar" aria-valuenow="${Math.round(item.percentual)}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar" style="width:${item.percentual.toFixed(1)}%; background-color:${cor};"></div>
        </div>
      `;
      container.appendChild(row);
    });
  }

  async renderGraficos(transacoesPreCarregadas = null) {
    const transacoes = Array.isArray(transacoesPreCarregadas)
      ? transacoesPreCarregadas
      : await this.vm.obterTransacoes();

    // 1. Fluxo de caixa (últimos 6 meses até o mês selecionado)
    const evolucao = this.vm.obterEvolucaoMensal(6, this.mesAtual, this.anoAtual, transacoes);
    graficoFluxoCaixaMensal("graficoFluxoMensal", evolucao);

    // 2. Distribuição por categoria (Rosca)
    const dadosCat = this.vm.obterDadosPorCategoria(
      this.mesAtual,
      this.anoAtual,
      this.tipoGraficoCategoria,
      transacoes
    );
    const vazioCat = document.getElementById("empty-grafico-categoria");
    const wrapCat = document.getElementById("wrap-grafico-categoria");
    if (dadosCat.labels.length === 0) {
      if (vazioCat) vazioCat.classList.remove("d-none");
      if (wrapCat) wrapCat.classList.add("d-none");
    } else {
      if (vazioCat) vazioCat.classList.add("d-none");
      if (wrapCat) wrapCat.classList.remove("d-none");
      graficoRosca(
        "graficoCategoria",
        dadosCat,
        this.tipoGraficoCategoria === "R" ? "Receitas por Categoria" : "Despesas por Categoria"
      );
    }
    this.renderLegendaCategorias(dadosCat);

    // 3. Saldo diário acumulado no mês
    const fluxoDiario = this.vm.obterFluxoDiarioMes(this.mesAtual, this.anoAtual, transacoes);
    graficoSaldoDiario("graficoSaldoDiario", fluxoDiario);

    // 4. Ranking horizontal das maiores despesas do mês
    const topDespesas = this.vm.obterDadosPorCategoria(this.mesAtual, this.anoAtual, "D", transacoes);
    const vazioTop = document.getElementById("empty-grafico-top");
    const wrapTop = document.getElementById("wrap-grafico-top");
    if (topDespesas.labels.length === 0) {
      if (vazioTop) vazioTop.classList.remove("d-none");
      if (wrapTop) wrapTop.classList.add("d-none");
    } else {
      if (vazioTop) vazioTop.classList.add("d-none");
      if (wrapTop) wrapTop.classList.remove("d-none");
      graficoBarraHorizontalCategorias("graficoTopCategorias", {
        labels: topDespesas.labels.slice(0, 7),
        data: topDespesas.data.slice(0, 7)
      });
    }
  }

  async listarContasSelect(elementoId, opcoes = {}) {
    const contasVM = new ContasViewModel();
    const contas = await contasVM.obterContas();
    utils.popularSelect(contas, elementoId, opcoes);
  }

  async listarCategoria(elementoId, opcoes = {}) {
    const categoriaVM = new CategoriaViewModel();
    const categorias = await categoriaVM.obterCategoria("Financeiro");
    utils.popularSelect(categorias, elementoId, opcoes);
  }

  exportarCSV() {
    const lista = this.ultimaListaFiltrada || [];
    const csv = this.vm.gerarCSVTransacoes(lista);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `transacoes_${this.anoAtual}_${String(this.mesAtual + 1).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}