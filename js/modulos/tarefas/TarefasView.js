import {
    avaliarPrazo,
    escaparHTML,
    formatarDataCurtaBR,
    obterInfoPrioridade
} from "./tarefasUI.js";
import { renderEtiquetaComIconeHTML } from "../../Utils/aparencia.js";

export class TarefasView {
    constructor(vm) {
        this.vm = vm;
    }

    async editarTarefa(idTarefa) {
        const tarefa = await this.vm.obterTarefaPorID(idTarefa);
        const inputId = document.getElementById("id-tarefa");
        const inputDescricao = document.getElementById("descricao-tarefa");
        const botaoTarefa = document.getElementById("adiciona-tarefa");
        const iconeBotao = botaoTarefa?.querySelector("i");

        if (tarefa && tarefa.id !== null && tarefa.id !== undefined) {
            if (inputId) inputId.value = tarefa.id;
            if (inputDescricao) {
                inputDescricao.value = tarefa.tarefa;
                inputDescricao.focus();
            }
            if (iconeBotao) iconeBotao.className = "bi bi-floppy-fill";
            botaoTarefa?.setAttribute("title", "Salvar Tarefa");
        }
    }

    async listarTarefas(elementoId) {
        const liTarefa = document.getElementById(elementoId);
        if (!liTarefa) return;

        const tarefas = await this.vm.obterTarefas();
        liTarefa.innerHTML = "";

        if (tarefas.length === 0) {
            const pMensagem = document.createElement("p");
            pMensagem.classList.add("mensagem-tarefa", "text-body-secondary", "small", "mb-0", "text-center", "py-2");
            pMensagem.textContent = "Não há tarefas pendentes.";
            liTarefa.appendChild(pMensagem);
            return;
        }

        const ordenadas = [...tarefas].sort((a, b) => {
            if (a.feito !== b.feito) return a.feito ? 1 : -1;
            const pA = obterInfoPrioridade(a.prioridade).ordem;
            const pB = obterInfoPrioridade(b.prioridade).ordem;
            if (pA !== pB) return pB - pA;
            if (a.dataLimite && b.dataLimite) return a.dataLimite.localeCompare(b.dataLimite);
            if (a.dataLimite) return -1;
            if (b.dataLimite) return 1;
            return 0;
        });

        ordenadas.forEach((tarefa) => {
            const item = document.createElement("div");
            item.className = "list-group-item d-flex flex-column gap-1 py-2 px-3";

            const linhaPrincipal = document.createElement("div");
            linhaPrincipal.className = "d-flex align-items-start gap-2";

            const checkTarefa = document.createElement("input");
            checkTarefa.className = "form-check-input flex-shrink-0 mt-1";
            checkTarefa.type = "checkbox";
            checkTarefa.checked = Boolean(tarefa.feito);
            checkTarefa.id = `home-tarefa-${tarefa.id}`;
            checkTarefa.setAttribute("aria-label", `Marcar ${tarefa.tarefa} como concluída`);

            checkTarefa.addEventListener("change", async () => {
                await this.vm.marcarTarefa(tarefa, checkTarefa.checked);
                await this.listarTarefas(elementoId);
            });

            const corpo = document.createElement("div");
            corpo.className = "flex-grow-1 min-w-0";

            const titulo = document.createElement("div");
            titulo.className = `fw-semibold small text-break ${tarefa.feito ? "text-decoration-line-through text-body-secondary" : ""}`;
            titulo.textContent = tarefa.tarefa;

            const metaPartes = [];
            if (tarefa.grupoNome) {
                metaPartes.push(
                    renderEtiquetaComIconeHTML(
                        { nome: tarefa.grupoNome, icone: tarefa.grupoIcone, cor: tarefa.grupoCor },
                        { tamanho: "xs" }
                    )
                );
            }
            const infoPrioridade = obterInfoPrioridade(tarefa.prioridade);
            if (tarefa.prioridade && tarefa.prioridade !== "media") {
                metaPartes.push(`<span class="${infoPrioridade.classeTexto}">${escaparHTML(infoPrioridade.rotulo)}</span>`);
            }
            const prazo = avaliarPrazo(tarefa.dataLimite, tarefa.feito);
            if (prazo) {
                metaPartes.push(`<span class="${prazo.classeTexto} tabular-nums">${escaparHTML(prazo.texto)}</span>`);
            }
            if (tarefa.progresso > 0 && tarefa.progresso < 100 && !tarefa.feito) {
                metaPartes.push(`<span class="tabular-nums">${tarefa.progresso}%</span>`);
            }
            if (metaPartes.length === 0) {
                const dataAdicionado = formatarDataCurtaBR(tarefa.adicionado);
                if (dataAdicionado) {
                    metaPartes.push(`<span class="tabular-nums">Adicionado em ${escaparHTML(dataAdicionado)}</span>`);
                }
            }

            const meta = document.createElement("div");
            meta.className = "text-body-secondary small";
            meta.style.fontSize = "0.75rem";
            meta.innerHTML = metaPartes.join(' <span aria-hidden="true">·</span> ');

            corpo.appendChild(titulo);
            corpo.appendChild(meta);

            const divBotoes = document.createElement("div");
            divBotoes.className = "d-flex align-items-center flex-shrink-0 gap-1";

            const btnEditar = document.createElement("button");
            btnEditar.className = "btn btn-sm btn-link text-body-secondary p-1";
            btnEditar.type = "button";
            btnEditar.title = "Editar tarefa";
            btnEditar.innerHTML = '<i class="bi bi-pencil-fill"></i>';
            btnEditar.addEventListener("click", async () => {
                await this.editarTarefa(tarefa.id);
            });

            const btnExcluir = document.createElement("button");
            btnExcluir.className = "btn btn-sm btn-link text-body-secondary p-1";
            btnExcluir.type = "button";
            btnExcluir.title = "Excluir tarefa";
            btnExcluir.innerHTML = '<i class="bi bi-trash"></i>';
            btnExcluir.addEventListener("click", async () => {
                await this.vm.excluirTarefa(tarefa.id);
                await this.listarTarefas(elementoId);
            });

            divBotoes.appendChild(btnEditar);
            divBotoes.appendChild(btnExcluir);

            linhaPrincipal.appendChild(checkTarefa);
            linhaPrincipal.appendChild(corpo);
            linhaPrincipal.appendChild(divBotoes);
            item.appendChild(linhaPrincipal);
            liTarefa.appendChild(item);
        });
    }
}