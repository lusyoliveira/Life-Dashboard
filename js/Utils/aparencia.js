export const COR_PADRAO = "#1d52a8";
export const ICONE_PADRAO = "bi-folder2";

export const CORES_DISPONIVEIS = [
    { valor: "#1d52a8", rotulo: "Azul" },
    { valor: "#0f766e", rotulo: "Verde-azulado" },
    { valor: "#15803d", rotulo: "Verde" },
    { valor: "#b45309", rotulo: "Âmbar" },
    { valor: "#be123c", rotulo: "Carmesim" },
    { valor: "#7c3aed", rotulo: "Violeta" },
    { valor: "#475569", rotulo: "Ardósia" }
];

export const ICONES_DISPONIVEIS = [
    { valor: "bi-folder2", rotulo: "Pasta" },
    { valor: "bi-tag", rotulo: "Etiqueta" },
    { valor: "bi-person", rotulo: "Pessoal" },
    { valor: "bi-briefcase", rotulo: "Trabalho" },
    { valor: "bi-house", rotulo: "Casa" },
    { valor: "bi-heart", rotulo: "Saúde" },
    { valor: "bi-star", rotulo: "Estrela" },
    { valor: "bi-calendar-event", rotulo: "Agenda" },
    { valor: "bi-clock", rotulo: "Tempo" },
    { valor: "bi-flag", rotulo: "Prioridade" },
    { valor: "bi-check2-circle", rotulo: "Concluído" },
    { valor: "bi-hourglass-split", rotulo: "Andamento" },
    { valor: "bi-pause-circle", rotulo: "Pausado" },
    { valor: "bi-x-circle", rotulo: "Cancelado" },
    { valor: "bi-book", rotulo: "Livro" },
    { valor: "bi-mortarboard", rotulo: "Estudo" },
    { valor: "bi-code-slash", rotulo: "Tecnologia" },
    { valor: "bi-palette", rotulo: "Arte / Design" },
    { valor: "bi-tv", rotulo: "Série / TV" },
    { valor: "bi-film", rotulo: "Filme" },
    { valor: "bi-wallet2", rotulo: "Finanças" },
    { valor: "bi-cart", rotulo: "Compras" },
    { valor: "bi-cup-hot", rotulo: "Alimentação" },
    { valor: "bi-airplane", rotulo: "Viagem" },
    { valor: "bi-lightning", rotulo: "Ideia" },
    { valor: "bi-bookmark", rotulo: "Marcador" },
    { valor: "bi-music-note-beamed", rotulo: "Música" },
    { valor: "bi-globe2", rotulo: "Web" },
    { valor: "bi-trophy", rotulo: "Conquista" },
    { valor: "bi-gear", rotulo: "Geral" }
];

const REGEX_HEX = /^#[0-9a-fA-F]{3,8}$/;
const REGEX_ICONE_BI = /^bi-[a-z0-9-]+$/i;

export function normalizarCor(cor, fallback = COR_PADRAO) {
    const valor = String(cor ?? "").trim();
    return REGEX_HEX.test(valor) ? valor : fallback;
}

export function normalizarIcone(icone, fallback = ICONE_PADRAO) {
    const valor = String(icone ?? "").trim().replace(/^bi\s+/i, "").trim();
    return REGEX_ICONE_BI.test(valor) ? valor : fallback;
}

