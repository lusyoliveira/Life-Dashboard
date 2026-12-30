import { abrirModalAcao } from "../../Utils/modal.js";
import {
    COR_PADRAO,
    gerarSeletorCoresHTML,
    gerarSeletorIconesHTML,
    normalizarCor,
    normalizarIcone,
    renderEtiquetaComIconeHTML,
    renderIconeColoridoHTML,
    vincularSeletorIcones
} from "../../Utils/aparencia.js";
import { gerarSlug } from "./diarioModel.js";
import {
    calcularTempoLeitura,
    escaparHTML,
    extrairPartesDataCapa,
    formatarDataExtensoBR,
    formatarDataHoraBR,
    obterDataHojeISO,
    obterNomeMesAno,
    renderParagrafosHTML
} from "./diarioUI.js";

const POSTS_POR_PAGINA = 5;

export class DiarioPaginaView {
    constructor(vm) {
        this.vm = vm;
        this.filtroEtiqueta = "";
        this.filtroAno = null;
        this.filtroMes = null;
        this.filtroBusca = "";
        this.paginaAtual = 1;
        this.feedbackTimeout = null;
    }

    async inicializar() {
        this.registrarEventosBase();
        await this.vm.obterEntradas();

        const idParaAbrir = sessionStorage.getItem("diario_abrir_id");
        if (idParaAbrir) {
            sessionStorage.removeItem("diario_abrir_id");
        }

        this.renderTudo();

        if (idParaAbrir) {
            const entrada = this.vm.entradas.find((e) => String(e.id) === String(idParaAbrir));
            if (entrada) {
                this.focarOuAbrirEntrada(entrada);
            }
        }
    }

    registrarEventosBase() {
        const btnNovaTopo = document.getElementById("btn-diario-nova-entrada");
        const btnNovaSidebar = document.getElementById("btn-diario-nova-sidebar");
        const inputBusca = document.getElementById("diario-busca");
        const navEtiquetas = document.getElementById("diario-nav-etiquetas");
        const sidebarEtiquetas = document.getElementById("diario-sidebar-etiquetas");
        const sidebarArquivo = document.getElementById("diario-sidebar-arquivo");
        const btnLimparFiltro = document.getElementById("btn-diario-limpar-filtro");
        const paginaContainer = document.getElementById("diario-pagina-root");

        const abrirCriacao = () => this.abrirModalEntrada();
        btnNovaTopo?.addEventListener("click", abrirCriacao);
        btnNovaSidebar?.addEventListener("click", abrirCriacao);

        const btnGerenciarEtiquetas = document.getElementById("btn-diario-gerenciar-etiquetas");
        btnGerenciarEtiquetas?.addEventListener("click", () => this.abrirModalGerenciarEtiquetas());

        inputBusca?.addEventListener("input", (e) => {
            this.filtroBusca = e.target.value;
            this.paginaAtual = 1;
            this.renderTudo();
        });

        btnLimparFiltro?.addEventListener("click", () => {
            this.limparFiltros();
        });

        navEtiquetas?.addEventListener("click", (e) => {
            const link = e.target.closest("[data-diario-tag]");
            if (!link) return;
            e.preventDefault();
            this.selecionarEtiqueta(link.dataset.diarioTag || "");
        });

        sidebarEtiquetas?.addEventListener("click", (e) => {
            const link = e.target.closest("[data-diario-tag]");
            if (!link) return;
            e.preventDefault();
            this.selecionarEtiqueta(link.dataset.diarioTag || "");
        });

        sidebarArquivo?.addEventListener("click", (e) => {
            const link = e.target.closest("[data-diario-arquivo-ano]");
            if (!link) return;
            e.preventDefault();
            const ano = Number(link.dataset.diarioArquivoAno);
            const mes = Number(link.dataset.diarioArquivoMes);
            if (this.filtroAno === ano && this.filtroMes === mes) {
                this.filtroAno = null;
                this.filtroMes = null;
            } else {
                this.filtroAno = ano;
                this.filtroMes = mes;
            }
            this.paginaAtual = 1;
            this.renderTudo();
        });

        paginaContainer?.addEventListener("click", (e) => {
            const btnEditar = e.target.closest("[data-diario-editar]");
            if (btnEditar) {
                e.preventDefault();
                const entrada = this.vm.entradas.find(
                    (item) => String(item.id) === String(btnEditar.dataset.diarioEditar)
                );
                if (entrada) this.abrirModalEntrada(entrada);
                return;
            }

            const btnRemover = e.target.closest("[data-diario-remover]");
            if (btnRemover) {
                e.preventDefault();
                const entrada = this.vm.entradas.find(
                    (item) => String(item.id) === String(btnRemover.dataset.diarioRemover)
                );
                if (entrada) this.confirmarRemocao(entrada);
                return;
            }

            const btnLer = e.target.closest("[data-diario-ler]");
            if (btnLer) {
                e.preventDefault();
                const entrada = this.vm.entradas.find(
                    (item) => String(item.id) === String(btnLer.dataset.diarioLer)
                );
                if (entrada) this.focarOuAbrirEntrada(entrada);
                return;
            }

            const btnTagPost = e.target.closest("[data-diario-post-tag]");
            if (btnTagPost) {
                e.preventDefault();
                this.selecionarEtiqueta(btnTagPost.dataset.diarioPostTag || "");
                return;
            }

            const btnPagina = e.target.closest("[data-diario-pagina]");
            if (btnPagina) {
                e.preventDefault();
                if (btnPagina.classList.contains("disabled") || btnPagina.disabled) return;
                const novaPagina = Number(btnPagina.dataset.diarioPagina);
                if (Number.isFinite(novaPagina) && novaPagina >= 1) {
                    this.paginaAtual = novaPagina;
                    this.renderPosts();
                    document.getElementById("diario-secao-feed")?.scrollIntoView({ behavior: "smooth" });
                }
                return;
            }

            const btnPrimeira = e.target.closest("[data-diario-criar-vazio]");
            if (btnPrimeira) {
                e.preventDefault();
                this.abrirModalEntrada();
            }
        });
    }

