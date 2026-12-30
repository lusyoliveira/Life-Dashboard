import { abrirModalAcao } from "../../Utils/modal.js";
import {
    CORES_DISPONIVEIS,
    COR_PADRAO,
    ICONE_PADRAO,
    gerarSeletorCoresHTML,
    gerarSeletorIconesHTML,
    normalizarCor,
    normalizarIcone,
    renderEtiquetaComIconeHTML,
    renderIconeColoridoHTML,
    vincularSeletorIcones
} from "../../Utils/aparencia.js";
import {
    PRIORIDADES_TAREFA,
    avaliarPrazo,
    escaparHTML,
    formatarDataCurtaBR,
    obterClasseCorProgresso,
    obterInfoPrioridade
} from "./tarefasUI.js";

export class TarefasPaginaView {
    constructor(vm) {
        this.vm = vm;
        this.grupoSelecionado = "todas";
        this.filtroGrupoTermo = "";
        this.filtroTermo = "";
        this.filtroStatus = "todas";
        this.filtroPrioridade = "todas";
        this.ordenacao = "prioridade";
        this.feedbackTimeout = null;
    }

    async inicializar() {
        this.registrarEventosBase();
        await Promise.all([this.vm.obterGrupos(), this.vm.obterTarefas()]);
        this.atualizarResumoGlobal();
        this.renderGrupos();
        this.renderTarefas();
    }

