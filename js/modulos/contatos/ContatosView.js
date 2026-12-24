import Contato from "./contatoModel.js";
import {
    GRUPOS_CONTATO,
    aplicarFallbackImagensAvatar,
    calcularResumoAniversario,
    escaparHTML,
    gerarAvatarHTML,
    lerFotoComoDataURL,
    obterNomeCompleto,
    validarFotoUrl
} from "./contatosUI.js";
import {
    exportarContatos,
    parsearContatosArquivo
} from "./contatosPortabilidade.js";
import { abrirModalAcao } from "../../Utils/modal.js";

export class ContatosView {
    constructor(vm) {
        this.vm = vm;
        this.contatoSelecionadoId = null;
        this.modoCriacao = false;
        this.filtroTermo = "";
        this.filtroGrupo = "todos";
        this.somenteFavoritos = false;
        this.fotoEdicaoAtual = "";
        this.feedbackTimeout = null;
    }

    async inicializar() {
        this.popularFiltroGrupos();
        this.registrarEventosBase();
        await this.vm.obterContatos();

        const pendente = sessionStorage.getItem("contato_selecionado_id");
        if (pendente) {
            sessionStorage.removeItem("contato_selecionado_id");
            const existe = this.vm.contatos.find((c) => String(c.id) === String(pendente));
            if (existe) {
                this.contatoSelecionadoId = existe.id;
                this.modoCriacao = false;
            }
        }

        if (!this.contatoSelecionadoId && !this.modoCriacao && this.vm.contatos.length > 0) {
            this.contatoSelecionadoId = this.vm.contatos[0].id;
        }

        this.atualizarResumo();
        this.renderLista();
        this.renderDetalhe();
    }

    popularFiltroGrupos() {
        const select = document.getElementById("contatos-filtro-grupo");
        if (!select) return;

        select.innerHTML = `<option value="todos">Todos os grupos</option>`;
        GRUPOS_CONTATO.forEach((grupo) => {
            const option = document.createElement("option");
            option.value = grupo;
            option.textContent = grupo;
            select.appendChild(option);
        });
    }

    registrarEventosBase() {
        const inputBusca = document.getElementById("contatos-busca");
        const selectGrupo = document.getElementById("contatos-filtro-grupo");
        const btnFavoritos = document.getElementById("contatos-filtro-favoritos");
        const btnNovo = document.getElementById("btn-novo-contato");
        const btnImportar = document.getElementById("btn-importar-contatos");
        const btnExportar = document.getElementById("btn-exportar-contatos");
        const listaEl = document.getElementById("contatos-lista");

        inputBusca?.addEventListener("input", (e) => {
            this.filtroTermo = e.target.value;
            this.renderLista();
        });

        selectGrupo?.addEventListener("change", (e) => {
            this.filtroGrupo = e.target.value;
            this.renderLista();
        });

        btnFavoritos?.addEventListener("click", () => {
            this.somenteFavoritos = !this.somenteFavoritos;
            btnFavoritos.setAttribute("aria-pressed", String(this.somenteFavoritos));
            btnFavoritos.classList.toggle("active", this.somenteFavoritos);
            btnFavoritos.classList.toggle("btn-warning", this.somenteFavoritos);
            btnFavoritos.classList.toggle("btn-outline-secondary", !this.somenteFavoritos);
            const icone = btnFavoritos.querySelector("i");
            if (icone) {
                icone.className = this.somenteFavoritos ? "bi bi-star-fill me-1" : "bi bi-star me-1";
            }
            this.renderLista();
        });

        btnNovo?.addEventListener("click", () => {
            this.abrirNovoContato();
        });

        btnImportar?.addEventListener("click", () => {
            this.abrirModalImportar();
        });

        btnExportar?.addEventListener("click", () => {
            this.abrirModalExportar();
        });

        listaEl?.addEventListener("click", (e) => {
            const item = e.target.closest("[data-contato-id]");
            if (!item) return;

            const id = item.dataset.contatoId;
            this.selecionarContato(id);
        });
    }

