import {
    COR_PADRAO,
    ICONE_PADRAO,
    criarElementoIconeColorido,
    normalizarCor,
    normalizarIcone,
    popularSelectIcones
} from "../../Utils/aparencia.js";

export class GruposView {
    constructor(vm, { onAlterado = null } = {}) {
        this.vm = vm;
        this.onAlterado = onAlterado;
        this.tipoEditando = null;
    }

    async editarGrupo(idGrupo) {
        const grupo = await this.vm.obterGrupoPorID(idGrupo);
        const inputId = document.getElementById("input-id-grupos");
        const inputNome = document.getElementById("descricao-grupos");
        const inputCor = document.getElementById("cor-grupos");
        const selectIcone = document.getElementById("icone-grupos");
        const btnCancelar = document.getElementById("cancelar-grupo");

        if (grupo?.id && inputId && inputNome) {
            this.tipoEditando = grupo.Tipo || null;
            inputId.value = grupo.id;
            inputNome.value = grupo.Nome;
            if (inputCor) {
                inputCor.value = normalizarCor(grupo.Cor);
                inputCor.dispatchEvent(new Event("input"));
            }
            if (selectIcone) {
                if (selectIcone.options.length === 0) popularSelectIcones(selectIcone, grupo.Icone);
                selectIcone.value = normalizarIcone(grupo.Icone);
                selectIcone.dispatchEvent(new Event("change"));
            }
            inputNome.focus();
            if (btnCancelar) btnCancelar.classList.remove("d-none");
        }
    }

    resetarFormulario() {
        const inputId = document.getElementById("input-id-grupos");
        const inputNome = document.getElementById("descricao-grupos");
        const inputCor = document.getElementById("cor-grupos");
        const selectIcone = document.getElementById("icone-grupos");
        const botaoGrupo = document.getElementById("adiciona-grupo");
        const btnCancelar = document.getElementById("cancelar-grupo");

        this.tipoEditando = null;
        if (inputId) inputId.value = "";
        if (inputNome) inputNome.value = "";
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

        const icone = botaoGrupo?.querySelector("i");
        if (icone) icone.className = "bi bi-plus-lg";
        if (botaoGrupo) botaoGrupo.setAttribute("title", "Adicionar grupo");
    }

    async salvarGrupo(grupo, tipoFiltro = null) {
        const tipoPreservado = grupo.id && this.tipoEditando ? this.tipoEditando : (grupo.Tipo || grupo.tipo || tipoFiltro || "Agenda");
        return this.vm.salvarGrupo({ ...grupo, tipo: tipoPreservado }, tipoFiltro || grupo.tipo || "Agenda");
    }

    async renderCardGrupos(elementoId, tipo = "Agenda") {
        const grupos = await this.vm.obterGrupos(tipo);
        const elementoDestino = document.getElementById(elementoId);
        const botaoGrupo = document.getElementById("adiciona-grupo");
        const iconeBotao = botaoGrupo?.querySelector("i");

        if (!elementoDestino) return;
        elementoDestino.innerHTML = "";

        if (grupos.length === 0) {
            const vazio = document.createElement("li");
            vazio.className = "list-group-item bg-transparent text-body-secondary small text-center py-3 px-0 border-0";
            vazio.textContent = "Nenhum grupo cadastrado.";
            elementoDestino.appendChild(vazio);
            return;
        }

        grupos.forEach((grupo) => {
            const item = document.createElement("li");
            item.className = "list-group-item bg-transparent d-flex justify-content-between align-items-center px-0 py-2 border-bottom";

            const info = document.createElement("div");
            info.className = "d-flex align-items-center gap-2 text-truncate pe-2";
            info.appendChild(criarElementoIconeColorido(grupo.Icone, grupo.Cor, { tamanho: "sm" }));

            const nome = document.createElement("span");
            nome.className = "text-truncate";
            nome.textContent = grupo.Nome;
            info.appendChild(nome);

            const divBotoes = document.createElement("div");
            divBotoes.className = "d-flex gap-1 align-items-center flex-shrink-0";

            const btnEditar = document.createElement("button");
            btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1";
            btnEditar.type = "button";
            btnEditar.title = "Editar grupo";
            btnEditar.setAttribute("aria-label", `Editar grupo ${grupo.Nome}`);
            btnEditar.onclick = async () => {
                await this.editarGrupo(grupo.id);
                if (iconeBotao) iconeBotao.className = "bi bi-check-lg";
                if (botaoGrupo) botaoGrupo.setAttribute("title", "Salvar alteração");
            };

            const iconeEditar = document.createElement("i");
            iconeEditar.className = "bi bi-pencil";
            btnEditar.appendChild(iconeEditar);

            const btnExcluir = document.createElement("button");
            btnExcluir.className = "btn btn-sm btn-link text-body-secondary p-1 categoria-btn-excluir";
            btnExcluir.type = "button";
            btnExcluir.title = "Excluir grupo";
            btnExcluir.setAttribute("aria-label", `Excluir grupo ${grupo.Nome}`);
            btnExcluir.onclick = async () => {
                await this.vm.excluirGrupo(grupo.id, tipo);
                await this.renderCardGrupos(elementoId, tipo);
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
