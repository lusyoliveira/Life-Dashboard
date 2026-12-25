import {
    escaparHTML,
    extrairPartesDataCapa,
    formatarDataExtensoBR
} from "./diarioUI.js";

export class DiarioView {
    constructor(vm) {
        this.vm = vm;
    }

    renderPreviaHome(containerId = "lista-diario-home") {
        const container = document.getElementById(containerId);
        if (!container) return;

        const ultima = this.vm.obterUltimaEntrada();

        if (!ultima) {
            container.innerHTML = `
                <li class="border-top py-3 text-start">
                    <p class="small text-body-secondary mb-2">Nenhuma entrada registrada no diário ainda.</p>
                    <a href="/pages/diario.html" data-link class="small link-body-emphasis text-decoration-none fw-medium">
                        Escrever primeira entrada <i class="bi bi-arrow-right-short"></i>
                    </a>
                </li>
            `;
            return;
        }

        const partesData = extrairPartesDataCapa(ultima.dataOcorrido);
        const dataTexto = formatarDataExtensoBR(ultima.dataOcorrido);
        const resumo =
            ultima.resumo && ultima.resumo.length > 105
                ? `${ultima.resumo.slice(0, 105).trimEnd()}...`
                : ultima.resumo;
        const etiquetasTexto = (ultima.etiquetas || [])
            .slice(0, 3)
            .map((tag) => escaparHTML(tag.nome))
            .join(" · ");

        container.innerHTML = `
            <li>
                <a
                    class="d-flex flex-column flex-lg-row gap-3 align-items-center py-3 link-body-emphasis text-decoration-none border-top text-start diario-home-preview"
                    href="/pages/diario.html"
                    data-link
                    data-diario-preview-id="${escaparHTML(ultima.id)}"
                >
                    <div class="diario-home-capa flex-shrink-0" aria-hidden="true">
                        <span class="diario-capa-dia tabular-nums">${escaparHTML(partesData.dia)}</span>
                        <span class="diario-capa-mes">${escaparHTML(partesData.mes)}</span>
                        <span class="diario-capa-ano tabular-nums">${escaparHTML(partesData.ano)}</span>
                    </div>
                    <div class="flex-grow-1 min-w-0">
                        ${etiquetasTexto ? `<div class="small text-body-secondary mb-1 text-truncate">${etiquetasTexto}</div>` : ""}
                        <h6 class="mb-1 diario-home-titulo">${escaparHTML(ultima.titulo)}</h6>
                        <small class="d-block text-body-secondary mb-1">${escaparHTML(dataTexto)}</small>
                        <p class="small text-body-secondary mb-0 diario-home-resumo">${escaparHTML(resumo)}</p>
                    </div>
                </a>
            </li>
        `;

        container.querySelector("[data-diario-preview-id]")?.addEventListener("click", () => {
            sessionStorage.setItem("diario_abrir_id", String(ultima.id));
        });
    }
}