export function escaparAtributo(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Gera HTML de um ícone colorido com fundo sutil usando classes Bootstrap 5.
 */
export function renderIconeColoridoHTML(icone = ICONE_PADRAO, cor = COR_PADRAO, { tamanho = "sm", classeExtra = "" } = {}) {
    const corSegura = normalizarCor(cor);
    const iconeSeguro = normalizarIcone(icone);
    const classeTamanho = tamanho === "xs" ? "aparencia-icone-xs" : tamanho === "lg" ? "aparencia-icone-lg" : "aparencia-icone-sm";
    return `<span class="d-inline-flex align-items-center justify-content-center rounded flex-shrink-0 ${classeTamanho} ${classeExtra}" style="color: ${corSegura}; background-color: ${corSegura}1a;" aria-hidden="true"><i class="bi ${iconeSeguro}"></i></span>`;
}

/**
 * Cria um elemento DOM de ícone colorido com fundo sutil.
 */
export function criarElementoIconeColorido(icone = ICONE_PADRAO, cor = COR_PADRAO, { tamanho = "sm", classeExtra = "" } = {}) {
    const corSegura = normalizarCor(cor);
    const iconeSeguro = normalizarIcone(icone);
    const span = document.createElement("span");
    const classeTamanho = tamanho === "xs" ? "aparencia-icone-xs" : tamanho === "lg" ? "aparencia-icone-lg" : "aparencia-icone-sm";
    span.className = `d-inline-flex align-items-center justify-content-center rounded flex-shrink-0 ${classeTamanho}${classeExtra ? ` ${classeExtra}` : ""}`;
    span.style.color = corSegura;
    span.style.backgroundColor = `${corSegura}1a`;
    span.setAttribute("aria-hidden", "true");

    const i = document.createElement("i");
    i.className = `bi ${iconeSeguro}`;
    span.appendChild(i);
    return span;
}

/**
 * Gera options HTML para um <select> de ícones do Bootstrap Icons.
 */
export function gerarOpcoesIconesHTML(iconeAtual = ICONE_PADRAO) {
    const selecionado = normalizarIcone(iconeAtual);
    const lista = ICONES_DISPONIVEIS.some((item) => item.valor === selecionado)
        ? ICONES_DISPONIVEIS
        : [{ valor: selecionado, rotulo: selecionado }, ...ICONES_DISPONIVEIS];

    return lista
        .map(
            (item) =>
                `<option value="${escaparAtributo(item.valor)}" ${item.valor === selecionado ? "selected" : ""}>${escaparAtributo(item.rotulo)}</option>`
        )
        .join("");
}

/**
 * Popula um <select> de ícones já existente no DOM.
 */
export function popularSelectIcones(selectEl, iconeAtual = ICONE_PADRAO) {
    if (!selectEl) return;
    const selecionado = normalizarIcone(iconeAtual);
    selectEl.innerHTML = gerarOpcoesIconesHTML(selecionado);
    selectEl.value = selecionado;
}

/**
 * Gera seletor visual de cores (botões circulares estilo GrupoTarefas) para modais.
 */
export function gerarSeletorCoresHTML(corAtual = COR_PADRAO, name = "cor-item") {
    const corSegura = normalizarCor(corAtual).toLowerCase();
    return CORES_DISPONIVEIS.map((c) => {
        const ativo = c.valor.toLowerCase() === corSegura;
        return `
            <label class="tarefa-cor-opcao" title="${escaparAtributo(c.rotulo)}">
                <input type="radio" name="${escaparAtributo(name)}" value="${escaparAtributo(c.valor)}" class="visually-hidden" ${ativo ? "checked" : ""}>
                <span class="tarefa-cor-circulo" style="background-color: ${escaparAtributo(c.valor)};"></span>
            </label>
        `;
    }).join("");
}

/**
 * Gera grade visual de ícones para modais (ex: Grupos, Etiquetas).
 */
export function gerarSeletorIconesHTML(iconeAtual = ICONE_PADRAO, name = "icone-item") {
    const iconeSeguro = normalizarIcone(iconeAtual);
    return ICONES_DISPONIVEIS.map((item) => {
        const ativo = item.valor === iconeSeguro;
        return `
            <label class="aparencia-icone-opcao" title="${escaparAtributo(item.rotulo)}">
                <input type="radio" name="${escaparAtributo(name)}" value="${escaparAtributo(item.valor)}" class="btn-check" ${ativo ? "checked" : ""}>
                <span class="btn btn-sm ${ativo ? "btn-primary" : "btn-outline-secondary"} d-inline-flex align-items-center justify-content-center p-0 aparencia-icone-btn">
                    <i class="bi ${escaparAtributo(item.valor)}" aria-hidden="true"></i>
                </span>
            </label>
        `;
    }).join("");
}

/**
 * Atualiza visualmente os botões de ícone dentro de um container de seletor ao trocar a seleção.
 */
export function vincularSeletorIcones(container, name = "icone-item", previewEl = null, inputCorEl = null) {
    if (!container) return;

    const atualizar = () => {
        const selecionado = container.querySelector(`input[name="${name}"]:checked`)?.value || ICONE_PADRAO;
        container.querySelectorAll(`label.aparencia-icone-opcao`).forEach((lbl) => {
            const radio = lbl.querySelector("input");
            const btn = lbl.querySelector("span.btn");
            if (!radio || !btn) return;
            btn.classList.toggle("btn-primary", radio.checked);
            btn.classList.toggle("btn-outline-secondary", !radio.checked);
        });
        if (previewEl) {
            const cor = inputCorEl
                ? (inputCorEl.value || COR_PADRAO)
                : (container.closest("form")?.querySelector('input[type="radio"][name*="cor"]:checked')?.value || COR_PADRAO);
            previewEl.innerHTML = renderIconeColoridoHTML(selecionado, cor, { tamanho: "lg" });
        }
    };

    container.addEventListener("change", atualizar);
    atualizar();
}

/**
 * Sincroniza um preview de ícone + cor para formulários inline (input color + select de ícone).
 */
export function vincularPreviewAparencia(inputCor, selectIcone, previewEl) {
    if (!previewEl) return;

    if (selectIcone && selectIcone.options.length === 0) {
        popularSelectIcones(selectIcone, selectIcone.dataset.valorInicial || ICONE_PADRAO);
    }

    const atualizar = () => {
        const cor = normalizarCor(inputCor?.value || COR_PADRAO);
        const icone = normalizarIcone(selectIcone?.value || ICONE_PADRAO);
        previewEl.innerHTML = renderIconeColoridoHTML(icone, cor, { tamanho: "sm" });
    };

    inputCor?.addEventListener("input", atualizar);
    inputCor?.addEventListener("change", atualizar);
    selectIcone?.addEventListener("change", atualizar);
    atualizar();
    return atualizar;
}

/**
 * Retorna texto HTML seguro exibindo o ícone colorido seguido do nome do registro.
 */
export function renderEtiquetaComIconeHTML(registro, { fallback = "—", tamanho = "xs", classeTexto = "" } = {}) {
    if (!registro) return `<span class="text-body-secondary">${escaparAtributo(fallback)}</span>`;
    const nome = registro.descricao ?? registro.Descricao ?? registro.nome ?? registro.Nome ?? fallback;
    const cor = registro.cor ?? registro.Cor ?? COR_PADRAO;
    const icone = registro.icone ?? registro.Icone ?? ICONE_PADRAO;
    return `
        <span class="d-inline-flex align-items-center gap-1 min-width-0 ${classeTexto}">
            ${renderIconeColoridoHTML(icone, cor, { tamanho })}
            <span class="text-truncate">${escaparAtributo(nome)}</span>
        </span>
    `;
}