    selecionarEtiqueta(slug) {
        const normalizado = slug ? gerarSlug(slug) : "";
        this.filtroEtiqueta = this.filtroEtiqueta === normalizado && normalizado !== "" ? "" : normalizado;
        this.paginaAtual = 1;
        this.renderTudo();
    }

    limparFiltros() {
        this.filtroEtiqueta = "";
        this.filtroAno = null;
        this.filtroMes = null;
        this.filtroBusca = "";
        this.paginaAtual = 1;
        const inputBusca = document.getElementById("diario-busca");
        if (inputBusca) inputBusca.value = "";
        this.renderTudo();
    }

    temFiltroAtivo() {
        return Boolean(this.filtroEtiqueta || (this.filtroAno && this.filtroMes) || this.filtroBusca.trim());
    }

    obterEntradasFiltradas() {
        return this.vm.filtrarEntradas({
            etiqueta: this.filtroEtiqueta,
            ano: this.filtroAno,
            mes: this.filtroMes,
            busca: this.filtroBusca
        });
    }

    renderTudo() {
        this.renderNavEtiquetas();
        this.renderDestaque();
        this.renderCardsSecundarios();
        this.renderResumoFiltro();
        this.renderPosts();
        this.renderSidebar();
    }

    renderNavEtiquetas() {
        const nav = document.getElementById("diario-nav-etiquetas");
        if (!nav) return;

        const linksTags = this.vm.etiquetas
            .slice(0, 10)
            .map((tag) => {
                const ativo = this.filtroEtiqueta === tag.slug;
                return `
                    <a
                        class="nav-item nav-link link-body-emphasis text-nowrap d-inline-flex align-items-center gap-1 ${ativo ? "active fw-semibold text-decoration-underline" : ""}"
                        href="#"
                        data-diario-tag="${escaparHTML(tag.slug)}"
                    >${renderEtiquetaComIconeHTML({ nome: tag.nome, cor: tag.cor || COR_PADRAO, icone: tag.icone || "bi-tag" }, { tamanho: "xs" })}</a>
                `;
            })
            .join("");

        nav.innerHTML = `
            <a
                class="nav-item nav-link link-body-emphasis text-nowrap ${!this.filtroEtiqueta ? "active fw-semibold text-decoration-underline" : ""}"
                href="#"
                data-diario-tag=""
            >Todas</a>
            ${linksTags}
        `;
    }