    mostrarFeedback(mensagem, tipo = "success") {
        const container = document.getElementById("contatos-feedback");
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
        }, 4500);
    }

    atualizarResumo() {
        const resumo = document.getElementById("contatos-resumo-total");
        if (!resumo) return;

        const total = this.vm.contatos.length;
        const favoritos = this.vm.contatos.filter((c) => c.favorito).length;
        const comAniversario = this.vm.contatos.filter((c) => Boolean(c.dataNascimento)).length;

        const partes = [
            `${total} ${total === 1 ? "contato" : "contatos"}`
        ];
        if (favoritos > 0) partes.push(`${favoritos} ${favoritos === 1 ? "favorito" : "favoritos"}`);
        if (comAniversario > 0) partes.push(`${comAniversario} com aniversário no calendário`);

        resumo.textContent = partes.join(" · ");
    }

    obterContatosVisiveis() {
        return this.vm.filtrarContatos({
            termo: this.filtroTermo,
            grupo: this.filtroGrupo,
            somenteFavoritos: this.somenteFavoritos
        });
    }

    selecionarContato(id) {
        this.modoCriacao = false;
        this.contatoSelecionadoId = id;
        this.renderLista();
        this.renderDetalhe();
    }

    abrirNovoContato() {
        this.modoCriacao = true;
        this.contatoSelecionadoId = null;
        this.fotoEdicaoAtual = "";
        this.renderLista();
        this.renderDetalhe();
        document.getElementById("contato-nome")?.focus();
    }

    renderLista() {
        const listaEl = document.getElementById("contatos-lista");
        if (!listaEl) return;

        const filtrados = this.obterContatosVisiveis();

        if (filtrados.length === 0) {
            const semCadastros = this.vm.contatos.length === 0;
            listaEl.innerHTML = `
                <div class="contatos-lista-vazia text-center text-body-secondary p-4">
                    <i class="bi ${semCadastros ? "bi-person-lines-fill" : "bi-search"} fs-3 d-block mb-2 opacity-50"></i>
                    <p class="small mb-2">${
                        semCadastros
                            ? "Nenhum contato cadastrado ainda."
                            : "Nenhum contato encontrado com os filtros atuais."
                    }</p>
                    ${
                        semCadastros
                            ? `<button type="button" class="btn btn-primary btn-sm" id="btn-empty-novo-contato">Cadastrar primeiro contato</button>`
                            : ""
                    }
                </div>
            `;
            listaEl.querySelector("#btn-empty-novo-contato")?.addEventListener("click", () => {
                this.abrirNovoContato();
            });
            return;
        }

        listaEl.innerHTML = filtrados
            .map((contato) => {
                const selecionado =
                    !this.modoCriacao && String(contato.id) === String(this.contatoSelecionadoId);
                const nomeCompleto = escaparHTML(obterNomeCompleto(contato));
                const subtexto = [contato.telefone || contato.email, contato.grupo]
                    .filter(Boolean)
                    .map(escaparHTML)
                    .join(" · ");

                return `
                    <button
                        type="button"
                        class="contato-lista-item ${selecionado ? "ativo" : ""}"
                        data-contato-id="${escaparHTML(contato.id)}"
                        role="option"
                        aria-selected="${selecionado}"
                    >
                        ${gerarAvatarHTML(contato, { tamanho: 42, classeExtra: "flex-shrink-0" })}
                        <span class="contato-lista-texto">
                            <span class="contato-lista-nome">
                                ${nomeCompleto}
                                ${
                                    contato.favorito
                                        ? `<i class="bi bi-star-fill text-warning ms-1 small" title="Favorito"></i>`
                                        : ""
                                }
                            </span>
                            <span class="contato-lista-meta">${subtexto || "Sem telefone ou e-mail"}</span>
                        </span>
                    </button>
                `;
            })
            .join("");

        aplicarFallbackImagensAvatar(listaEl);
    }

    renderDetalhe() {
        const container = document.getElementById("contatos-detalhe");
        if (!container) return;

        let contato = null;
        if (this.modoCriacao) {
            contato = new Contato();
        } else if (this.contatoSelecionadoId !== null) {
            contato =
                this.vm.contatos.find((c) => String(c.id) === String(this.contatoSelecionadoId)) ||
                null;
        }

        if (!contato) {
            container.innerHTML = `
                <div class="contatos-detalhe-vazio d-flex flex-column align-items-center justify-content-center text-center p-5 h-100">
                    <div class="contato-avatar-placeholder mb-3">
                        <i class="bi bi-person-vcard fs-1 text-body-secondary"></i>
                    </div>
                    <h2 class="h5 fw-semibold mb-2">Selecione um contato</h2>
                    <p class="text-body-secondary small mb-4" style="max-width: 360px;">
                        Escolha uma pessoa na lista ao lado para visualizar e editar os dados, ou cadastre um novo contato.
                    </p>
                    <div class="d-flex flex-wrap justify-content-center gap-2">
                        <button type="button" class="btn btn-primary btn-sm" id="btn-detalhe-novo">
                            <i class="bi bi-person-plus me-1"></i>Novo contato
                        </button>
                        <button type="button" class="btn btn-outline-secondary btn-sm" id="btn-detalhe-importar">
                            <i class="bi bi-upload me-1"></i>Importar arquivo
                        </button>
                    </div>
                </div>
            `;
            container.querySelector("#btn-detalhe-novo")?.addEventListener("click", () => {
                this.abrirNovoContato();
            });
            container.querySelector("#btn-detalhe-importar")?.addEventListener("click", () => {
                this.abrirModalImportar();
            });
            return;
        }

        this.fotoEdicaoAtual = validarFotoUrl(contato.foto);
        const ehNovo = this.modoCriacao || !contato.id;
        const resumoAniv = calcularResumoAniversario(contato.dataNascimento);
        const nomeExibicao = ehNovo ? "Novo contato" : obterNomeCompleto(contato);
        const opcoesGrupo = GRUPOS_CONTATO.includes(contato.grupo)
            ? GRUPOS_CONTATO
            : [...GRUPOS_CONTATO, contato.grupo];

        const linksRapidos = !ehNovo
            ? [
                  contato.telefone
                      ? `<a href="tel:${escaparHTML(contato.telefone)}" class="btn btn-outline-secondary btn-sm text-nowrap"><i class="bi bi-telephone me-1"></i>Ligar</a>`
                      : "",
                  contato.email
                      ? `<a href="mailto:${escaparHTML(contato.email)}" class="btn btn-outline-secondary btn-sm text-nowrap"><i class="bi bi-envelope me-1"></i>E-mail</a>`
                      : ""
              ]
                  .filter(Boolean)
                  .join("")
            : "";

        container.innerHTML = `
            <form id="formContatoEdicao" class="contatos-form" novalidate>
                <div class="contatos-detalhe-header p-3 p-md-4 border-bottom">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div class="d-flex align-items-center gap-3 min-w-0">
                            <div class="contato-foto-editor position-relative flex-shrink-0" id="contato-foto-preview">
                                ${gerarAvatarHTML(
                                    { ...contato, foto: this.fotoEdicaoAtual },
                                    { tamanho: 78, classeExtra: "contato-avatar-grande" }
                                )}
                            </div>
                            <div class="min-w-0">
                                <h2 class="h4 fw-semibold mb-1 text-truncate" id="contato-titulo-exibicao">${escaparHTML(nomeExibicao)}</h2>
                                <div class="text-body-secondary small mb-2" id="contato-subtitulo-exibicao">
                                    ${
                                        ehNovo
                                            ? "Preencha os dados para adicionar à sua agenda de contatos."
                                            : escaparHTML(
                                                  [contato.cargo, contato.empresa, contato.grupo]
                                                      .filter(Boolean)
                                                      .join(" · ")
                                              ) || "Sem informações profissionais"
                                    }
                                </div>
                                <div class="d-flex flex-wrap align-items-center gap-2">
                                    <label class="btn btn-outline-secondary btn-sm mb-0 text-nowrap" for="contato-foto-input">
                                        <i class="bi bi-camera me-1"></i>${this.fotoEdicaoAtual ? "Trocar foto" : "Adicionar foto"}
                                    </label>
                                    <input type="file" id="contato-foto-input" accept="image/*" class="d-none">
                                    <button type="button" class="btn btn-outline-danger btn-sm text-nowrap ${this.fotoEdicaoAtual ? "" : "d-none"}" id="btn-remover-foto">
                                        <i class="bi bi-trash3 me-1"></i>Remover foto
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div class="d-flex flex-wrap align-items-center gap-2">
                            ${linksRapidos}
                            ${
                                !ehNovo
                                    ? `<button type="button" class="btn btn-outline-secondary btn-sm text-nowrap" id="btn-exportar-unico" title="Exportar este contato">
                                            <i class="bi bi-download me-1"></i>Exportar
                                       </button>`
                                    : ""
                            }
                            <button
                                type="button"
                                class="btn btn-sm text-nowrap ${contato.favorito ? "btn-warning" : "btn-outline-secondary"}"
                                id="btn-toggle-favorito"
                                aria-pressed="${contato.favorito}"
                                title="Marcar como favorito"
                            >
                                <i class="bi ${contato.favorito ? "bi-star-fill" : "bi-star"}"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="contatos-detalhe-body p-3 p-md-4">
                    <div class="row g-3">
                        <div class="col-12">
                            <h3 class="h6 fw-semibold text-body-secondary mb-0">Dados pessoais</h3>
                        </div>

                        <div class="col-md-5">
                            <label for="contato-nome" class="form-label small mb-1">Nome *</label>
                            <input type="text" class="form-control" id="contato-nome" value="${escaparHTML(contato.nome)}" placeholder="Ex.: Maria" required>
                        </div>

                        <div class="col-md-5">
                            <label for="contato-sobrenome" class="form-label small mb-1">Sobrenome</label>
                            <input type="text" class="form-control" id="contato-sobrenome" value="${escaparHTML(contato.sobrenome)}" placeholder="Ex.: Oliveira">
                        </div>

                        <div class="col-md-2">
                            <label for="contato-apelido" class="form-label small mb-1">Apelido</label>
                            <input type="text" class="form-control" id="contato-apelido" value="${escaparHTML(contato.apelido)}" placeholder="Opcional">
                        </div>

                        <div class="col-md-6">
                            <label for="contato-data-nascimento" class="form-label small mb-1">Data de nascimento</label>
                            <input type="date" class="form-control tabular-nums" id="contato-data-nascimento" value="${escaparHTML(contato.dataNascimento)}">
                            <div class="form-text small tabular-nums" id="contato-resumo-aniversario">
                                ${
                                    resumoAniv
                                        ? `Aparece todo ano no calendário em ${resumoAniv.dataFormatada.slice(0, 5)}${
                                              resumoAniv.idadeAtual !== null
                                                  ? ` · ${resumoAniv.idadeAtual} anos`
                                                  : ""
                                          } · Próximo: ${resumoAniv.textoProximo}`
                                        : "Quando preenchida, aparece automaticamente todo ano no calendário da Home."
                                }
                            </div>
                        </div>

                        <div class="col-md-6">
                            <label for="contato-grupo" class="form-label small mb-1">Grupo / Relação</label>
                            <select class="form-select" id="contato-grupo">
                                ${opcoesGrupo
                                    .map(
                                        (g) =>
                                            `<option value="${escaparHTML(g)}" ${
                                                g === contato.grupo ? "selected" : ""
                                            }>${escaparHTML(g)}</option>`
                                    )
                                    .join("")}
                            </select>
                        </div>

                        <div class="col-12 mt-4">
                            <h3 class="h6 fw-semibold text-body-secondary mb-0">Contato</h3>
                        </div>

                        <div class="col-md-4">
                            <label for="contato-telefone" class="form-label small mb-1">Telefone</label>
                            <input type="tel" class="form-control tabular-nums" id="contato-telefone" value="${escaparHTML(contato.telefone)}" placeholder="(11) 99999-0000">
                        </div>

                        <div class="col-md-4">
                            <label for="contato-telefone-secundario" class="form-label small mb-1">Telefone alternativo / WhatsApp</label>
                            <input type="tel" class="form-control tabular-nums" id="contato-telefone-secundario" value="${escaparHTML(contato.telefoneSecundario)}" placeholder="(11) 3333-0000">
                        </div>

                        <div class="col-md-4">
                            <label for="contato-email" class="form-label small mb-1">E-mail</label>
                            <input type="email" class="form-control" id="contato-email" value="${escaparHTML(contato.email)}" placeholder="nome@exemplo.com">
                        </div>

                        <div class="col-12 mt-4">
                            <h3 class="h6 fw-semibold text-body-secondary mb-0">Informações adicionais</h3>
                        </div>

                        <div class="col-md-6">
                            <label for="contato-empresa" class="form-label small mb-1">Empresa</label>
                            <input type="text" class="form-control" id="contato-empresa" value="${escaparHTML(contato.empresa)}" placeholder="Nome da empresa ou instituição">
                        </div>

                        <div class="col-md-6">
                            <label for="contato-cargo" class="form-label small mb-1">Cargo / Profissão</label>
                            <input type="text" class="form-control" id="contato-cargo" value="${escaparHTML(contato.cargo)}" placeholder="Ex.: Arquiteta">
                        </div>

                        <div class="col-md-7">
                            <label for="contato-endereco" class="form-label small mb-1">Endereço</label>
                            <input type="text" class="form-control" id="contato-endereco" value="${escaparHTML(contato.endereco)}" placeholder="Rua, número, complemento">
                        </div>

                        <div class="col-md-5">
                            <label for="contato-cidade" class="form-label small mb-1">Cidade / Estado</label>
                            <input type="text" class="form-control" id="contato-cidade" value="${escaparHTML(contato.cidade)}" placeholder="São Paulo - SP">
                        </div>

                        <div class="col-12">
                            <label for="contato-rede-social" class="form-label small mb-1">Site ou rede social</label>
                            <input type="text" class="form-control" id="contato-rede-social" value="${escaparHTML(contato.redeSocial)}" placeholder="https://linkedin.com/in/usuario ou @usuario">
                        </div>

                        <div class="col-12">
                            <label for="contato-notas" class="form-label small mb-1">Observações</label>
                            <textarea class="form-control" id="contato-notas" rows="3" placeholder="Preferências, lembretes, como vocês se conheceram...">${escaparHTML(contato.notas)}</textarea>
                        </div>
                    </div>
                </div>

                <div class="contatos-detalhe-footer p-3 p-md-4 border-top d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                        ${
                            !ehNovo
                                ? `<button type="button" class="btn btn-outline-danger btn-sm text-nowrap" id="btn-excluir-contato">
                                        <i class="bi bi-trash3 me-1"></i>Excluir contato
                                   </button>`
                                : ""
                        }
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <button type="button" class="btn btn-outline-secondary btn-sm text-nowrap" id="btn-cancelar-contato">
                            Cancelar
                        </button>
                        <button type="submit" class="btn btn-primary btn-sm text-nowrap" id="btn-salvar-contato">
                            <i class="bi bi-check-lg me-1"></i>${ehNovo ? "Cadastrar contato" : "Salvar alterações"}
                        </button>
                    </div>
                </div>
            </form>
        `;

        aplicarFallbackImagensAvatar(container);
        this.registrarEventosFormulario(contato, ehNovo);
    }

    registrarEventosFormulario(contato, ehNovo) {
        const form = document.getElementById("formContatoEdicao");
        const inputNome = document.getElementById("contato-nome");
        const inputSobrenome = document.getElementById("contato-sobrenome");
        const inputData = document.getElementById("contato-data-nascimento");
        const inputFoto = document.getElementById("contato-foto-input");
        const btnRemoverFoto = document.getElementById("btn-remover-foto");
        const btnFavorito = document.getElementById("btn-toggle-favorito");
        const btnCancelar = document.getElementById("btn-cancelar-contato");
        const btnExcluir = document.getElementById("btn-excluir-contato");
        const btnExportarUnico = document.getElementById("btn-exportar-unico");

        let favoritoAtual = Boolean(contato.favorito);

        const atualizarPreviewAvatar = () => {
            const preview = document.getElementById("contato-foto-preview");
            const tituloEl = document.getElementById("contato-titulo-exibicao");
            const rascunho = {
                nome: inputNome?.value || "",
                sobrenome: inputSobrenome?.value || "",
                foto: this.fotoEdicaoAtual
            };
            if (preview) {
                preview.innerHTML = gerarAvatarHTML(rascunho, {
                    tamanho: 78,
                    classeExtra: "contato-avatar-grande"
                });
                aplicarFallbackImagensAvatar(preview);
            }
            if (tituloEl) {
                const nome = [rascunho.nome, rascunho.sobrenome].filter(Boolean).join(" ").trim();
                tituloEl.textContent = nome || (ehNovo ? "Novo contato" : "Sem nome");
            }
        };

        inputNome?.addEventListener("input", atualizarPreviewAvatar);
        inputSobrenome?.addEventListener("input", atualizarPreviewAvatar);

        inputData?.addEventListener("change", () => {
            const resumoEl = document.getElementById("contato-resumo-aniversario");
            if (!resumoEl) return;
            const info = calcularResumoAniversario(inputData.value);
            resumoEl.textContent = info
                ? `Aparece todo ano no calendário em ${info.dataFormatada.slice(0, 5)}${
                      info.idadeAtual !== null ? ` · ${info.idadeAtual} anos` : ""
                  } · Próximo: ${info.textoProximo}`
                : "Quando preenchida, aparece automaticamente todo ano no calendário da Home.";
        });

        inputFoto?.addEventListener("change", async (e) => {
            const arquivo = e.target.files?.[0];
            if (!arquivo) return;
            try {
                this.fotoEdicaoAtual = await lerFotoComoDataURL(arquivo);
                atualizarPreviewAvatar();
                btnRemoverFoto?.classList.remove("d-none");
            } catch (erro) {
                this.mostrarFeedback(erro.message || "Falha ao carregar foto.", "danger");
            }
        });

        btnRemoverFoto?.addEventListener("click", () => {
            this.fotoEdicaoAtual = "";
            if (inputFoto) inputFoto.value = "";
            btnRemoverFoto.classList.add("d-none");
            atualizarPreviewAvatar();
        });

        btnFavorito?.addEventListener("click", () => {
            favoritoAtual = !favoritoAtual;
            btnFavorito.setAttribute("aria-pressed", String(favoritoAtual));
            btnFavorito.classList.toggle("btn-warning", favoritoAtual);
            btnFavorito.classList.toggle("btn-outline-secondary", !favoritoAtual);
            const icone = btnFavorito.querySelector("i");
            if (icone) {
                icone.className = favoritoAtual ? "bi bi-star-fill" : "bi bi-star";
            }
        });

        btnExportarUnico?.addEventListener("click", () => {
            this.abrirModalExportar(contato);
        });

        btnCancelar?.addEventListener("click", () => {
            if (ehNovo) {
                this.modoCriacao = false;
                this.contatoSelecionadoId = this.vm.contatos[0]?.id ?? null;
            }
            this.renderLista();
            this.renderDetalhe();
        });

        btnExcluir?.addEventListener("click", () => {
            abrirModalAcao({
                titulo: "Excluir contato",
                conteudoHTML: `
                    <p class="mb-2">Deseja realmente excluir <strong>${escaparHTML(obterNomeCompleto(contato))}</strong>?</p>
                    <p class="small text-body-secondary mb-0">Ele também será desvinculado de qualquer compromisso na agenda e deixará de aparecer no calendário.</p>
                `,
                textoConfirmar: "Excluir",
                classeBotao: "btn-danger",
                onConfirmar: async () => {
                    await this.vm.excluirContato(contato.id);
                    if (String(this.contatoSelecionadoId) === String(contato.id)) {
                        this.contatoSelecionadoId = this.vm.contatos[0]?.id ?? null;
                    }
                    this.atualizarResumo();
                    this.renderLista();
                    this.renderDetalhe();
                    this.mostrarFeedback("Contato excluído com sucesso.", "success");
                }
            });
        });

        form?.addEventListener("submit", async (e) => {
            e.preventDefault();

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            const dados = {
                id: ehNovo ? null : contato.id,
                nome: form.querySelector("#contato-nome").value,
                sobrenome: form.querySelector("#contato-sobrenome").value,
                apelido: form.querySelector("#contato-apelido").value,
                telefone: form.querySelector("#contato-telefone").value,
                telefoneSecundario: form.querySelector("#contato-telefone-secundario").value,
                email: form.querySelector("#contato-email").value,
                dataNascimento: form.querySelector("#contato-data-nascimento").value,
                foto: this.fotoEdicaoAtual,
                empresa: form.querySelector("#contato-empresa").value,
                cargo: form.querySelector("#contato-cargo").value,
                grupo: form.querySelector("#contato-grupo").value,
                endereco: form.querySelector("#contato-endereco").value,
                cidade: form.querySelector("#contato-cidade").value,
                redeSocial: form.querySelector("#contato-rede-social").value,
                notas: form.querySelector("#contato-notas").value,
                favorito: favoritoAtual
            };

            try {
                const salvo = await this.vm.salvarContato(dados);
                this.modoCriacao = false;
                this.contatoSelecionadoId = salvo.id;
                this.atualizarResumo();
                this.renderLista();
                this.renderDetalhe();
                this.mostrarFeedback(
                    ehNovo ? "Contato cadastrado com sucesso." : "Alterações salvas com sucesso.",
                    "success"
                );
            } catch (erro) {
                this.mostrarFeedback(
                    erro?.message
                        ? `Não foi possível salvar o contato: ${erro.message}`
                        : "Não foi possível salvar o contato.",
                    "danger"
                );
            }
        });
    }

    abrirModalExportar(contatoEspecifico = null) {
        const contatosTotais = this.vm.contatos;
        const contatoSelecionado =
            contatoEspecifico ||
            contatosTotais.find((c) => String(c.id) === String(this.contatoSelecionadoId)) ||
            null;

        if (contatosTotais.length === 0) {
            this.mostrarFeedback("Cadastre ao menos um contato antes de exportar.", "warning");
            return;
        }

        const escopoUnicoPadrao = Boolean(contatoEspecifico);

        abrirModalAcao({
            titulo: contatoEspecifico
                ? `Exportar ${obterNomeCompleto(contatoEspecifico)}`
                : "Exportar contatos",
            conteudoHTML: `
                <div class="row g-3">
                    <div class="col-12">
                        <label class="form-label fw-semibold small mb-2">Formato do arquivo</label>
                        <div class="d-grid gap-2">
                            <label class="border rounded-2 p-2 d-flex align-items-start gap-2 cursor-pointer">
                                <input class="form-check-input mt-1" type="radio" name="formatoExportacao" value="json" checked>
                                <span>
                                    <strong class="d-block small">JSON (.json)</strong>
                                    <small class="text-body-secondary">Backup completo e estruturado com todos os campos.</small>
                                </span>
                            </label>
                            <label class="border rounded-2 p-2 d-flex align-items-start gap-2 cursor-pointer">
                                <input class="form-check-input mt-1" type="radio" name="formatoExportacao" value="csv">
                                <span>
                                    <strong class="d-block small">CSV (.csv)</strong>
                                    <small class="text-body-secondary">Compatível com Excel e Planilhas (UTF-8).</small>
                                </span>
                            </label>
                            <label class="border rounded-2 p-2 d-flex align-items-start gap-2 cursor-pointer">
                                <input class="form-check-input mt-1" type="radio" name="formatoExportacao" value="vcf">
                                <span>
                                    <strong class="d-block small">vCard (.vcf)</strong>
                                    <small class="text-body-secondary">Padrão universal para celulares, Outlook e Google Contatos.</small>
                                </span>
                            </label>
                        </div>
                    </div>

                    ${
                        contatoSelecionado
                            ? `
                        <div class="col-12">
                            <label for="escopo-exportacao" class="form-label fw-semibold small mb-1">Contatos a exportar</label>
                            <select class="form-select form-select-sm" id="escopo-exportacao">
                                <option value="todos" ${!escopoUnicoPadrao ? "selected" : ""}>Todos os contatos (${contatosTotais.length})</option>
                                <option value="selecionado" ${escopoUnicoPadrao ? "selected" : ""}>Apenas ${escaparHTML(obterNomeCompleto(contatoSelecionado))}</option>
                            </select>
                        </div>
                    `
                            : ""
                    }

                    <div class="col-12">
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="exportar-incluir-foto" checked>
                            <label class="form-check-label small" for="exportar-incluir-foto">
                                Incluir foto do contato (quando exportado em JSON ou vCard)
                            </label>
                        </div>
                    </div>
                </div>
            `,
            textoConfirmar: "Baixar arquivo",
            onConfirmar: () => {
                const formato =
                    document.querySelector('input[name="formatoExportacao"]:checked')?.value ||
                    "json";
                const escopo =
                    document.getElementById("escopo-exportacao")?.value ||
                    (escopoUnicoPadrao ? "selecionado" : "todos");
                const incluirFoto = Boolean(
                    document.getElementById("exportar-incluir-foto")?.checked
                );

                const lista =
                    escopo === "selecionado" && contatoSelecionado
                        ? [contatoSelecionado]
                        : contatosTotais;

                const nomeBase =
                    escopo === "selecionado" && contatoSelecionado
                        ? obterNomeCompleto(contatoSelecionado)
                              .toLowerCase()
                              .normalize("NFD")
                              .replace(/[\u0300-\u036f]/g, "")
                              .replace(/[^a-z0-9]+/g, "-")
                              .replace(/^-|-$/g, "") || "contato"
                        : "contatos";

                exportarContatos(lista, formato, { nomeBase, incluirFoto });
                this.mostrarFeedback(
                    `Exportação concluída em .${formato} (${lista.length} ${
                        lista.length === 1 ? "contato" : "contatos"
                    }).`,
                    "success"
                );
            }
        });
    }

    abrirModalImportar() {
        let contatosParaImportar = [];

        abrirModalAcao({
            titulo: "Importar contatos",
            conteudoHTML: `
                <div class="row g-3">
                    <div class="col-md-5">
                        <label for="importar-formato" class="form-label fw-semibold small mb-1">Formato do arquivo</label>
                        <select class="form-select form-select-sm" id="importar-formato">
                            <option value="auto">Detectar automaticamente</option>
                            <option value="json">JSON (.json)</option>
                            <option value="csv">CSV (.csv)</option>
                            <option value="vcf">vCard (.vcf)</option>
                        </select>
                    </div>
                    <div class="col-md-7">
                        <label for="importar-arquivo" class="form-label fw-semibold small mb-1">Selecionar arquivo</label>
                        <input
                            class="form-control form-control-sm"
                            type="file"
                            id="importar-arquivo"
                            accept=".json,.csv,.vcf,.vcard,application/json,text/csv,text/vcard"
                        >
                    </div>

                    <div class="col-12">
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="importar-ignorar-duplicados" checked>
                            <label class="form-check-label small" for="importar-ignorar-duplicados">
                                Ignorar contatos duplicados (mesmo nome completo ou e-mail)
                            </label>
                        </div>
                    </div>

                    <div class="col-12" id="importar-preview-container">
                        <div class="border rounded-2 p-3 text-body-secondary small text-center">
                            Escolha um arquivo JSON, CSV ou vCard (.vcf) para visualizar antes de importar.
                        </div>
                    </div>
                </div>
            `,
            textoConfirmar: "Importar contatos",
            onConfirmar: async () => {
                if (contatosParaImportar.length === 0) {
                    const preview = document.getElementById("importar-preview-container");
                    if (preview) {
                        preview.innerHTML = `<div class="alert alert-warning small py-2 mb-0">Selecione um arquivo válido com ao menos um contato.</div>`;
                    }
                    return false;
                }

                const ignorarDuplicados = Boolean(
                    document.getElementById("importar-ignorar-duplicados")?.checked
                );

                try {
                    const resultado = await this.vm.importarContatos(contatosParaImportar, {
                        ignorarDuplicados
                    });

                    if (!this.contatoSelecionadoId && this.vm.contatos.length > 0) {
                        this.contatoSelecionadoId = this.vm.contatos[0].id;
                    }

                    this.atualizarResumo();
                    this.renderLista();
                    this.renderDetalhe();

                    const detalhes = [];
                    detalhes.push(
                        `${resultado.importados} ${
                            resultado.importados === 1 ? "contato importado" : "contatos importados"
                        }`
                    );
                    if (resultado.ignorados > 0) {
                        detalhes.push(
                            `${resultado.ignorados} ${
                                resultado.ignorados === 1 ? "ignorado" : "ignorados"
                            }`
                        );
                    }
                    if (resultado.falhas > 0) {
                        detalhes.push(
                            `${resultado.falhas} ${
                                resultado.falhas === 1 ? "falha" : "falhas"
                            }`
                        );
                        const primeiroErro = resultado.erros?.[0] ? ` (${resultado.erros[0]})` : "";
                        this.mostrarFeedback(
                            `${detalhes.join(" · ")}.${primeiroErro}`,
                            resultado.importados > 0 ? "warning" : "danger"
                        );
                    } else {
                        this.mostrarFeedback(`${detalhes.join(" · ")}.`, "success");
                    }
                } catch (erro) {
                    const preview = document.getElementById("importar-preview-container");
                    if (preview) {
                        preview.innerHTML = `<div class="alert alert-danger small py-2 mb-0">Erro ao importar: ${escaparHTML(erro.message)}</div>`;
                    }
                    return false;
                }
            }
        });

        const inputArquivo = document.getElementById("importar-arquivo");
        const selectFormato = document.getElementById("importar-formato");
        const previewContainer = document.getElementById("importar-preview-container");

        const processarSelecao = async () => {
            const arquivo = inputArquivo?.files?.[0];
            if (!arquivo || !previewContainer) {
                contatosParaImportar = [];
                return;
            }

            try {
                const texto = await arquivo.text();
                const { formato, contatos } = parsearContatosArquivo(
                    texto,
                    selectFormato?.value || "auto",
                    arquivo.name
                );

                contatosParaImportar = contatos;

                if (contatos.length === 0) {
                    previewContainer.innerHTML = `<div class="alert alert-warning small py-2 mb-0">Nenhum contato válido encontrado neste arquivo.</div>`;
                    return;
                }

                const amostra = contatos.slice(0, 5);
                const restante = contatos.length - amostra.length;

                previewContainer.innerHTML = `
                    <div class="border rounded-2 p-3">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <strong class="small">${contatos.length} ${
                                contatos.length === 1 ? "contato encontrado" : "contatos encontrados"
                            }</strong>
                            <span class="small text-body-secondary text-uppercase">${escaparHTML(formato)}</span>
                        </div>
                        <ul class="list-unstyled mb-0 d-grid gap-2">
                            ${amostra
                                .map(
                                    (c) => `
                                <li class="d-flex align-items-center gap-2 small">
                                    ${gerarAvatarHTML(c, { tamanho: 28, classeExtra: "flex-shrink-0" })}
                                    <span class="fw-medium">${escaparHTML(obterNomeCompleto(c))}</span>
                                    <span class="text-body-secondary text-truncate">${escaparHTML(c.email || c.telefone || "")}</span>
                                </li>
                            `
                                )
                                .join("")}
                        </ul>
                        ${
                            restante > 0
                                ? `<div class="small text-body-secondary mt-2">E mais ${restante} ${
                                      restante === 1 ? "contato" : "contatos"
                                  }...</div>`
                                : ""
                        }
                    </div>
                `;
                aplicarFallbackImagensAvatar(previewContainer);
            } catch (erro) {
                contatosParaImportar = [];
                previewContainer.innerHTML = `<div class="alert alert-danger small py-2 mb-0">${escaparHTML(
                    erro.message || "Não foi possível ler o arquivo selecionado."
                )}</div>`;
            }
        };

        inputArquivo?.addEventListener("change", processarSelecao);
        selectFormato?.addEventListener("change", processarSelecao);
    }
}
