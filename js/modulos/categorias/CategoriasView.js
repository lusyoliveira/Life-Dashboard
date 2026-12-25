export class CategoriasView {
  constructor(vm, { onAlterado = null } = {}) {
    this.vm = vm;
    this.onAlterado = onAlterado;
  }

  async editarCategoria(idCategoria) {
    const categoria = await this.vm.obterCategoriaPorID(idCategoria);
    const inputId = document.getElementById("input-id-categoria");
    const inputDesc = document.getElementById("descricao-categoria");
    const btnCancelar = document.getElementById("cancelar-categoria");

    if (categoria?.id && inputId && inputDesc) {
      inputId.value = idCategoria;
      inputDesc.value = categoria.Descricao;
      inputDesc.focus();
      if (btnCancelar) btnCancelar.classList.remove("d-none");
    }
  }

  resetarFormulario() {
    const inputId = document.getElementById("input-id-categoria");
    const inputDesc = document.getElementById("descricao-categoria");
    const botaoCategoria = document.getElementById("adiciona-categoria");
    const btnCancelar = document.getElementById("cancelar-categoria");

    if (inputId) inputId.value = "";
    if (inputDesc) inputDesc.value = "";
    if (btnCancelar) btnCancelar.classList.add("d-none");

    const icone = botaoCategoria?.querySelector("i");
    if (icone) {
      icone.className = "bi bi-plus-lg";
    }
    if (botaoCategoria) {
      botaoCategoria.setAttribute("title", "Adicionar Categoria");
    }
  }

  async salvarCategoria(categoria) {
    return this.vm.salvarCategoria(categoria);
  }

  async renderCardCategorias(elementoId, tipo) {
    const categorias = await this.vm.obterCategoria(tipo);
    const elementoDestino = document.getElementById(elementoId);
    const botaoCategoria = document.getElementById("adiciona-categoria");
    const iconeBotao = botaoCategoria?.querySelector("i");

    if (!elementoDestino) return;
    elementoDestino.innerHTML = "";

    if (categorias.length === 0) {
      const vazio = document.createElement("li");
      vazio.className = "list-group-item text-body-secondary small text-center py-3 px-0 border-0";
      vazio.textContent = "Nenhuma categoria cadastrada.";
      elementoDestino.appendChild(vazio);
      return;
    }

    categorias.forEach((categoria) => {
      const item = document.createElement("li");
      item.className = "list-group-item bg-transparent d-flex justify-content-between align-items-center px-0 py-2 border-bottom";

      const nome = document.createElement("span");
      nome.className = "text-truncate pe-2";
      nome.textContent = categoria.Descricao;

      const divBotoes = document.createElement("div");
      divBotoes.className = "d-flex gap-1 align-items-center flex-shrink-0";

      const btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1";
      btnEditar.type = "button";
      btnEditar.title = "Editar categoria";
      btnEditar.setAttribute("aria-label", `Editar categoria ${categoria.Descricao}`);
      btnEditar.onclick = async () => {
        await this.editarCategoria(categoria.id);
        if (iconeBotao) iconeBotao.className = "bi bi-check-lg";
        if (botaoCategoria) botaoCategoria.setAttribute("title", "Salvar alteração");
      };

      const iconeEditar = document.createElement("i");
      iconeEditar.className = "bi bi-pencil";
      btnEditar.appendChild(iconeEditar);

      const btnExcluir = document.createElement("button");
      btnExcluir.className = "btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir";
      btnExcluir.type = "button";
      btnExcluir.title = "Excluir categoria";
      btnExcluir.setAttribute("aria-label", `Excluir categoria ${categoria.Descricao}`);
      btnExcluir.onclick = async () => {
        await this.vm.excluirCategoria(categoria.id, tipo);
        await this.renderCardCategorias(elementoId, tipo);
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