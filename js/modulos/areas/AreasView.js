export class AreasView {
  constructor(vm, { onAlterado = null } = {}) {
    this.vm = vm;
    this.onAlterado = onAlterado;
  }

  async editarArea(idArea) {
    const area = await this.vm.obterAreaPorID(idArea);
    const inputId = document.getElementById("input-id-areas");
    const inputDesc = document.getElementById("descricao-areas");
    const btnCancelar = document.getElementById("cancelar-areas");

    if (area?.id && inputId && inputDesc) {
      inputId.value = area.id;
      inputDesc.value = area.Descricao;
      inputDesc.focus();
      if (btnCancelar) btnCancelar.classList.remove("d-none");
    }
  }

  resetarFormulario() {
    const inputId = document.getElementById("input-id-areas");
    const inputDesc = document.getElementById("descricao-areas");
    const botaoArea = document.getElementById("adiciona-areas");
    const btnCancelar = document.getElementById("cancelar-areas");

    if (inputId) inputId.value = "";
    if (inputDesc) inputDesc.value = "";
    if (btnCancelar) btnCancelar.classList.add("d-none");

    const icone = botaoArea?.querySelector("i");
    if (icone) icone.className = "bi bi-plus-lg";
    if (botaoArea) botaoArea.setAttribute("title", "Adicionar área");
  }

  async salvarArea(area) {
    return this.vm.salvarArea(area);
  }

  async renderCardAreas(elementoId) {
    const areas = await this.vm.obterArea();
    const elementoDestino = document.getElementById(elementoId);
    const botaoArea = document.getElementById("adiciona-areas");
    const iconeBotao = botaoArea?.querySelector("i");

    if (!elementoDestino) return;
    elementoDestino.innerHTML = "";

    if (areas.length === 0) {
      const vazio = document.createElement("li");
      vazio.className = "list-group-item bg-transparent text-body-secondary small text-center py-3 px-0 border-0";
      vazio.textContent = "Nenhuma área cadastrada.";
      elementoDestino.appendChild(vazio);
      return;
    }

    areas.forEach((area) => {
      const item = document.createElement("li");
      item.className = "list-group-item bg-transparent d-flex justify-content-between align-items-center px-0 py-2 border-bottom";

      const nome = document.createElement("span");
      nome.className = "text-truncate pe-2";
      nome.textContent = area.Descricao;

      const divBotoes = document.createElement("div");
      divBotoes.className = "d-flex gap-1 align-items-center flex-shrink-0";

      const btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1";
      btnEditar.type = "button";
      btnEditar.title = "Editar área";
      btnEditar.setAttribute("aria-label", `Editar área ${area.Descricao}`);
      btnEditar.onclick = async () => {
        await this.editarArea(area.id);
        if (iconeBotao) iconeBotao.className = "bi bi-check-lg";
        if (botaoArea) botaoArea.setAttribute("title", "Salvar alteração");
      };

      const iconeEditar = document.createElement("i");
      iconeEditar.className = "bi bi-pencil";
      btnEditar.appendChild(iconeEditar);

      const btnExcluir = document.createElement("button");
      btnExcluir.className = "btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir";
      btnExcluir.type = "button";
      btnExcluir.title = "Excluir área";
      btnExcluir.setAttribute("aria-label", `Excluir área ${area.Descricao}`);
      btnExcluir.onclick = async () => {
        await this.vm.excluirArea(area.id);
        await this.renderCardAreas(elementoId);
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