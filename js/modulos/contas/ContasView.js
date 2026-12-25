import utils from "../../Utils/utils.js";
import { criarDataTable } from "../../componentes/tabelas/DataTable.js";
import { colunaAcoes } from "../../componentes/tabelas/colunasAcoes.js";
import { abrirModalAcao } from "../../Utils/modal.js";
import Contas from "./contasModel.js";

export class ContasView {
  constructor(vm, { onDadosAlterados = null } = {}) {
    this.vm = vm;
    this.onDadosAlterados = onDadosAlterados;
    this.eventosRegistrados = false;
    this.registrarEventosTabela();
  }

  registrarEventosTabela() {
    const tabela = document.getElementById("tabelaContas");
    if (!tabela || tabela.dataset.eventosContas === "1") return;
    tabela.dataset.eventosContas = "1";

    tabela.addEventListener("click", async (e) => {
      const btnEditar = e.target.closest(".btn-editar");
      const btnExcluir = e.target.closest(".btn-excluir");

      if (btnEditar) {
        await this.abrirModalEditarConta(btnEditar.dataset.id);
      }

      if (btnExcluir) {
        await this.abrirModalExcluirConta(btnExcluir.dataset.id);
      }
    });
  }

  async notificarAlteracao() {
    if (typeof this.onDadosAlterados === "function") {
      await this.onDadosAlterados();
    } else {
      await this.listarContas();
      if (document.getElementById("lista-contas")) {
        await this.renderContas("lista-contas");
      }
    }
  }

  async abrirModalExcluirConta(id) {
    abrirModalAcao({
      titulo: "Excluir conta",
      conteudoHTML: `<p class="mb-0">Deseja realmente excluir esta conta? As transações vinculadas serão mantidas no histórico.</p>`,
      textoConfirmar: "Excluir",
      classeBotao: "btn-danger",

      onConfirmar: async () => {
        await this.vm.excluirConta(id);
        await this.notificarAlteracao();
      }
    });
  }

  async abrirModalCriarConta() {
    abrirModalAcao({
      titulo: "Adicionar conta",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar",

      onConfirmar: async () => {
        const form = document.getElementById("formConta");

        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }

        await this.salvarFormularioConta(form);
        await this.notificarAlteracao();
      }
    });

    utils.limparFormulario("formConta", ["id-adicionar"]);
  }

  async abrirModalEditarConta(id) {
    const conta = await this.vm.obterContaPorID(id);
    if (!conta) return;

    abrirModalAcao({
      titulo: "Editar conta",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar alterações",

      onConfirmar: async () => {
        const form = document.getElementById("formConta");

        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }

        await this.salvarFormularioConta(form);
        await this.notificarAlteracao();
      }
    });

    document.getElementById("id-adicionar").value = conta.id;
    document.getElementById("agencia-adicionar").value = conta.Agencia;
    document.getElementById("conta-adicionar").value = conta.Conta;
    document.getElementById("banco-adicionar").value = conta.Banco;
    document.getElementById("descricao-adicionar").value = conta.Descricao;
    document.getElementById("tipo-adicionar").value = conta.Tipo;
    document.getElementById("saldo-adicionar").value = Number(conta.Saldo).toFixed(2).replace(".", ",");
  }

  async salvarFormularioConta(form) {
    const idInput = form.querySelector("#id-adicionar")?.value || null;
    const agencia = form.querySelector("#agencia-adicionar").value.trim();
    const conta = form.querySelector("#conta-adicionar").value.trim();
    const banco = form.querySelector("#banco-adicionar").value.trim();
    const descricao = form.querySelector("#descricao-adicionar").value.trim();
    const tipo = form.querySelector("#tipo-adicionar").value.trim();
    const saldo = utils.parseValorMonetario(form.querySelector("#saldo-adicionar").value);

    const contaModel = new Contas(
      idInput || null,
      agencia,
      conta,
      banco,
      descricao,
      tipo,
      saldo
    );
    await this.vm.salvarContas(contaModel);
  }

  async listarContas(transacoesPreCarregadas = null) {
    const tabela = document.getElementById("tabelaContas");
    if (!tabela) return;

    this.registrarEventosTabela();
    const dados = await this.vm.obterContasComSaldo(transacoesPreCarregadas);

    criarDataTable({
      tabelaId: "tabelaContas",
      dados,
      colunas: [
        {
          title: "Conta",
          data: "Descricao",
          render: (data, type, row) => {
            if (type !== "display") return `${data} ${row.Banco}`;
            return `
              <div class="fw-semibold">${utils.escaparHTML(data)}</div>
              <div class="small text-body-secondary">${utils.escaparHTML(row.Banco)} · ${utils.escaparHTML(row.Tipo)}</div>
            `;
          }
        },
        {
          title: "Agência / Número",
          data: "Conta",
          render: (data, type, row) => {
            const texto = `${row.Agencia || "-"} / ${data || "-"}`;
            return type === "display" ? `<span class="tabular-nums text-body-secondary">${utils.escaparHTML(texto)}</span>` : texto;
          }
        },
        {
          title: "Saldo Inicial",
          data: "SaldoInicial",
          className: "text-end",
          render: (data, type) => {
            if (type !== "display") return data;
            return `<span class="tabular-nums text-body-secondary">${utils.formatarMoeda(data)}</span>`;
          }
        },
        {
          title: "Saldo Atual",
          data: "SaldoAtual",
          className: "text-end",
          render: (data, type) => {
            if (type !== "display") return data;
            const classe = data < 0 ? "text-danger" : "text-success";
            return `<span class="tabular-nums fw-semibold ${classe}">${utils.formatarMoeda(data)}</span>`;
          }
        },
        colunaAcoes({ campoId: "id" })
      ],
      opcoes: {
        paging: dados.length > 6,
        searching: dados.length > 5,
        info: dados.length > 6
      }
    });
  }

  async renderContas(elementoDestinoId, transacoesPreCarregadas = null) {
    const elementoDestino = document.getElementById(elementoDestinoId);
    if (!elementoDestino) return;

    elementoDestino.innerHTML = "";
    const contas = await this.vm.obterContasComSaldo(transacoesPreCarregadas);

    if (contas.length === 0) {
      const vazio = document.createElement("li");
      vazio.className = "list-group-item text-body-secondary small text-center py-3";
      vazio.textContent = "Nenhuma conta cadastrada.";
      elementoDestino.appendChild(vazio);
      return;
    }

    for (const conta of contas) {
      const li = document.createElement("li");
      li.className = "list-group-item d-flex justify-content-between align-items-center gap-2";

      const info = document.createElement("div");
      info.className = "min-width-0";

      const nome = document.createElement("div");
      nome.className = "fw-medium text-truncate";
      nome.textContent = conta.Descricao;

      const meta = document.createElement("div");
      meta.className = "small text-body-secondary text-truncate";
      meta.textContent = `${conta.Banco} · ${conta.Tipo}`;

      info.appendChild(nome);
      info.appendChild(meta);

      const valor = document.createElement("span");
      const classeCor = conta.SaldoAtual < 0 ? "text-danger" : "text-body";
      valor.className = `tabular-nums fw-semibold text-nowrap ${classeCor}`;
      valor.textContent = utils.formatarMoeda(conta.SaldoAtual);

      li.appendChild(info);
      li.appendChild(valor);
      elementoDestino.appendChild(li);
    }
  }
}