    renderDestaque() {
        const container = document.getElementById("diario-destaque");
        if (!container) return;

        const ultima = this.vm.obterUltimaEntrada();

        if (!ultima) {
            container.innerHTML = `
                <div class="p-4 p-md-5 mb-4 rounded text-body-emphasis bg-body-secondary blog-hero">
                    <div class="col-lg-8 px-0">
                        <h1 class="display-5 fst-italic blog-display-title">Seu diário pessoal começa aqui</h1>
                        <p class="lead my-3">
                            Registre acontecimentos, ideias e memórias com título, texto completo, data do ocorrido e etiquetas organizadas em formato de blog.
                        </p>
                        <button type="button" class="btn btn-primary" data-diario-criar-vazio>
                            <i class="bi bi-pencil-square me-1"></i>Escrever primeira entrada
                        </button>
                    </div>
                </div>
            `;
            return;
        }

        const dataOcorridoTexto = formatarDataExtensoBR(ultima.dataOcorrido);
        const leitura = calcularTempoLeitura(ultima.conteudo);
        const etiquetasHTML = (ultima.etiquetas || [])
            .map(
                (tag) => `
                    <a href="#" class="link-body-emphasis text-decoration-none blog-meta-link d-inline-flex align-items-center" data-diario-post-tag="${escaparHTML(tag.slug)}">
                        ${renderEtiquetaComIconeHTML(this.obterEtiquetaMeta(tag), { tamanho: "xs" })}
                    </a>
                `
            )
            .join('<span class="mx-2 text-body-secondary" aria-hidden="true">·</span>');

        container.innerHTML = `
            <div class="p-4 p-md-5 mb-4 rounded text-body-emphasis bg-body-secondary blog-hero">
                <div class="row g-4 align-items-end">
                    <div class="col-lg-9 px-0 px-md-2">
                        <p class="small text-body-secondary mb-2">
                            Última publicação
                            <span class="mx-1" aria-hidden="true">·</span>
                            ${escaparHTML(dataOcorridoTexto)}
                            <span class="mx-1" aria-hidden="true">·</span>
                            ${leitura.minutos} min de leitura
                        </p>
                        <h1 class="display-4 fst-italic blog-display-title mb-3">${escaparHTML(ultima.titulo)}</h1>
                        ${etiquetasHTML ? `<p class="small mb-3">${etiquetasHTML}</p>` : ""}
                        <p class="lead my-3 blog-hero-lead">${escaparHTML(ultima.resumo)}</p>
                        <div class="d-flex flex-wrap align-items-center gap-4 pt-1">
                            <a href="#" class="lead mb-0 text-body-emphasis fw-bold text-decoration-none border-bottom border-secondary-subtle pb-1" data-diario-ler="${escaparHTML(ultima.id)}">
                                Continuar lendo...
                            </a>
                            <div class="d-flex align-items-center gap-3 small">
                                <button type="button" class="btn btn-link btn-sm p-0 text-body-secondary text-decoration-none" data-diario-editar="${escaparHTML(ultima.id)}">
                                    <i class="bi bi-pencil me-1"></i>Editar
                                </button>
                                <button type="button" class="btn btn-link btn-sm p-0 text-danger text-decoration-none" data-diario-remover="${escaparHTML(ultima.id)}">
                                    <i class="bi bi-trash3 me-1"></i>Remover
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderCardsSecundarios() {
        const container = document.getElementById("diario-cards-secundarios");
        if (!container) return;

        if (this.temFiltroAtivo()) {
            container.innerHTML = "";
            container.classList.add("d-none");
            return;
        }

        const recentes = this.vm.entradas.slice(1, 3);
        if (recentes.length === 0) {
            container.innerHTML = "";
            container.classList.add("d-none");
            return;
        }

        container.classList.remove("d-none");
        container.innerHTML = recentes
            .map((entrada, idx) => {
                const primeiraTagObj = entrada.etiquetas?.[0] ? this.obterEtiquetaMeta(entrada.etiquetas[0]) : null;
                const primeiraTag = primeiraTagObj?.nome || "Diário";
                const slugTag = primeiraTagObj?.slug || "";
                const dataTexto = formatarDataExtensoBR(entrada.dataOcorrido);
                const partes = extrairPartesDataCapa(entrada.dataOcorrido);
                const classeCor = idx % 2 === 0 ? "text-primary-emphasis" : "text-success-emphasis";
                const resumo =
                    entrada.resumo.length > 135
                        ? `${entrada.resumo.slice(0, 135).trimEnd()}...`
                        : entrada.resumo;

                return `
                    <div class="col-md-6">
                        <div class="row g-0 border rounded overflow-hidden flex-md-row mb-4 shadow-sm h-md-250 position-relative blog-featured-card">
                            <div class="col p-4 d-flex flex-column position-static">
                                <div class="mb-2">
                                    ${
                                        slugTag
                                            ? `<a href="#" class="small fw-semibold text-decoration-none d-inline-flex align-items-center ${classeCor}" data-diario-post-tag="${escaparHTML(slugTag)}">${renderEtiquetaComIconeHTML(primeiraTagObj, { tamanho: "xs" })}</a>`
                                            : `<span class="small fw-semibold ${classeCor}">${escaparHTML(primeiraTag)}</span>`
                                    }
                                </div>
                                <h3 class="mb-1 h4 blog-serif-title">${escaparHTML(entrada.titulo)}</h3>
                                <div class="mb-2 small text-body-secondary">${escaparHTML(dataTexto)}</div>
                                <p class="card-text mb-auto small text-body-secondary blog-card-excerpt">${escaparHTML(resumo)}</p>
                                <a href="#" class="icon-link gap-1 icon-link-hover mt-3 small fw-semibold text-decoration-none" data-diario-ler="${escaparHTML(entrada.id)}">
                                    Continuar lendo
                                    <i class="bi bi-chevron-right"></i>
                                </a>
                            </div>
                            <div class="col-auto d-none d-lg-flex blog-card-thumb" aria-hidden="true">
                                <div class="blog-thumb-capa">
                                    <span class="blog-thumb-dia tabular-nums">${escaparHTML(partes.dia)}</span>
                                    <span class="blog-thumb-mes">${escaparHTML(partes.mes)}</span>
                                    <span class="blog-thumb-ano tabular-nums">${escaparHTML(partes.ano)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            })
            .join("");
    }

    renderResumoFiltro() {
        const barra = document.getElementById("diario-barra-filtro");
        const textoEl = document.getElementById("diario-filtro-texto");
        if (!barra || !textoEl) return;

        if (!this.temFiltroAtivo()) {
            barra.classList.add("d-none");
            return;
        }

        const partes = [];
        if (this.filtroEtiqueta) {
            const tagObj = this.vm.etiquetas.find((t) => t.slug === this.filtroEtiqueta);
            partes.push(`etiqueta "${tagObj ? tagObj.nome : this.filtroEtiqueta}"`);
        }
        if (this.filtroAno && this.filtroMes) {
            partes.push(`arquivo de ${obterNomeMesAno(this.filtroAno, this.filtroMes)}`);
        }
        if (this.filtroBusca.trim()) {
            partes.push(`busca "${this.filtroBusca.trim()}"`);
        }

        const total = this.obterEntradasFiltradas().length;
        textoEl.textContent = `Exibindo ${total} ${total === 1 ? "entrada" : "entradas"} para ${partes.join(" · ")}.`;
        barra.classList.remove("d-none");
    }

    renderPosts() {
        const tituloSecao = document.getElementById("diario-feed-titulo");
        const listaEl = document.getElementById("diario-lista-posts");
        const paginacaoEl = document.getElementById("diario-paginacao");
        if (!listaEl || !paginacaoEl) return;

        const filtradas = this.obterEntradasFiltradas();

        if (tituloSecao) {
            if (this.filtroEtiqueta) {
                const tagObj = this.vm.etiquetas.find((t) => t.slug === this.filtroEtiqueta);
                tituloSecao.textContent = `Etiqueta: ${tagObj ? tagObj.nome : this.filtroEtiqueta}`;
            } else if (this.filtroAno && this.filtroMes) {
                tituloSecao.textContent = `Arquivo: ${obterNomeMesAno(this.filtroAno, this.filtroMes)}`;
            } else if (this.filtroBusca.trim()) {
                tituloSecao.textContent = "Resultados da busca";
            } else {
                tituloSecao.textContent = "Publicações do Diário";
            }
        }

        if (filtradas.length === 0) {
            listaEl.innerHTML = `
                <div class="py-5 text-body-secondary">
                    <p class="mb-3">Nenhuma entrada encontrada para os filtros selecionados.</p>
                    ${
                        this.temFiltroAtivo()
                            ? `<button type="button" class="btn btn-outline-secondary btn-sm" id="btn-diario-resetar-vazio">Mostrar todas as entradas</button>`
                            : `<button type="button" class="btn btn-primary btn-sm" data-diario-criar-vazio><i class="bi bi-plus-lg me-1"></i>Nova entrada</button>`
                    }
                </div>
            `;
            listaEl.querySelector("#btn-diario-resetar-vazio")?.addEventListener("click", () => {
                this.limparFiltros();
            });
            paginacaoEl.innerHTML = "";
            return;
        }

        const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POSTS_POR_PAGINA));
        if (this.paginaAtual > totalPaginas) this.paginaAtual = totalPaginas;
        const inicio = (this.paginaAtual - 1) * POSTS_POR_PAGINA;
        const visiveis = filtradas.slice(inicio, inicio + POSTS_POR_PAGINA);

        listaEl.innerHTML = visiveis
            .map((entrada) => {
                const dataOcorrido = formatarDataExtensoBR(entrada.dataOcorrido);
                const dataCriacao = formatarDataHoraBR(entrada.dataCriacao);
                const leitura = calcularTempoLeitura(entrada.conteudo);
                const tagsHTML = (entrada.etiquetas || [])
                    .map(
                        (tag) => `
                            <a href="#" class="link-body-emphasis text-decoration-none blog-meta-link d-inline-flex align-items-center" data-diario-post-tag="${escaparHTML(tag.slug)}">
                                ${renderEtiquetaComIconeHTML(this.obterEtiquetaMeta(tag), { tamanho: "xs" })}
                            </a>
                        `
                    )
                    .join('<span class="mx-1 text-body-secondary" aria-hidden="true">·</span>');

                return `
                    <article class="blog-post pb-4 mb-5 border-bottom" id="diario-post-${escaparHTML(entrada.id)}">
                        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                            <h2 class="display-6 link-body-emphasis mb-0 blog-serif-title">${escaparHTML(entrada.titulo)}</h2>
                            <div class="d-flex align-items-center gap-2 flex-shrink-0">
                                <button type="button" class="btn btn-outline-secondary btn-sm text-nowrap" data-diario-editar="${escaparHTML(entrada.id)}">
                                    <i class="bi bi-pencil me-1"></i>Editar
                                </button>
                                <button type="button" class="btn btn-outline-danger btn-sm text-nowrap" data-diario-remover="${escaparHTML(entrada.id)}">
                                    <i class="bi bi-trash3 me-1"></i>Remover
                                </button>
                            </div>
                        </div>

                        <p class="blog-post-meta small text-body-secondary mb-3">
                            <span>Ocorrido em ${escaparHTML(dataOcorrido)}</span>
                            ${dataCriacao ? `<span class="mx-2" aria-hidden="true">·</span><span>Criado em ${escaparHTML(dataCriacao)}</span>` : ""}
                            <span class="mx-2" aria-hidden="true">·</span>
                            <span>${leitura.minutos} min de leitura</span>
                            ${tagsHTML ? `<span class="mx-2" aria-hidden="true">·</span>${tagsHTML}` : ""}
                        </p>

                        <div class="blog-post-body">
                            ${renderParagrafosHTML(entrada.conteudo)}
                        </div>
                    </article>
                `;
            })
            .join("");

        if (totalPaginas <= 1) {
            paginacaoEl.innerHTML = "";
            return;
        }

        const temMaisAntigas = this.paginaAtual < totalPaginas;
        const temMaisRecentes = this.paginaAtual > 1;

        paginacaoEl.innerHTML = `
            <a
                class="btn btn-outline-primary rounded-pill ${temMaisAntigas ? "" : "disabled"}"
                href="#"
                data-diario-pagina="${this.paginaAtual + 1}"
                ${temMaisAntigas ? "" : 'aria-disabled="true" tabindex="-1"'}
            >Mais antigas</a>
            <a
                class="btn btn-outline-secondary rounded-pill ${temMaisRecentes ? "" : "disabled"}"
                href="#"
                data-diario-pagina="${this.paginaAtual - 1}"
                ${temMaisRecentes ? "" : 'aria-disabled="true" tabindex="-1"'}
            >Mais recentes</a>
            <span class="ms-2 small text-body-secondary tabular-nums align-self-center">Página ${this.paginaAtual} de ${totalPaginas}</span>
        `;
    }

    renderSidebar() {
        const resumoEl = document.getElementById("diario-sidebar-resumo");
        const etiquetasEl = document.getElementById("diario-sidebar-etiquetas");
        const arquivoEl = document.getElementById("diario-sidebar-arquivo");

        if (resumoEl) {
            const totalPosts = this.vm.entradas.length;
            const totalTags = this.vm.etiquetas.length;
            resumoEl.innerHTML = `
                Um espaço pessoal em formato de blog para registrar acontecimentos, reflexões e memórias.
                <span class="d-block mt-2 text-body-secondary small tabular-nums">
                    ${totalPosts} ${totalPosts === 1 ? "entrada" : "entradas"} · ${totalTags} ${totalTags === 1 ? "etiqueta" : "etiquetas"}
                </span>
            `;
        }

        if (etiquetasEl) {
            const totalTodas = this.vm.entradas.length;
            if (this.vm.etiquetas.length === 0) {
                etiquetasEl.innerHTML = `
                    <li class="small text-body-secondary">Nenhuma etiqueta definida ainda.</li>
                `;
            } else {
                const itens = this.vm.etiquetas
                    .map((tag) => {
                        const ativo = this.filtroEtiqueta === tag.slug;
                        return `
                            <li class="py-1 border-bottom border-secondary-subtle">
                                <a
                                    href="#"
                                    class="d-flex justify-content-between align-items-center text-decoration-none link-body-emphasis ${ativo ? "fw-semibold text-primary-emphasis" : ""}"
                                    data-diario-tag="${escaparHTML(tag.slug)}"
                                >
                                    <span class="min-width-0 me-2">${renderEtiquetaComIconeHTML({ nome: tag.nome, cor: tag.cor || COR_PADRAO, icone: tag.icone || "bi-tag" }, { tamanho: "xs" })}</span>
                                    <span class="small text-body-secondary tabular-nums flex-shrink-0">${tag.quantidade}</span>
                                </a>
                            </li>
                        `;
                    })
                    .join("");

                etiquetasEl.innerHTML = `
                    <li class="py-1 border-bottom border-secondary-subtle">
                        <a
                            href="#"
                            class="d-flex justify-content-between align-items-center text-decoration-none link-body-emphasis ${!this.filtroEtiqueta ? "fw-semibold text-primary-emphasis" : ""}"
                            data-diario-tag=""
                        >
                            <span>Todas</span>
                            <span class="small text-body-secondary tabular-nums">${totalTodas}</span>
                        </a>
                    </li>
                    ${itens}
                `;
            }
        }

        if (arquivoEl) {
            if (this.vm.arquivo.length === 0) {
                arquivoEl.innerHTML = `
                    <li class="small text-body-secondary">Nenhum arquivo disponível.</li>
                `;
            } else {
                arquivoEl.innerHTML = this.vm.arquivo
                    .map((item) => {
                        const ativo = this.filtroAno === item.ano && this.filtroMes === item.mes;
                        return `
                            <li class="py-1 border-bottom border-secondary-subtle">
                                <a
                                    href="#"
                                    class="d-flex justify-content-between align-items-center text-decoration-none link-body-emphasis ${ativo ? "fw-semibold text-primary-emphasis" : ""}"
                                    data-diario-arquivo-ano="${item.ano}"
                                    data-diario-arquivo-mes="${item.mes}"
                                >
                                    <span>${escaparHTML(obterNomeMesAno(item.ano, item.mes))}</span>
                                    <span class="small text-body-secondary tabular-nums">${item.quantidade}</span>
                                </a>
                            </li>
                        `;
                    })
                    .join("");
            }
        }
    }

    focarOuAbrirEntrada(entrada) {
        const filtradas = this.obterEntradasFiltradas();
        const indice = filtradas.findIndex((item) => String(item.id) === String(entrada.id));

        if (indice !== -1) {
            const paginaAlvo = Math.floor(indice / POSTS_POR_PAGINA) + 1;
            if (paginaAlvo !== this.paginaAtual) {
                this.paginaAtual = paginaAlvo;
                this.renderPosts();
            }
            const article = document.getElementById(`diario-post-${entrada.id}`);
            if (article) {
                article.scrollIntoView({ behavior: "smooth", block: "start" });
                article.classList.add("diario-post-destaque");
                setTimeout(() => article.classList.remove("diario-post-destaque"), 1600);
                return;
            }
        }

        // Caso o post não esteja no filtro atual, limpa filtros e rola até ele
        this.limparFiltros();
        const indiceGeral = this.vm.entradas.findIndex((item) => String(item.id) === String(entrada.id));
        if (indiceGeral !== -1) {
            this.paginaAtual = Math.floor(indiceGeral / POSTS_POR_PAGINA) + 1;
            this.renderPosts();
            const article = document.getElementById(`diario-post-${entrada.id}`);
            if (article) {
                article.scrollIntoView({ behavior: "smooth", block: "start" });
                article.classList.add("diario-post-destaque");
                setTimeout(() => article.classList.remove("diario-post-destaque"), 1600);
            }
        }
    }

    abrirModalEntrada(entrada = null) {
        const ehEdicao = Boolean(entrada && entrada.id !== null && entrada.id !== undefined);
        const etiquetasSelecionadas = ehEdicao
            ? (entrada.etiquetas || []).map((t) => ({ nome: t.nome, slug: t.slug || gerarSlug(t.nome) }))
            : [];
        const dataOcorridoInicial = ehEdicao ? entrada.dataOcorrido : obterDataHojeISO();
        const dataCriacaoInfo = ehEdicao && entrada.dataCriacao
            ? formatarDataHoraBR(entrada.dataCriacao)
            : "Será registrada automaticamente ao salvar.";

        const sugestoesTags = this.vm.etiquetas.map((t) => t.nome);

        const conteudoHTML = `
            <form id="form-diario-modal" novalidate>
                <div class="mb-3">
                    <label for="diario-input-titulo" class="form-label fw-medium">Título <span class="text-danger">*</span></label>
                    <input
                        type="text"
                        class="form-control"
                        id="diario-input-titulo"
                        maxlength="255"
                        value="${escaparHTML(ehEdicao ? entrada.titulo : "")}"
                        placeholder="Ex.: Um domingo tranquilo e boas ideias..."
                        required
                    >
                </div>

                <div class="row g-3 mb-3">
                    <div class="col-md-5">
                        <label for="diario-input-data" class="form-label fw-medium">Data do ocorrido <span class="text-danger">*</span></label>
                        <input
                            type="date"
                            class="form-control"
                            id="diario-input-data"
                            value="${escaparHTML(dataOcorridoInicial)}"
                            required
                        >
                    </div>
                    <div class="col-md-7">
                        <label class="form-label fw-medium text-body-secondary">Data de criação do registro</label>
                        <div class="form-control-plaintext small text-body-secondary py-2">
                            ${escaparHTML(dataCriacaoInfo)}
                        </div>
                    </div>
                </div>

                <div class="mb-3">
                    <label for="diario-input-etiqueta" class="form-label fw-medium">Etiquetas</label>
                    <div class="input-group input-group-sm mb-2">
                        <input
                            type="text"
                            class="form-control"
                            id="diario-input-etiqueta"
                            placeholder="Digite uma etiqueta e pressione Enter (ex.: Viagem, Reflexões)..."
                        >
                        <button type="button" class="btn btn-outline-secondary" id="btn-diario-add-etiqueta">
                            <i class="bi bi-plus-lg me-1"></i>Adicionar
                        </button>
                    </div>
                    <div class="d-flex flex-wrap gap-2 mb-2" id="diario-etiquetas-selecionadas"></div>
                    ${
                        sugestoesTags.length > 0
                            ? `
                                <div class="small text-body-secondary mb-1">Etiquetas existentes:</div>
                                <div class="d-flex flex-wrap gap-1" id="diario-etiquetas-sugestoes"></div>
                            `
                            : ""
                    }
                </div>

                <div class="mb-2">
                    <div class="d-flex justify-content-between align-items-baseline mb-1">
                        <label for="diario-input-conteudo" class="form-label fw-medium mb-0">Texto do diário <span class="text-danger">*</span></label>
                        <span class="small text-body-secondary tabular-nums" id="diario-contador-texto">0 palavras</span>
                    </div>
                    <textarea
                        class="form-control diario-textarea"
                        id="diario-input-conteudo"
                        rows="10"
                        placeholder="Escreva livremente sobre o que aconteceu. Use linhas em branco para separar parágrafos..."
                        required
                    >${escaparHTML(ehEdicao ? entrada.conteudo : "")}</textarea>
                </div>

                <div class="alert alert-danger py-2 px-3 small d-none mb-0 mt-3" id="diario-form-erro" role="alert"></div>
            </form>
        `;

        abrirModalAcao({
            titulo: ehEdicao ? "Editar entrada do diário" : "Nova entrada no diário",
            conteudoHTML,
            textoConfirmar: ehEdicao ? "Salvar alterações" : "Publicar entrada",
            classeBotao: "btn-primary",
            onConfirmar: async () => {
                const titulo = document.getElementById("diario-input-titulo")?.value.trim() || "";
                const dataOcorrido = document.getElementById("diario-input-data")?.value || "";
                const conteudo = document.getElementById("diario-input-conteudo")?.value.trim() || "";
                const erroEl = document.getElementById("diario-form-erro");

                const inputTagPendente = document.getElementById("diario-input-etiqueta")?.value.trim() || "";
                if (inputTagPendente) {
                    adicionarTagsNaLista(inputTagPendente);
                }

                const mostrarErro = (msg) => {
                    if (!erroEl) return;
                    erroEl.textContent = msg;
                    erroEl.classList.remove("d-none");
                };

                if (!titulo) {
                    mostrarErro("Informe o título da entrada.");
                    document.getElementById("diario-input-titulo")?.focus();
                    return false;
                }
                if (!dataOcorrido) {
                    mostrarErro("Informe a data do ocorrido.");
                    document.getElementById("diario-input-data")?.focus();
                    return false;
                }
                if (!conteudo) {
                    mostrarErro("Escreva o texto do diário antes de salvar.");
                    document.getElementById("diario-input-conteudo")?.focus();
                    return false;
                }

                try {
                    await this.vm.salvarEntrada({
                        ...(ehEdicao ? { id: entrada.id, dataCriacao: entrada.dataCriacao } : {}),
                        titulo,
                        dataOcorrido,
                        conteudo,
                        etiquetas: etiquetasSelecionadas.map((t) => t.nome)
                    });
                    this.paginaAtual = 1;
                    this.renderTudo();
                    this.mostrarFeedback(
                        ehEdicao ? "Entrada atualizada com sucesso." : "Nova entrada publicada no diário.",
                        "success"
                    );
                    return true;
                } catch (erro) {
                    mostrarErro(erro?.message || "Não foi possível salvar a entrada.");
                    return false;
                }
            }
        });

        const listaSelEl = document.getElementById("diario-etiquetas-selecionadas");
        const listaSugEl = document.getElementById("diario-etiquetas-sugestoes");
        const inputTagEl = document.getElementById("diario-input-etiqueta");
        const btnAddTagEl = document.getElementById("btn-diario-add-etiqueta");
        const textareaEl = document.getElementById("diario-input-conteudo");
        const contadorEl = document.getElementById("diario-contador-texto");

        const atualizarContador = () => {
            if (!textareaEl || !contadorEl) return;
            const texto = textareaEl.value;
            const palavras = texto.trim() ? texto.trim().split(/\s+/).length : 0;
            contadorEl.textContent = `${palavras} ${palavras === 1 ? "palavra" : "palavras"} · ${texto.length} caracteres`;
        };

        const renderTagsModal = () => {
            if (listaSelEl) {
                if (etiquetasSelecionadas.length === 0) {
                    listaSelEl.innerHTML = `<span class="small text-body-secondary">Nenhuma etiqueta selecionada.</span>`;
                } else {
                    listaSelEl.innerHTML = etiquetasSelecionadas
                        .map((tag) => {
                            const meta = this.obterEtiquetaMeta(tag);
                            return `
                                <span class="diario-tag-editor d-inline-flex align-items-center gap-1">
                                    ${renderEtiquetaComIconeHTML(meta, { tamanho: "xs" })}
                                    <button
                                        type="button"
                                        class="diario-tag-editor-remover"
                                        data-remover-tag-slug="${escaparHTML(tag.slug)}"
                                        aria-label="Remover etiqueta ${escaparHTML(tag.nome)}"
                                    >&times;</button>
                                </span>
                            `;
                        })
                        .join("");
                }
            }

            if (listaSugEl) {
                listaSugEl.innerHTML = sugestoesTags
                    .map((nome) => {
                        const slug = gerarSlug(nome);
                        const selecionada = etiquetasSelecionadas.some((t) => t.slug === slug);
                        const meta = this.obterEtiquetaMeta({ nome, slug });
                        return `
                            <button
                                type="button"
                                class="btn btn-sm ${selecionada ? "btn-primary" : "btn-outline-secondary"} py-0 px-2 d-inline-flex align-items-center gap-1"
                                data-toggle-tag-nome="${escaparHTML(nome)}"
                            >${renderIconeColoridoHTML(meta.icone, meta.cor, { tamanho: "xs" })}<span>${escaparHTML(nome)}</span></button>
                        `;
                    })
                    .join("");
            }
        };

        const adicionarTagsNaLista = (textoBruto) => {
            const partes = String(textoBruto || "")
                .split(",")
                .map((p) => p.trim())
                .filter(Boolean);

            partes.forEach((nome) => {
                const slug = gerarSlug(nome);
                if (!slug) return;
                if (!etiquetasSelecionadas.some((t) => t.slug === slug)) {
                    etiquetasSelecionadas.push({ nome, slug });
                }
                if (!sugestoesTags.some((s) => gerarSlug(s) === slug)) {
                    sugestoesTags.push(nome);
                }
            });

            if (inputTagEl) inputTagEl.value = "";
            renderTagsModal();
        };

        btnAddTagEl?.addEventListener("click", () => {
            adicionarTagsNaLista(inputTagEl?.value || "");
            inputTagEl?.focus();
        });

        inputTagEl?.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                adicionarTagsNaLista(inputTagEl.value);
            }
        });

        listaSelEl?.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-remover-tag-slug]");
            if (!btn) return;
            const slug = btn.dataset.removerTagSlug;
            const idx = etiquetasSelecionadas.findIndex((t) => t.slug === slug);
            if (idx !== -1) {
                etiquetasSelecionadas.splice(idx, 1);
                renderTagsModal();
            }
        });

        listaSugEl?.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-toggle-tag-nome]");
            if (!btn) return;
            const nome = btn.dataset.toggleTagNome || "";
            const slug = gerarSlug(nome);
            const idx = etiquetasSelecionadas.findIndex((t) => t.slug === slug);
            if (idx !== -1) {
                etiquetasSelecionadas.splice(idx, 1);
            } else {
                etiquetasSelecionadas.push({ nome, slug });
            }
            renderTagsModal();
        });

        textareaEl?.addEventListener("input", atualizarContador);

        atualizarContador();
        renderTagsModal();
    }

    confirmarRemocao(entrada) {
        abrirModalAcao({
            titulo: "Remover entrada do diário",
            conteudoHTML: `
                <p class="mb-2">Tem certeza de que deseja remover a entrada abaixo?</p>
                <div class="p-3 rounded bg-body-tertiary border">
                    <div class="fw-semibold">${escaparHTML(entrada.titulo)}</div>
                    <div class="small text-body-secondary mt-1">
                        Ocorrido em ${escaparHTML(formatarDataExtensoBR(entrada.dataOcorrido))}
                    </div>
                </div>
                <p class="small text-body-secondary mt-3 mb-0">Esta ação não pode ser desfeita.</p>
            `,
            textoConfirmar: "Remover",
            classeBotao: "btn-danger",
            onConfirmar: async () => {
                try {
                    await this.vm.removerEntrada(entrada.id);
                    this.renderTudo();
                    this.mostrarFeedback("Entrada removida do diário.", "success");
                    return true;
                } catch (erro) {
                    this.mostrarFeedback(erro?.message || "Erro ao remover entrada.", "danger");
                    return false;
                }
            }
        });
    }

    mostrarFeedback(mensagem, tipo = "success") {
        const container = document.getElementById("diario-feedback");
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

    obterEtiquetaMeta(tag) {
        const nome = tag?.nome ?? tag?.Nome ?? "";
        const slug = tag?.slug ?? tag?.Slug ?? gerarSlug(nome);
        const daLista = (this.vm.etiquetas || []).find((t) => t.slug === slug);
        const doCatalogo = (this.vm.etiquetasCatalogo || []).find((c) => (c.Slug || gerarSlug(c.Nome)) === slug);
        return {
            id: tag?.id ?? daLista?.id ?? doCatalogo?.id ?? null,
            nome: nome || daLista?.nome || doCatalogo?.Nome || "",
            slug,
            cor: normalizarCor(tag?.cor ?? daLista?.cor ?? doCatalogo?.Cor ?? COR_PADRAO),
            icone: normalizarIcone(tag?.icone ?? daLista?.icone ?? doCatalogo?.Icone ?? "bi-tag", "bi-tag")
        };
    }

    abrirModalGerenciarEtiquetas() {
        let editandoId = null;

        const renderLista = () => {
            const listaEl = document.getElementById("diario-gerenciar-etiquetas-lista");
            if (!listaEl) return;
            const itens = this.vm.etiquetasCatalogo || [];
            if (itens.length === 0) {
                listaEl.innerHTML = `<div class="list-group-item bg-transparent small text-body-secondary text-center py-3">Nenhuma etiqueta cadastrada.</div>`;
                return;
            }
            listaEl.innerHTML = itens
                .map((item) => {
                    const cor = normalizarCor(item.Cor ?? item.cor ?? COR_PADRAO);
                    const icone = normalizarIcone(item.Icone ?? item.icone ?? "bi-tag", "bi-tag");
                    return `
                        <div class="list-group-item bg-transparent d-flex justify-content-between align-items-center gap-2 py-2">
                            <div class="min-width-0">
                                ${renderEtiquetaComIconeHTML({ nome: item.Nome ?? item.nome, cor, icone }, { tamanho: "sm" })}
                            </div>
                            <div class="d-flex align-items-center gap-1 flex-shrink-0">
                                <button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2" data-etq-editar="${escaparHTML(item.id)}" title="Editar etiqueta">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2" data-etq-excluir="${escaparHTML(item.id)}" title="Excluir etiqueta">
                                    <i class="bi bi-trash3"></i>
                                </button>
                            </div>
                        </div>
                    `;
                })
                .join("");
        };

        const renderFormulario = (etiqueta = null) => {
            const formContainer = document.getElementById("diario-gerenciar-etiquetas-form-wrap");
            if (!formContainer) return;
            editandoId = etiqueta?.id ?? null;
            const nomeAtual = etiqueta?.Nome ?? etiqueta?.nome ?? "";
            const corAtual = normalizarCor(etiqueta?.Cor ?? etiqueta?.cor ?? COR_PADRAO);
            const iconeAtual = normalizarIcone(etiqueta?.Icone ?? etiqueta?.icone ?? "bi-tag", "bi-tag");

            formContainer.innerHTML = `
                <form id="form-diario-etiqueta" class="border rounded p-3 bg-body-tertiary mb-3" novalidate>
                    <div class="d-flex align-items-center gap-3 mb-3">
                        <div id="diario-etq-preview">${renderIconeColoridoHTML(iconeAtual, corAtual, { tamanho: "lg" })}</div>
                        <div class="flex-grow-1">
                            <label for="diario-etq-nome" class="form-label small fw-semibold mb-1">
                                ${editandoId ? "Editar etiqueta" : "Nova etiqueta"}
                            </label>
                            <input
                                type="text"
                                class="form-control form-control-sm"
                                id="diario-etq-nome"
                                maxlength="100"
                                placeholder="Ex.: Reflexões, Viagem..."
                                value="${escaparHTML(nomeAtual)}"
                                required
                            >
                        </div>
                    </div>

                    <div class="mb-3">
                        <div class="small fw-medium mb-1">Cor</div>
                        <div class="d-flex flex-wrap gap-2" id="diario-etq-cores">
                            ${gerarSeletorCoresHTML(corAtual, "diario-etq-cor")}
                        </div>
                    </div>

                    <div class="mb-3">
                        <div class="small fw-medium mb-1">Ícone</div>
                        <div class="d-flex flex-wrap gap-1" id="diario-etq-icones">
                            ${gerarSeletorIconesHTML(iconeAtual, "diario-etq-icone")}
                        </div>
                    </div>

                    <div class="alert alert-danger py-2 px-3 small d-none mb-2" id="diario-etq-erro" role="alert"></div>

                    <div class="d-flex justify-content-end gap-2">
                        ${
                            editandoId
                                ? `<button type="button" class="btn btn-outline-secondary btn-sm" id="btn-diario-etq-cancelar">Cancelar edição</button>`
                                : ""
                        }
                        <button type="submit" class="btn btn-primary btn-sm" id="btn-diario-etq-salvar">
                            <i class="bi bi-check-lg me-1"></i>${editandoId ? "Atualizar etiqueta" : "Salvar etiqueta"}
                        </button>
                    </div>
                </form>
            `;

            const form = formContainer.querySelector("#form-diario-etiqueta");
            const coresWrap = formContainer.querySelector("#diario-etq-cores");
            const iconesWrap = formContainer.querySelector("#diario-etq-icones");
            const previewEl = formContainer.querySelector("#diario-etq-preview");
            const erroEl = formContainer.querySelector("#diario-etq-erro");
            const inputNome = formContainer.querySelector("#diario-etq-nome");

            const atualizarPreview = () => {
                const cor = form.querySelector('input[name="diario-etq-cor"]:checked')?.value || COR_PADRAO;
                const icone = form.querySelector('input[name="diario-etq-icone"]:checked')?.value || "bi-tag";
                if (previewEl) {
                    previewEl.innerHTML = renderIconeColoridoHTML(icone, cor, { tamanho: "lg" });
                }
            };

            vincularSeletorIcones(iconesWrap, "diario-etq-icone", previewEl, null);
            coresWrap?.addEventListener("change", atualizarPreview);
            atualizarPreview();

            formContainer.querySelector("#btn-diario-etq-cancelar")?.addEventListener("click", () => {
                renderFormulario(null);
            });

            form?.addEventListener("submit", async (e) => {
                e.preventDefault();
                const nome = inputNome?.value.trim() || "";
                const cor = form.querySelector('input[name="diario-etq-cor"]:checked')?.value || COR_PADRAO;
                const icone = form.querySelector('input[name="diario-etq-icone"]:checked')?.value || "bi-tag";

                if (!nome) {
                    if (erroEl) {
                        erroEl.textContent = "Informe o nome da etiqueta.";
                        erroEl.classList.remove("d-none");
                    }
                    inputNome?.focus();
                    return;
                }

                const btnSalvar = form.querySelector("#btn-diario-etq-salvar");
                if (btnSalvar) btnSalvar.disabled = true;
                try {
                    await this.vm.salvarEtiqueta({
                        id: editandoId || undefined,
                        nome,
                        tipo: "Diario",
                        cor,
                        icone
                    });
                    renderLista();
                    renderFormulario(null);
                    this.renderTudo();
                    this.mostrarFeedback(
                        editandoId ? "Etiqueta atualizada com sucesso." : "Etiqueta cadastrada com sucesso.",
                        "success"
                    );
                } catch (erro) {
                    if (erroEl) {
                        erroEl.textContent = erro?.message || "Não foi possível salvar a etiqueta.";
                        erroEl.classList.remove("d-none");
                    }
                } finally {
                    if (btnSalvar) btnSalvar.disabled = false;
                }
            });
        };

        abrirModalAcao({
            titulo: "Gerenciar etiquetas do Diário",
            conteudoHTML: `
                <div id="diario-gerenciar-etiquetas-form-wrap"></div>
                <div class="small fw-semibold text-body-secondary mb-2">Etiquetas cadastradas</div>
                <div class="list-group list-group-flush border rounded" id="diario-gerenciar-etiquetas-lista"></div>
            `,
            textoConfirmar: "Fechar",
            classeBotao: "btn-secondary",
            onConfirmar: () => true
        });

        renderFormulario(null);
        renderLista();

        const listaEl = document.getElementById("diario-gerenciar-etiquetas-lista");
        listaEl?.addEventListener("click", async (e) => {
            const btnEditar = e.target.closest("[data-etq-editar]");
            if (btnEditar) {
                const item = (this.vm.etiquetasCatalogo || []).find(
                    (it) => String(it.id) === String(btnEditar.dataset.etqEditar)
                );
                if (item) renderFormulario(item);
                return;
            }

            const btnExcluir = e.target.closest("[data-etq-excluir]");
            if (btnExcluir) {
                const id = btnExcluir.dataset.etqExcluir;
                btnExcluir.disabled = true;
                try {
                    await this.vm.excluirEtiqueta(id);
                    if (String(editandoId) === String(id)) {
                        renderFormulario(null);
                    }
                    renderLista();
                    this.renderTudo();
                    this.mostrarFeedback("Etiqueta excluída com sucesso.", "success");
                } catch (erro) {
                    this.mostrarFeedback(erro?.message || "Não foi possível excluir a etiqueta.", "danger");
                    btnExcluir.disabled = false;
                }
            }
        });
    }
}