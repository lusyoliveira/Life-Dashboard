export class TiposView {
  constructor(vm, { onAlterado = null } = {}) {
    this.vm = vm;
    this.onAlterado = onAlterado;
  }

  async editarTipo(idTipo) {
    const tipo = await this.vm.obterTipoPorID(idTipo);
    const inputId = document.getElementById("input-id-tipos");
    const inputDesc = document.getElementById("descricao-tipos");
    const btnCancelar = document.getElementById("cancelar-tipo");

    if (tipo?.id && inputId && inputDesc) {
      inputId.value = tipo.id;
      inputDesc.value = tipo.Descricao;
      inputDesc.focus();
      if (btnCancelar) btnCancelar.classList.remove("d-none");
    }
  }

  resetarFormulario() {
    const inputId = document.getElementById("input-id-tipos");
    const inputDesc = document.getElementById("descricao-tipos");
    const botaoTipo = document.getElementById("adiciona-tipo");
    const btnCancelar = document.getElementById("cancelar-tipo");

    if (inputId) inputId.value = "";
    if (inputDesc) inputDesc.value = "";
    if (btnCancelar) btnCancelar.classList.add("d-none");

    const icone = botaoTipo?.querySelector("i");
    if (icone) icone.className = "bi bi-plus-lg";
    if (botaoTipo) botaoTipo.setAttribute("title", "Adicionar tipo");
  }

  async salvarTipo(tipo) {
    return this.vm.salvarTipo(tipo);
  }

  async renderCardTipos(elementoId, tipoGrupo = "Agenda") {
    const tipos = await this.vm.obterTipos(tipoGrupo);
    const elementoDestino = document.getElementById(elementoId);
    const botaoTipo = document.getElementById("adiciona-tipo");
    const iconeBotao = botaoTipo?.querySelector("i");

    if (!elementoDestino) return;
    elementoDestino.innerHTML = "";

    if (tipos.length === 0) {
      const vazio = document.createElement("li");
      vazio.className = "list-group-item bg-transparent text-body-secondary small text-center py-3 px-0 border-0";
      vazio.textContent = "Nenhum tipo cadastrado.";
      elementoDestino.appendChild(vazio);
      return;
    }

    tipos.forEach((tipo) => {
      const item = document.createElement("li");
      item.className = "list-group-item bg-transparent d-flex justify-content-between align-items-center px-0 py-2 border-bottom";

      const nome = document.createElement("span");
      nome.className = "text-truncate pe-2";
      nome.textContent = tipo.Descricao;

      const divBotoes = document.createElement("div");
      divBotoes.className = "d-flex gap-1 align-items-center flex-shrink-0";

      const btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1";
      btnEditar.type = "button";
      btnEditar.title = "Editar tipo";
      btnEditar.setAttribute("aria-label", `Editar tipo ${tipo.Descricao}`);
      btnEditar.onclick = async () => {
        await this.editarTipo(tipo.id);
        if (iconeBotao) iconeBotao.className = "bi bi-check-lg";
        if (botaoTipo) botaoTipo.setAttribute("title", "Salvar alteração");
      };

      const iconeEditar = document.createElement("i");
      iconeEditar.className = "bi bi-pencil";
      btnEditar.appendChild(iconeEditar);

      const btnExcluir = document.createElement("button");
      btnExcluir.className = "btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir";
      btnExcluir.type = "button";
      btnExcluir.title = "Excluir tipo";
      btnExcluir.setAttribute("aria-label", `Excluir tipo ${tipo.Descricao}`);
      btnExcluir.onclick = async () => {
        await this.vm.excluirTipo(tipo.id, tipoGrupo);
        await this.renderCardTipos(elementoId, tipoGrupo);
        if (typeof this.onAlterado === "function") {
          await this.onAlterado();
        }
      };

      const iconeExcluir = document.createElement("i");
      iconeExcluir.className = "bi bi-trash";
      btnExcluir.appendChild(iconeExcluir);

      divBotoes.appendChild(btnEditar);
      divBotoes.appendChild(btnExcluir);
      item.appendChild(nome);
      item.appendChild(divBotoes);
      elementoDestino.appendChild(item);
    });
  }
}