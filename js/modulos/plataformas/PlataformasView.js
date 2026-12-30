import {
  COR_PADRAO,
  ICONE_PADRAO,
  criarElementoIconeColorido,
  normalizarCor,
  normalizarIcone,
  popularSelectIcones
} from "../../Utils/aparencia.js";

export class PlataformasView {
  constructor(vm, { onAlterado = null } = {}) {
    this.vm = vm;
    this.onAlterado = onAlterado;
  }

  async editarPlataforma(idPlataforma) {
    const plataforma = await this.vm.obterPlataformaPorID(idPlataforma);
    const inputId = document.getElementById("input-id-plataformas");
    const inputDesc = document.getElementById("descricao-plataformas");
    const inputCor = document.getElementById("cor-plataformas");
    const selectIcone = document.getElementById("icone-plataformas");
    const btnCancelar = document.getElementById("cancelar-plataforma");

    if (plataforma?.id && inputId && inputDesc) {
      inputId.value = plataforma.id;
      inputDesc.value = plataforma.Descricao;
      if (inputCor) {
        inputCor.value = normalizarCor(plataforma.Cor);
        inputCor.dispatchEvent(new Event("input"));
      }
      if (selectIcone) {
        if (selectIcone.options.length === 0) popularSelectIcones(selectIcone, plataforma.Icone);
        selectIcone.value = normalizarIcone(plataforma.Icone);
        selectIcone.dispatchEvent(new Event("change"));
      }
      inputDesc.focus();
      if (btnCancelar) btnCancelar.classList.remove("d-none");
    }
  }

  resetarFormulario() {
    const inputId = document.getElementById("input-id-plataformas");
    const inputDesc = document.getElementById("descricao-plataformas");
    const inputCor = document.getElementById("cor-plataformas");
    const selectIcone = document.getElementById("icone-plataformas");
    const botaoPlataforma = document.getElementById("adiciona-plataforma");
    const btnCancelar = document.getElementById("cancelar-plataforma");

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

    const icone = botaoPlataforma?.querySelector("i");
    if (icone) icone.className = "bi bi-plus-lg";
    if (botaoPlataforma) botaoPlataforma.setAttribute("title", "Adicionar plataforma");
  }

  async salvarPlataforma(plataforma) {
    return this.vm.salvarPlataforma(plataforma);
  }

  async renderCardPlataformas(elementoId, tipo = "Cursos") {
    const plataformas = await this.vm.obterPlataforma(tipo);
    const elementoDestino = document.getElementById(elementoId);
    const botaoPlataforma = document.getElementById("adiciona-plataforma");
    const iconeBotao = botaoPlataforma?.querySelector("i");

    if (!elementoDestino) return;
    elementoDestino.innerHTML = "";

    if (plataformas.length === 0) {
      const vazio = document.createElement("li");
      vazio.className = "list-group-item bg-transparent text-body-secondary small text-center py-3 px-0 border-0";
      vazio.textContent = "Nenhuma plataforma cadastrada.";
      elementoDestino.appendChild(vazio);
      return;
    }

    plataformas.forEach((plataforma) => {
      const item = document.createElement("li");
      item.className = "list-group-item bg-transparent d-flex justify-content-between align-items-center px-0 py-2 border-bottom";

      const info = document.createElement("div");
      info.className = "d-flex align-items-center gap-2 text-truncate pe-2";
      info.appendChild(criarElementoIconeColorido(plataforma.Icone, plataforma.Cor, { tamanho: "sm" }));

      const nome = document.createElement("span");
      nome.className = "text-truncate";
      nome.textContent = plataforma.Descricao;
      info.appendChild(nome);

      const divBotoes = document.createElement("div");
      divBotoes.className = "d-flex gap-1 align-items-center flex-shrink-0";

      const btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1";
      btnEditar.type = "button";
      btnEditar.title = "Editar plataforma";
      btnEditar.setAttribute("aria-label", `Editar plataforma ${plataforma.Descricao}`);
      btnEditar.onclick = async () => {
        await this.editarPlataforma(plataforma.id);
        if (iconeBotao) iconeBotao.className = "bi bi-check-lg";
        if (botaoPlataforma) botaoPlataforma.setAttribute("title", "Salvar alteração");
      };

      const iconeEditar = document.createElement("i");
      iconeEditar.className = "bi bi-pencil";
      btnEditar.appendChild(iconeEditar);

      const btnExcluir = document.createElement("button");
      btnExcluir.className = "btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir";
      btnExcluir.type = "button";
      btnExcluir.title = "Excluir plataforma";
      btnExcluir.setAttribute("aria-label", `Excluir plataforma ${plataforma.Descricao}`);
      btnExcluir.onclick = async () => {
        await this.vm.excluirPlataforma(plataforma.id, tipo);
        await this.renderCardPlataformas(elementoId, tipo);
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