    registrarEventosBase() {
        const btnNovoGrupo = document.getElementById("btn-novo-grupo-tarefa");
        const btnNovoGrupoAtalho = document.getElementById("btn-novo-grupo-atalho");
        const btnNovaTarefaModal = document.getElementById("btn-nova-tarefa-modal");
        const btnEditarGrupoAtual = document.getElementById("btn-editar-grupo-atual");
        const btnExcluirGrupoAtual = document.getElementById("btn-excluir-grupo-atual");
        const inputBuscaGrupo = document.getElementById("tarefas-busca-grupo");
        const inputBuscaTarefa = document.getElementById("tarefas-busca");
        const selectPrioridade = document.getElementById("tarefas-filtro-prioridade");
        const selectOrdenacao = document.getElementById("tarefas-ordenacao");
        const formRapida = document.getElementById("form-tarefa-rapida-pagina");
        const inputRapida = document.getElementById("input-tarefa-rapida-pagina");
        const listaGrupos = document.getElementById("tarefas-lista-grupos");
        const listaTarefas = document.getElementById("tarefas-lista-itens");

        const abrirCriacaoGrupo = () => this.abrirModalGrupo();
        btnNovoGrupo?.addEventListener("click", abrirCriacaoGrupo);
        btnNovoGrupoAtalho?.addEventListener("click", abrirCriacaoGrupo);

        btnNovaTarefaModal?.addEventListener("click", () => {
            const grupoInicial =
                this.grupoSelecionado !== "todas" && this.grupoSelecionado !== "sem-grupo"
                    ? Number(this.grupoSelecionado)
                    : null;
            this.abrirModalTarefa({ grupoId: grupoInicial });
        });

        btnEditarGrupoAtual?.addEventListener("click", () => {
            const grupo = this.obterGrupoAtualObj();
            if (grupo) this.abrirModalGrupo(grupo);
        });

        btnExcluirGrupoAtual?.addEventListener("click", () => {
            const grupo = this.obterGrupoAtualObj();
            if (grupo) this.confirmarExclusaoGrupo(grupo);
        });

        inputBuscaGrupo?.addEventListener("input", (e) => {
            this.filtroGrupoTermo = e.target.value;
            this.renderGrupos();
        });

        inputBuscaTarefa?.addEventListener("input", (e) => {
            this.filtroTermo = e.target.value;
            this.renderTarefas();
        });

        selectPrioridade?.addEventListener("change", (e) => {
            this.filtroPrioridade = e.target.value;
            this.renderTarefas();
        });

        selectOrdenacao?.addEventListener("change", (e) => {
            this.ordenacao = e.target.value;
            this.renderTarefas();
        });

        document.querySelectorAll("[data-filtro-status]").forEach((btn) => {
            btn.addEventListener("click", () => {
                this.filtroStatus = btn.dataset.filtroStatus || "todas";
                document.querySelectorAll("[data-filtro-status]").forEach((outro) => {
                    outro.classList.toggle("active", outro === btn);
                });
                this.renderTarefas();
            });
        });

        formRapida?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const titulo = inputRapida?.value.trim() || "";
            if (!titulo) {
                inputRapida?.focus();
                return;
            }

            const grupoId =
                this.grupoSelecionado !== "todas" && this.grupoSelecionado !== "sem-grupo"
                    ? Number(this.grupoSelecionado)
                    : null;

            try {
                await this.vm.salvarTarefa({
                    tarefa: titulo,
                    adicionado: new Date().toISOString(),
                    feito: false,
                    prioridade: "media",
                    progresso: 0,
                    grupoId
                });
                if (inputRapida) inputRapida.value = "";
                this.atualizarTudo();
                this.mostrarFeedback("Tarefa adicionada com sucesso.", "success");
            } catch (erro) {
                this.mostrarFeedback(erro?.message || "Erro ao adicionar tarefa.", "danger");
            }
        });

        listaGrupos?.addEventListener("click", (e) => {
            const btnAcao = e.target.closest("[data-acao-grupo]");
            if (btnAcao) {
                e.stopPropagation();
                const grupoId = btnAcao.dataset.grupoId;
                const grupo = this.vm.grupos.find((g) => String(g.id) === String(grupoId));
                if (!grupo) return;
                if (btnAcao.dataset.acaoGrupo === "editar") {
                    this.abrirModalGrupo(grupo);
                } else if (btnAcao.dataset.acaoGrupo === "excluir") {
                    this.confirmarExclusaoGrupo(grupo);
                }
                return;
            }

            const item = e.target.closest("[data-grupo-filtro]");
            if (!item) return;
            this.grupoSelecionado = item.dataset.grupoFiltro;
            this.renderGrupos();
            this.renderTarefas();
        });

        listaGrupos?.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            if (e.target.closest("[data-acao-grupo]")) return;
            const item = e.target.closest("[data-grupo-filtro]");
            if (!item) return;
            e.preventDefault();
            this.grupoSelecionado = item.dataset.grupoFiltro;
            this.renderGrupos();
            this.renderTarefas();
        });

        listaTarefas?.addEventListener("change", async (e) => {
            const check = e.target.closest("[data-check-tarefa-id]");
            if (!check) return;
            const id = check.dataset.checkTarefaId;
            const tarefa = this.vm.tarefas.find((t) => String(t.id) === String(id));
            if (!tarefa) return;

            try {
                await this.vm.marcarTarefa(tarefa, check.checked);
                this.atualizarTudo();
            } catch (erro) {
                check.checked = !check.checked;
                this.mostrarFeedback(erro?.message || "Erro ao atualizar tarefa.", "danger");
            }
        });

        listaTarefas?.addEventListener("click", (e) => {
            if (e.target.closest("[data-check-tarefa-id]")) return;

            const btnExcluir = e.target.closest("[data-excluir-tarefa-id]");
            if (btnExcluir) {
                e.stopPropagation();
                const id = btnExcluir.dataset.excluirTarefaId;
                const tarefa = this.vm.tarefas.find((t) => String(t.id) === String(id));
                if (tarefa) this.confirmarExclusaoTarefa(tarefa);
                return;
            }

            const corpo = e.target.closest("[data-abrir-tarefa-id]");
            if (!corpo) return;
            const id = corpo.dataset.abrirTarefaId;
            const tarefa = this.vm.tarefas.find((t) => String(t.id) === String(id));
            if (tarefa) this.abrirModalTarefa(tarefa);
        });

        listaTarefas?.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            const corpo = e.target.closest("[data-abrir-tarefa-id]");
            if (!corpo) return;
            e.preventDefault();
            const id = corpo.dataset.abrirTarefaId;
            const tarefa = this.vm.tarefas.find((t) => String(t.id) === String(id));
            if (tarefa) this.abrirModalTarefa(tarefa);
        });
    }

    obterGrupoAtualObj() {
        if (this.grupoSelecionado === "todas" || this.grupoSelecionado === "sem-grupo") {
            return null;
        }
        return this.vm.grupos.find((g) => String(g.id) === String(this.grupoSelecionado)) || null;
    }

    atualizarTudo() {
        this.atualizarResumoGlobal();
        this.renderGrupos();
        this.renderTarefas();
    }

    mostrarFeedback(mensagem, tipo = "success") {
        const container = document.getElementById("tarefas-feedback");
        if (!container) return;

        clearTimeout(this.feedbackTimeout);
        container.className = `alert alert-${tipo} alert-dismissible fade show py-2 px-3 small mb-3`;
        container.innerHTML = `
            <span>${escaparHTML(mensagem)}</span>
            <button type="button" class="btn-close py-2" aria-label="Fechar"></button>
        `;
        container.querySelector(".btn-close")?.addEventListener("click", () => {
            container.classList.add("d-none");
        });

        this.feedbackTimeout = setTimeout(() => {
            container.classList.add("d-none");
        }, 4000);
    }

    atualizarResumoGlobal() {
        const resumoEl = document.getElementById("tarefas-resumo-total");
        if (!resumoEl) return;

        const total = this.vm.tarefas.length;
        const pendentes = this.vm.tarefas.filter((t) => !t.feito).length;
        const concluidas = total - pendentes;
        const totalGrupos = this.vm.grupos.length;

        const partes = [
            `${total} ${total === 1 ? "tarefa" : "tarefas"}`,
            `${pendentes} ${pendentes === 1 ? "pendente" : "pendentes"}`
        ];
        if (concluidas > 0) {
            partes.push(`${concluidas} ${concluidas === 1 ? "concluída" : "concluídas"}`);
        }
        partes.push(`${totalGrupos} ${totalGrupos === 1 ? "grupo" : "grupos"}`);

        resumoEl.textContent = partes.join(" · ");
    }

    renderGrupos() {
        const container = document.getElementById("tarefas-lista-grupos");
        if (!container) return;

        const resumo = this.vm.obterResumoPorGrupo();
        const termo = this.filtroGrupoTermo.trim().toLowerCase();

        const gruposFiltrados = this.vm.grupos.filter(
            (g) => !termo || g.nome.toLowerCase().includes(termo)
        );

        const itensHTML = [];

        // Item virtual: Todas as tarefas
        if (!termo || "todas as tarefas".includes(termo)) {
            const ativo = this.grupoSelecionado === "todas";
            itensHTML.push(`
                <button
                    type="button"
                    class="tarefa-grupo-item ${ativo ? "ativo" : ""}"
                    data-grupo-filtro="todas"
                    role="option"
                    aria-selected="${ativo}"
                >
                    <span class="tarefa-grupo-icone text-body-secondary">
                        <i class="bi bi-inboxes"></i>
                    </span>
                    <span class="tarefa-grupo-texto">
                        <span class="tarefa-grupo-nome">Todas as tarefas</span>
                        <span class="tarefa-grupo-meta tabular-nums">
                            ${resumo.todas.pendentes} ${resumo.todas.pendentes === 1 ? "pendente" : "pendentes"} · ${resumo.todas.total} no total
                        </span>
                    </span>
                </button>
            `);
        }

        // Grupos criados pelo usuário
        gruposFiltrados.forEach((grupo) => {
            const stats = resumo.porGrupo.get(String(grupo.id)) || { total: 0, pendentes: 0, concluidas: 0 };
            const ativo = String(this.grupoSelecionado) === String(grupo.id);
            itensHTML.push(`
                <div
                    class="tarefa-grupo-item ${ativo ? "ativo" : ""}"
                    data-grupo-filtro="${escaparHTML(grupo.id)}"
                    role="option"
                    aria-selected="${ativo}"
                    tabindex="0"
                >
                    <span class="flex-shrink-0">${renderIconeColoridoHTML(grupo.icone, grupo.cor, { tamanho: "xs" })}</span>
                    <span class="tarefa-grupo-texto">
                        <span class="tarefa-grupo-nome">${escaparHTML(grupo.nome)}</span>
                        <span class="tarefa-grupo-meta tabular-nums">
                            ${stats.pendentes} ${stats.pendentes === 1 ? "pendente" : "pendentes"} · ${stats.total} no total
                        </span>
                    </span>
                    <span class="tarefa-grupo-acoes">
                        <button
                            type="button"
                            class="btn btn-sm btn-link text-body-secondary p-1"
                            data-acao-grupo="editar"
                            data-grupo-id="${escaparHTML(grupo.id)}"
                            title="Editar grupo"
                            aria-label="Editar grupo ${escaparHTML(grupo.nome)}"
                        >
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button
                            type="button"
                            class="btn btn-sm btn-link text-body-secondary p-1"
                            data-acao-grupo="excluir"
                            data-grupo-id="${escaparHTML(grupo.id)}"
                            title="Excluir grupo"
                            aria-label="Excluir grupo ${escaparHTML(grupo.nome)}"
                        >
                            <i class="bi bi-trash3"></i>
                        </button>
                    </span>
                </div>
            `);
        });

        // Item virtual: Sem grupo (exibido quando houver tarefas sem grupo)
        if (resumo.semGrupo.total > 0 && (!termo || "sem grupo".includes(termo))) {
            const ativo = this.grupoSelecionado === "sem-grupo";
            itensHTML.push(`
                <button
                    type="button"
                    class="tarefa-grupo-item ${ativo ? "ativo" : ""}"
                    data-grupo-filtro="sem-grupo"
                    role="option"
                    aria-selected="${ativo}"
                >
                    <span class="tarefa-grupo-icone text-body-secondary">
                        <i class="bi bi-inbox"></i>
                    </span>
                    <span class="tarefa-grupo-texto">
                        <span class="tarefa-grupo-nome">Sem grupo</span>
                        <span class="tarefa-grupo-meta tabular-nums">
                            ${resumo.semGrupo.pendentes} ${resumo.semGrupo.pendentes === 1 ? "pendente" : "pendentes"} · ${resumo.semGrupo.total} no total
                        </span>
                    </span>
                </button>
            `);
        }

        if (itensHTML.length === 0) {
            container.innerHTML = `
                <div class="text-center text-body-secondary p-4">
                    <p class="small mb-2">Nenhum grupo encontrado.</p>
                    <button type="button" class="btn btn-outline-secondary btn-sm" id="btn-empty-novo-grupo">
                        Criar grupo
                    </button>
                </div>
            `;
            container.querySelector("#btn-empty-novo-grupo")?.addEventListener("click", () => {
                this.abrirModalGrupo();
            });
            return;
        }

        container.innerHTML = itensHTML.join("");
    }

    renderTarefas() {
        const container = document.getElementById("tarefas-lista-itens");
        const tituloEl = document.getElementById("tarefas-grupo-atual-titulo");
        const corEl = document.getElementById("tarefas-grupo-atual-cor");
        const resumoEl = document.getElementById("tarefas-grupo-atual-resumo");
        const acoesEl = document.getElementById("tarefas-grupo-atual-acoes");
        const inputRapida = document.getElementById("input-tarefa-rapida-pagina");

        if (!container) return;

        // Cabeçalho do grupo ativo
        const grupoAtual = this.obterGrupoAtualObj();
        if (this.grupoSelecionado === "todas") {
            if (tituloEl) tituloEl.textContent = "Todas as tarefas";
            corEl?.classList.add("d-none");
            acoesEl?.classList.add("d-none");
            if (inputRapida) inputRapida.placeholder = "Adicionar nova tarefa...";
        } else if (this.grupoSelecionado === "sem-grupo") {
            if (tituloEl) tituloEl.textContent = "Sem grupo";
            corEl?.classList.add("d-none");
            acoesEl?.classList.add("d-none");
            if (inputRapida) inputRapida.placeholder = "Adicionar tarefa sem grupo...";
        } else if (grupoAtual) {
            if (tituloEl) tituloEl.textContent = grupoAtual.nome;
            if (corEl) {
                corEl.innerHTML = renderIconeColoridoHTML(grupoAtual.icone, grupoAtual.cor, { tamanho: "sm" });
                corEl.classList.remove("d-none");
            }
            acoesEl?.classList.remove("d-none");
            if (inputRapida) inputRapida.placeholder = `Adicionar nova tarefa em ${grupoAtual.nome}...`;
        } else {
            this.grupoSelecionado = "todas";
            this.renderGrupos();
            if (tituloEl) tituloEl.textContent = "Todas as tarefas";
            corEl?.classList.add("d-none");
            acoesEl?.classList.add("d-none");
        }

        const tarefasDoGrupo = this.vm.filtrarTarefas({
            grupoFiltro: this.grupoSelecionado,
            status: "todas",
            prioridade: "todas"
        });
        const pendentesGrupo = tarefasDoGrupo.filter((t) => !t.feito).length;
        const concluidasGrupo = tarefasDoGrupo.length - pendentesGrupo;
        const mediaProgresso =
            tarefasDoGrupo.length > 0
                ? Math.round(
                      tarefasDoGrupo.reduce((soma, t) => soma + (t.feito ? 100 : t.progresso), 0) /
                          tarefasDoGrupo.length
                  )
                : 0;

        if (resumoEl) {
            const partes = [
                `${pendentesGrupo} ${pendentesGrupo === 1 ? "pendente" : "pendentes"}`,
                `${concluidasGrupo} ${concluidasGrupo === 1 ? "concluída" : "concluídas"}`
            ];
            if (tarefasDoGrupo.length > 0) {
                partes.push(`${mediaProgresso}% progresso médio`);
            }
            resumoEl.textContent = partes.join(" · ");
        }

        const visiveis = this.vm.filtrarTarefas({
            grupoFiltro: this.grupoSelecionado,
            termo: this.filtroTermo,
            status: this.filtroStatus,
            prioridade: this.filtroPrioridade,
            ordenacao: this.ordenacao
        });

        if (visiveis.length === 0) {
            const temFiltros =
                this.filtroTermo.trim() !== "" ||
                this.filtroStatus !== "todas" ||
                this.filtroPrioridade !== "todas";

            container.innerHTML = `
                <div class="d-flex flex-column align-items-center justify-content-center text-center text-body-secondary p-5 h-100">
                    <i class="bi ${temFiltros ? "bi-search" : "bi-check2-square"} fs-2 mb-2 opacity-50"></i>
                    <p class="fw-semibold mb-1 text-body">
                        ${
                            temFiltros
                                ? "Nenhuma tarefa encontrada"
                                : "Nenhuma tarefa neste grupo"
                        }
                    </p>
                    <p class="small mb-3" style="max-width: 340px;">
                        ${
                            temFiltros
                                ? "Tente ajustar a busca ou os filtros de status e prioridade."
                                : "Use o campo acima para adicionar rapidamente ou abra o formulário completo com prioridade, prazo e progresso."
                        }
                    </p>
                    ${
                        !temFiltros
                            ? `<button type="button" class="btn btn-primary btn-sm" id="btn-empty-nova-tarefa">
                                   <i class="bi bi-plus-lg me-1"></i>Criar primeira tarefa
                               </button>`
                            : ""
                    }
                </div>
            `;
            container.querySelector("#btn-empty-nova-tarefa")?.addEventListener("click", () => {
                this.abrirModalTarefa({ grupoId: grupoAtual ? grupoAtual.id : null });
            });
            return;
        }

        container.innerHTML = visiveis
            .map((tarefa) => {
                const infoPrioridade = obterInfoPrioridade(tarefa.prioridade);
                const prazo = avaliarPrazo(tarefa.dataLimite, tarefa.feito);
                const progressoAtual = tarefa.feito ? 100 : tarefa.progresso;
                const corProgresso = obterClasseCorProgresso(progressoAtual, tarefa.feito);
                const nomeGrupo =
                    this.grupoSelecionado === "todas" ? this.vm.obterNomeGrupo(tarefa.grupoId) : "";

                const metaPartes = [];
                metaPartes.push(
                    `<span class="${infoPrioridade.classeTexto}">Prioridade ${escaparHTML(infoPrioridade.rotulo)}</span>`
                );
                if (prazo) {
                    metaPartes.push(
                        `<span class="${prazo.classeTexto} tabular-nums">${escaparHTML(prazo.texto)}</span>`
                    );
                }
                if (nomeGrupo) {
                    const grupoObj = this.vm.grupos.find((g) => String(g.id) === String(tarefa.grupoId));
                    if (grupoObj) {
                        metaPartes.push(
                            renderEtiquetaComIconeHTML(grupoObj, { tamanho: "xs" })
                        );
                    } else {
                        metaPartes.push(`<span>${escaparHTML(nomeGrupo)}</span>`);
                    }
                }
                metaPartes.push(`<span class="tabular-nums">${progressoAtual}%</span>`);

                return `
                    <div class="tarefa-row ${tarefa.feito ? "concluida" : ""}">
                        <div class="tarefa-row-check">
                            <input
                                type="checkbox"
                                class="form-check-input tarefa-checkbox"
                                data-check-tarefa-id="${escaparHTML(tarefa.id)}"
                                ${tarefa.feito ? "checked" : ""}
                                aria-label="Marcar ${escaparHTML(tarefa.tarefa)} como concluída"
                            >
                        </div>

                        <div
                            class="tarefa-row-corpo"
                            role="button"
                            tabindex="0"
                            data-abrir-tarefa-id="${escaparHTML(tarefa.id)}"
                            title="Clique para editar detalhes da tarefa"
                        >
                            <div class="tarefa-row-titulo ${tarefa.feito ? "text-decoration-line-through text-body-secondary" : ""}">
                                ${escaparHTML(tarefa.tarefa)}
                            </div>
                            <div class="tarefa-row-meta text-body-secondary">
                                ${metaPartes.join(' <span aria-hidden="true">·</span> ')}
                            </div>
                            <div class="progress tarefa-row-progress mt-2" role="progressbar" aria-label="Progresso da tarefa" aria-valuenow="${progressoAtual}" aria-valuemin="0" aria-valuemax="100">
                                <div class="progress-bar ${corProgresso}" style="width: ${progressoAtual}%;"></div>
                            </div>
                        </div>

                        <div class="tarefa-row-acoes">
                            <button
                                type="button"
                                class="btn btn-sm btn-link text-body-secondary p-1"
                                data-excluir-tarefa-id="${escaparHTML(tarefa.id)}"
                                title="Remover tarefa"
                                aria-label="Remover ${escaparHTML(tarefa.tarefa)}"
                            >
                                <i class="bi bi-trash3"></i>
                            </button>
                        </div>
                    </div>
                `;
            })
            .join("");
    }

    abrirModalGrupo(grupo = null) {
        const ehEdicao = Boolean(grupo && grupo.id);
        const corInicial = normalizarCor(grupo?.cor || CORES_DISPONIVEIS[0]?.valor || COR_PADRAO);
        const iconeInicial = normalizarIcone(grupo?.icone || ICONE_PADRAO);

        abrirModalAcao({
            titulo: ehEdicao ? "Editar grupo de tarefas" : "Novo grupo de tarefas",
            conteudoHTML: `
                <form id="formGrupoTarefa" class="row g-3" novalidate>
                    <div class="col-12">
                        <div class="d-flex align-items-center gap-3 p-2 rounded border bg-body-tertiary">
                            <span id="grupo-tarefa-preview" class="aparencia-icone-lg flex-shrink-0" style="color: ${escaparHTML(corInicial)}; background-color: ${escaparHTML(corInicial)}1a; border: 1px solid ${escaparHTML(corInicial)}40;">
                                <i class="bi ${escaparHTML(iconeInicial)}"></i>
                            </span>
                            <div class="min-w-0 flex-grow-1">
                                <label for="grupo-tarefa-nome" class="form-label small fw-semibold mb-1">Nome do grupo *</label>
                                <input
                                    type="text"
                                    class="form-control form-control-sm"
                                    id="grupo-tarefa-nome"
                                    value="${escaparHTML(grupo?.nome || "")}"
                                    placeholder="Ex.: Pessoal, Trabalho, Estudos, Casa..."
                                    maxlength="60"
                                    required
                                >
                            </div>
                        </div>
                    </div>
                    <div class="col-12">
                        <label class="form-label small fw-semibold mb-2">Cor</label>
                        <div class="d-flex flex-wrap gap-2" id="grupo-tarefa-cores">
                            ${gerarSeletorCoresHTML(corInicial, "corGrupoTarefa")}
                        </div>
                    </div>
                    <div class="col-12">
                        <label class="form-label small fw-semibold mb-2">Ícone</label>
                        <div class="d-flex flex-wrap gap-1" id="grupo-tarefa-icones">
                            ${gerarSeletorIconesHTML(iconeInicial, "iconeGrupoTarefa")}
                        </div>
                    </div>
                </form>
            `,
            textoConfirmar: ehEdicao ? "Salvar grupo" : "Criar grupo",
            onConfirmar: async () => {
                const inputNome = document.getElementById("grupo-tarefa-nome");
                const nome = inputNome?.value.trim() || "";
                if (!nome) {
                    inputNome?.focus();
                    inputNome?.classList.add("is-invalid");
                    return false;
                }

                const cor =
                    document.querySelector('input[name="corGrupoTarefa"]:checked')?.value ||
                    corInicial;
                const icone =
                    document.querySelector('input[name="iconeGrupoTarefa"]:checked')?.value ||
                    iconeInicial;

                try {
                    const salvo = await this.vm.salvarGrupo({
                        id: ehEdicao ? grupo.id : null,
                        nome,
                        tipo: ehEdicao ? (grupo?.tipo || "Tarefas") : "Tarefas",
                        cor,
                        icone
                    });
                    if (!ehEdicao && salvo?.id) {
                        this.grupoSelecionado = String(salvo.id);
                    }
                    this.atualizarTudo();
                    this.mostrarFeedback(
                        ehEdicao ? "Grupo atualizado." : "Grupo criado com sucesso.",
                        "success"
                    );
                } catch (erro) {
                    this.mostrarFeedback(erro?.message || "Não foi possível salvar o grupo.", "danger");
                    return false;
                }
            }
        });

        const previewEl = document.getElementById("grupo-tarefa-preview");
        const containerIcones = document.getElementById("grupo-tarefa-icones");
        const atualizarPreviewGrupo = () => {
            if (!previewEl) return;
            const iconeAtual = normalizarIcone(
                document.querySelector('input[name="iconeGrupoTarefa"]:checked')?.value || iconeInicial
            );
            const corAtual = normalizarCor(
                document.querySelector('input[name="corGrupoTarefa"]:checked')?.value || corInicial
            );
            previewEl.style.color = corAtual;
            previewEl.style.backgroundColor = `${corAtual}1a`;
            previewEl.style.borderColor = `${corAtual}40`;
            previewEl.innerHTML = `<i class="bi ${escaparHTML(iconeAtual)}"></i>`;
        };

        vincularSeletorIcones(containerIcones, "iconeGrupoTarefa");
        containerIcones?.addEventListener("change", atualizarPreviewGrupo);
        document.querySelectorAll('input[name="corGrupoTarefa"]').forEach((radio) => {
            radio.addEventListener("change", atualizarPreviewGrupo);
        });

        document.getElementById("formGrupoTarefa")?.addEventListener("submit", (e) => {
            e.preventDefault();
            document.getElementById("modalAcaoConfirmar")?.click();
        });

        setTimeout(() => document.getElementById("grupo-tarefa-nome")?.focus(), 180);
    }

    abrirModalTarefa(tarefa = {}) {
        const ehEdicao = tarefa.id !== null && tarefa.id !== undefined && tarefa.id !== "";
        const grupoAtualId =
            tarefa.grupoId !== null && tarefa.grupoId !== undefined && tarefa.grupoId !== ""
                ? String(tarefa.grupoId)
                : "";
        const prioridadeAtual = tarefa.prioridade || "media";
        const progressoAtual = tarefa.feito ? 100 : (Number(tarefa.progresso) || 0);
        const dataAdicionado = tarefa.adicionado ? formatarDataCurtaBR(tarefa.adicionado) : "";

        abrirModalAcao({
            titulo: ehEdicao ? "Detalhes da tarefa" : "Nova tarefa",
            conteudoHTML: `
                <form id="formTarefaDetalhe" class="row g-3" novalidate>
                    <div class="col-12">
                        <label for="detalhe-tarefa-titulo" class="form-label small fw-semibold mb-1">Tarefa *</label>
                        <input
                            type="text"
                            class="form-control"
                            id="detalhe-tarefa-titulo"
                            value="${escaparHTML(tarefa.tarefa || "")}"
                            placeholder="Descreva o que precisa ser feito..."
                            required
                        >
                    </div>

                    <div class="col-md-4">
                        <label for="detalhe-tarefa-grupo" class="form-label small fw-semibold mb-1">Grupo</label>
                        <div class="input-group">
                            <select class="form-select" id="detalhe-tarefa-grupo">
                                <option value="" ${grupoAtualId === "" ? "selected" : ""}>Sem grupo</option>
                                ${this.vm.grupos
                                    .map(
                                        (g) =>
                                            `<option value="${escaparHTML(g.id)}" ${
                                                String(g.id) === grupoAtualId ? "selected" : ""
                                            }>${escaparHTML(g.nome)}</option>`
                                    )
                                    .join("")}
                            </select>
                            <button type="button" class="btn btn-outline-secondary" id="btn-atalho-novo-grupo-modal" title="Novo grupo">
                                <i class="bi bi-plus-lg"></i>
                            </button>
                        </div>
                    </div>

                    <div class="col-md-4">
                        <label for="detalhe-tarefa-prioridade" class="form-label small fw-semibold mb-1">Prioridade</label>
                        <select class="form-select" id="detalhe-tarefa-prioridade">
                            ${PRIORIDADES_TAREFA.map(
                                (p) =>
                                    `<option value="${escaparHTML(p.valor)}" ${
                                        p.valor === prioridadeAtual ? "selected" : ""
                                    }>${escaparHTML(p.rotulo)}</option>`
                            ).join("")}
                        </select>
                    </div>

                    <div class="col-md-4">
                        <label for="detalhe-tarefa-data-limite" class="form-label small fw-semibold mb-1">Data limite</label>
                        <input
                            type="date"
                            class="form-control tabular-nums"
                            id="detalhe-tarefa-data-limite"
                            value="${escaparHTML(tarefa.dataLimite || "")}"
                        >
                    </div>

                    <div class="col-12">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <label for="detalhe-tarefa-progresso" class="form-label small fw-semibold mb-0">Progresso</label>
                            <span class="small fw-semibold tabular-nums" id="detalhe-tarefa-progresso-valor">${progressoAtual}%</span>
                        </div>
                        <input
                            type="range"
                            class="form-range"
                            id="detalhe-tarefa-progresso"
                            min="0"
                            max="100"
                            step="5"
                            value="${progressoAtual}"
                        >
                        <div class="d-flex justify-content-between small text-body-secondary tabular-nums">
                            <span>0%</span>
                            <span>25%</span>
                            <span>50%</span>
                            <span>75%</span>
                            <span>100%</span>
                        </div>
                    </div>

                    <div class="col-12">
                        <label for="detalhe-tarefa-notas" class="form-label small fw-semibold mb-1">Observações</label>
                        <textarea
                            class="form-control"
                            id="detalhe-tarefa-notas"
                            rows="3"
                            placeholder="Detalhes adicionais, links ou passos intermediários..."
                        >${escaparHTML(tarefa.notas || "")}</textarea>
                    </div>

                    <div class="col-12 d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top">
                        <div class="form-check mb-0">
                            <input
                                class="form-check-input"
                                type="checkbox"
                                id="detalhe-tarefa-feito"
                                ${tarefa.feito ? "checked" : ""}
                            >
                            <label class="form-check-label small" for="detalhe-tarefa-feito">
                                Tarefa concluída
                            </label>
                        </div>
                        ${
                            dataAdicionado
                                ? `<span class="small text-body-secondary tabular-nums">Adicionada em ${escaparHTML(dataAdicionado)}</span>`
                                : ""
                        }
                    </div>
                </form>
            `,
            textoConfirmar: ehEdicao ? "Salvar alterações" : "Criar tarefa",
            onConfirmar: async () => {
                const inputTitulo = document.getElementById("detalhe-tarefa-titulo");
                const titulo = inputTitulo?.value.trim() || "";
                if (!titulo) {
                    inputTitulo?.focus();
                    inputTitulo?.classList.add("is-invalid");
                    return false;
                }

                const grupoValor = document.getElementById("detalhe-tarefa-grupo")?.value || "";
                const prioridade = document.getElementById("detalhe-tarefa-prioridade")?.value || "media";
                const dataLimite = document.getElementById("detalhe-tarefa-data-limite")?.value || "";
                const progresso = Number(document.getElementById("detalhe-tarefa-progresso")?.value || 0);
                const notas = document.getElementById("detalhe-tarefa-notas")?.value || "";
                const feito = Boolean(document.getElementById("detalhe-tarefa-feito")?.checked);

                try {
                    await this.vm.salvarTarefa({
                        id: ehEdicao ? tarefa.id : null,
                        tarefa: titulo,
                        adicionado: tarefa.adicionado || new Date().toISOString(),
                        feito,
                        prioridade,
                        dataLimite,
                        progresso: feito ? 100 : progresso,
                        grupoId: grupoValor ? Number(grupoValor) : null,
                        notas
                    });
                    this.atualizarTudo();
                    this.mostrarFeedback(
                        ehEdicao ? "Tarefa atualizada com sucesso." : "Tarefa criada com sucesso.",
                        "success"
                    );
                } catch (erro) {
                    this.mostrarFeedback(erro?.message || "Não foi possível salvar a tarefa.", "danger");
                    return false;
                }
            }
        });

        const range = document.getElementById("detalhe-tarefa-progresso");
        const labelProgresso = document.getElementById("detalhe-tarefa-progresso-valor");
        const checkFeito = document.getElementById("detalhe-tarefa-feito");

        range?.addEventListener("input", () => {
            const valor = Number(range.value);
            if (labelProgresso) labelProgresso.textContent = `${valor}%`;
            if (checkFeito) {
                checkFeito.checked = valor >= 100;
            }
        });

        checkFeito?.addEventListener("change", () => {
            if (!range || !labelProgresso) return;
            if (checkFeito.checked) {
                range.value = "100";
                labelProgresso.textContent = "100%";
            } else if (Number(range.value) >= 100) {
                range.value = "0";
                labelProgresso.textContent = "0%";
            }
        });

        document.getElementById("btn-atalho-novo-grupo-modal")?.addEventListener("click", () => {
            this.abrirModalGrupo();
        });

        document.getElementById("formTarefaDetalhe")?.addEventListener("submit", (e) => {
            e.preventDefault();
            document.getElementById("modalAcaoConfirmar")?.click();
        });

        setTimeout(() => document.getElementById("detalhe-tarefa-titulo")?.focus(), 180);
    }

    confirmarExclusaoTarefa(tarefa) {
        abrirModalAcao({
            titulo: "Remover tarefa",
            conteudoHTML: `
                <p class="mb-0">Deseja realmente remover a tarefa <strong>${escaparHTML(tarefa.tarefa)}</strong>?</p>
            `,
            textoConfirmar: "Remover",
            classeBotao: "btn-danger",
            onConfirmar: async () => {
                await this.vm.excluirTarefa(tarefa.id);
                this.atualizarTudo();
                this.mostrarFeedback("Tarefa removida.", "success");
            }
        });
    }

    confirmarExclusaoGrupo(grupo) {
        const qtd = this.vm.tarefas.filter((t) => String(t.grupoId) === String(grupo.id)).length;
        abrirModalAcao({
            titulo: "Excluir grupo",
            conteudoHTML: `
                <p class="mb-2">Deseja excluir o grupo <strong>${escaparHTML(grupo.nome)}</strong>?</p>
                <p class="small text-body-secondary mb-0">
                    ${
                        qtd > 0
                            ? `${qtd} ${qtd === 1 ? "tarefa ficará" : "tarefas ficarão"} em "Sem grupo".`
                            : "Este grupo não possui tarefas vinculadas."
                    }
                </p>
            `,
            textoConfirmar: "Excluir grupo",
            classeBotao: "btn-danger",
            onConfirmar: async () => {
                await this.vm.excluirGrupo(grupo.id);
                if (String(this.grupoSelecionado) === String(grupo.id)) {
                    this.grupoSelecionado = "todas";
                }
                this.atualizarTudo();
                this.mostrarFeedback("Grupo excluído.", "success");
            }
        });
    }
}
