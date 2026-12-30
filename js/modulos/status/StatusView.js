import {
  COR_PADRAO,
  ICONE_PADRAO,
  criarElementoIconeColorido,
  normalizarCor,
  normalizarIcone,
  popularSelectIcones
} from "../../Utils/aparencia.js";

export class StatusView {
  constructor(vm, { onAlterado = null } = {}) {
    this.vm = vm;
    this.onAlterado = onAlterado;
  }

  async editarStatus(idStatus) {
    const status = await this.vm.obterStatusPorID(idStatus);
    const inputId = document.getElementById("input-id-status");
    const inputDesc = document.getElementById("descricao-status");
    const inputCor = document.getElementById("cor-status");
    const selectIcone = document.getElementById("icone-status");
    const btnCancelar = document.getElementById("cancelar-status");

    if (status?.id && inputId && inputDesc) {
      inputId.value = status.id;
      inputDesc.value = status.Descricao;
      if (inputCor) {
        inputCor.value = normalizarCor(status.Cor);
        inputCor.dispatchEvent(new Event("input"));
      }
      if (selectIcone) {
        if (selectIcone.options.length === 0) popularSelectIcones(selectIcone, status.Icone);
        selectIcone.value = normalizarIcone(status.Icone);
        selectIcone.dispatchEvent(new Event("change"));
      }
      inputDesc.focus();
      if (btnCancelar) btnCancelar.classList.remove("d-none");
    }
  }

  resetarFormulario() {
    const inputId = document.getElementById("input-id-status");
    const inputDesc = document.getElementById("descricao-status");
    const inputCor = document.getElementById("cor-status");
    const selectIcone = document.getElementById("icone-status");
    const botaoStatus = document.getElementById("adiciona-status");
    const btnCancelar = document.getElementById("cancelar-status");

    if (inputId) inputId.value = "";
    if (inputDesc) inputDesc.value = "";
    if (inputCor) {
      inputCor.value = COR_PADRAO;
      inputCor.dispatchEvent(new Event("input"));
    }
    if (selectIcone) {
      if (selectIcone.options.length === 0) popularSelectIcones(selectIcone, ICONE_PADRAO);
      selectIcone.value = ICONE_PADRAO;
      selectIcone.dispatchEvent(new Event("change"));
    }
    if (btnCancelar) btnCancelar.classList.add("d-none");

    const icone = botaoStatus?.querySelector("i");
    if (icone) icone.className = "bi bi-plus-lg";
    if (botaoStatus) botaoStatus.setAttribute("title", "Adicionar status");
  }

  async salvarStatus(status) {
    return this.vm.salvarStatus(status);
  }

  async renderCardStatus(elementoId, tipo = "Geral") {
    const listaStatus = await this.vm.obterStatus(tipo);
    const elementoDestino = document.getElementById(elementoId);
    const botaoStatus = document.getElementById("adiciona-status");
    const iconeBotao = botaoStatus?.querySelector("i");

    if (!elementoDestino) return;
    elementoDestino.innerHTML = "";

    if (listaStatus.length === 0) {
      const vazio = document.createElement("li");
      vazio.className = "list-group-item bg-transparent text-body-secondary small text-center py-3 px-0 border-0";
      vazio.textContent = "Nenhum status cadastrado.";
      elementoDestino.appendChild(vazio);
      return;
    }

    listaStatus.forEach((status) => {
      const item = document.createElement("li");
      item.className = "list-group-item bg-transparent d-flex justify-content-between align-items-center px-0 py-2 border-bottom";

      const info = document.createElement("div");
      info.className = "d-flex align-items-center gap-2 text-truncate pe-2";
      info.appendChild(criarElementoIconeColorido(status.Icone, status.Cor, { tamanho: "sm" }));

      const nome = document.createElement("span");
      nome.className = "text-truncate";
      nome.textContent = status.Descricao;
      info.appendChild(nome);

      const divBotoes = document.createElement("div");
      divBotoes.className = "d-flex gap-1 align-items-center flex-shrink-0";

      const btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1";
      btnEditar.type = "button";
      btnEditar.title = "Editar status";
      btnEditar.setAttribute("aria-label", `Editar status ${status.Descricao}`);
      btnEditar.onclick = async () => {
        await this.editarStatus(status.id);
        if (iconeBotao) iconeBotao.className = "bi bi-check-lg";
        if (botaoStatus) botaoStatus.setAttribute("title", "Salvar alteração");
      };

      const iconeEditar = document.createElement("i");
      iconeEditar.className = "bi bi-pencil";
      btnEditar.appendChild(iconeEditar);

      const btnExcluir = document.createElement("button");
      btnExcluir.className = "btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir";
      btnExcluir.type = "button";
      btnExcluir.title = "Excluir status";
      btnExcluir.setAttribute("aria-label", `Excluir status ${status.Descricao}`);
      btnExcluir.onclick = async () => {
        await this.vm.excluirStatus(status.id, tipo);
        await this.renderCardStatus(elementoId, tipo);
        if (typeof this.onAlterado === "function") {
          await this.onAlterado();
        }
      };

      const iconeExcluir = document.createElement("i");
      iconeExcluir.className = "bi bi-trash";
      btnExcluir.appendChild(iconeExcluir);

      divBotoes.appendChild(btnEditar);
      divBotoes.appendChild(btnExcluir);
      item.appendChild(info);
      item.appendChild(divBotoes);
      elementoDestino.appendChild(item);
    });
  }
}