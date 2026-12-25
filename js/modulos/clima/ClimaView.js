import {
    DIAS_PREVISAO_CLIMA,
    obterInfoClima
} from "./climaCodigos.js";

const DIAS_SEMANA_PT = [
    "Domingo",
    "Segunda",
    "Terça",
    "Quarta",
    "Quinta",
    "Sexta",
    "Sábado"
];

function extrairDataLocal(isoDate) {
    if (!isoDate || typeof isoDate !== "string") return null;
    const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function obterNomeDia(isoDate, indice) {
    if (indice === 0) return "Hoje";

    const data = extrairDataLocal(isoDate);
    if (data) {
        return DIAS_SEMANA_PT[data.getDay()];
    }

    const fallback = new Date();
    fallback.setDate(fallback.getDate() + indice);
    return DIAS_SEMANA_PT[fallback.getDay()];
}

function formatarTemperatura(valor) {
    if (valor === null || valor === undefined || valor === "" || valor === "--") {
        return "--";
    }
    const numero = Number(valor);
    return Number.isFinite(numero) ? `${Math.round(numero)}°` : `${valor}°`;
}

function extrairPrevisaoSemanal(clima) {
    let diasBrutos = [];

    if (Array.isArray(clima?.ClimaDaily) && clima.ClimaDaily.length > 0) {
        diasBrutos = clima.ClimaDaily;
    } else if (clima?.daily && Array.isArray(clima.daily.temperature_2m_max)) {
        diasBrutos = clima.daily.temperature_2m_max.map((_, idx) => ({
            time: clima.daily.time?.[idx] ?? null,
            weather_code: clima.daily.weather_code?.[idx] ?? null,
            temperature_2m_max: clima.daily.temperature_2m_max?.[idx] ?? "--",
            temperature_2m_min: clima.daily.temperature_2m_min?.[idx] ?? "--",
            precipitation_probability_max: clima.daily.precipitation_probability_max?.[idx] ?? null
        }));
    }

    return Array.from({ length: DIAS_PREVISAO_CLIMA }, (_, idx) => {
        const item = diasBrutos[idx] || {};
        return {
            time: item.time ?? null,
            weather_code: item.weather_code ?? null,
            temperature_2m_max: item.temperature_2m_max ?? "--",
            temperature_2m_min: item.temperature_2m_min ?? "--",
            precipitation_probability_max: item.precipitation_probability_max ?? null
        };
    });
}

export class ClimaView {
    constructor(vm) {
        this.vm = vm;
    }

    ocultarClima(elementoId = "clima") {
        const secao = document.getElementById("secao-clima");
        const container = document.getElementById(elementoId);
        if (secao) secao.classList.add("d-none");
        if (container) container.innerHTML = "";
    }

    async exibirClima(elementoId = "clima", { ativaClima = true, cidadeConfig = "" } = {}) {
        const secao = document.getElementById("secao-clima");
        const climaContainer = document.getElementById(elementoId);
        if (!climaContainer) return;

        if (!ativaClima) {
            this.ocultarClima(elementoId);
            return;
        }

        if (secao) secao.classList.remove("d-none");

        const lista = await this.vm.consultaClima();
        const clima = lista[0] || null;
        climaContainer.innerHTML = "";

        if (!clima) {
            const aviso = document.createElement("div");
            aviso.className = "col-12 text-body-secondary py-3 small";
            aviso.textContent = "Aguardando dados do clima. Verifique a cidade e a latitude/longitude nas Configurações.";
            climaContainer.appendChild(aviso);
            return;
        }

        const atual = clima.ClimaCurrent || clima.current || {};
        const infoAtual = obterInfoClima(atual.weather_code, atual.is_day);
        const previsaoSemanal = extrairPrevisaoSemanal(clima);

        // Coluna esquerda: Clima atual
        const divColunaHoje = document.createElement("div");
        divColunaHoje.classList.add("col-12", "col-lg-4", "mb-3", "mb-lg-0");

        const divCardHoje = document.createElement("div");
        divCardHoje.className = "d-flex align-items-center justify-content-center gap-3 h-100 px-3 py-2 bg-body-tertiary rounded-3";

        const iconeClima = document.createElement("i");
        iconeClima.classList.add("bi", infoAtual.icone, infoAtual.cor);
        iconeClima.style.fontSize = "2.75rem";
        iconeClima.title = infoAtual.descricao;
        iconeClima.setAttribute("aria-label", infoAtual.descricao);

        const divInfoHoje = document.createElement("div");
        divInfoHoje.className = "text-start";

        const spanCidade = document.createElement("div");
        spanCidade.className = "fs-5 fw-semibold text-truncate";
        spanCidade.textContent = clima.name || cidadeConfig || "Clima";

        const linhaTemp = document.createElement("div");
        linhaTemp.className = "d-flex align-items-baseline gap-2";

        const spanTemperatura = document.createElement("span");
        spanTemperatura.className = "fs-2 fw-bold lh-1";
        spanTemperatura.style.fontVariantNumeric = "tabular-nums";
        spanTemperatura.textContent = formatarTemperatura(atual.temperature_2m);

        const spanSituacao = document.createElement("span");
        spanSituacao.className = "small text-body-secondary";
        spanSituacao.textContent = infoAtual.descricao;

        linhaTemp.appendChild(spanTemperatura);
        linhaTemp.appendChild(spanSituacao);
        divInfoHoje.appendChild(spanCidade);
        divInfoHoje.appendChild(linhaTemp);

        const detalhesAtuais = [];
        if (atual.relative_humidity_2m !== undefined && atual.relative_humidity_2m !== null) {
            detalhesAtuais.push(`Umidade ${Math.round(atual.relative_humidity_2m)}%`);
        }
        if (atual.wind_speed_10m !== undefined && atual.wind_speed_10m !== null) {
            detalhesAtuais.push(`Vento ${Math.round(atual.wind_speed_10m)} km/h`);
        }
        if (detalhesAtuais.length > 0) {
            const spanDetalhes = document.createElement("div");
            spanDetalhes.className = "small text-body-secondary mt-1";
            spanDetalhes.style.fontVariantNumeric = "tabular-nums";
            spanDetalhes.textContent = detalhesAtuais.join(" · ");
            divInfoHoje.appendChild(spanDetalhes);
        }

        divCardHoje.appendChild(iconeClima);
        divCardHoje.appendChild(divInfoHoje);
        divColunaHoje.appendChild(divCardHoje);
        climaContainer.appendChild(divColunaHoje);

        // Coluna direita: Previsão de 7 dias (sempre uma semana completa)
        const divColunaPrevisao = document.createElement("div");
        divColunaPrevisao.className = "col-12 col-lg-8";

        const gridSemana = document.createElement("div");
        gridSemana.className = "clima-semana-grid h-100";

        previsaoSemanal.forEach((dia, idx) => {
            const infoDia = obterInfoClima(dia.weather_code, 1);

            const colDia = document.createElement("div");
            colDia.className = "clima-dia-col";

            const cardDia = document.createElement("div");
            cardDia.className = "d-flex flex-column align-items-center justify-content-center gap-1 h-100 px-2 py-2 bg-body-tertiary rounded-3";
            cardDia.title = infoDia.descricao;

            const spanNomeDia = document.createElement("span");
            spanNomeDia.className = idx === 0 ? "small fw-semibold" : "small text-body-secondary";
            spanNomeDia.textContent = obterNomeDia(dia.time, idx);

            const iconeDia = document.createElement("i");
            iconeDia.classList.add("bi", infoDia.icone, infoDia.cor, "fs-4");
            iconeDia.setAttribute("aria-label", infoDia.descricao);

            const spanMax = document.createElement("span");
            spanMax.className = "small fw-semibold";
            spanMax.style.fontVariantNumeric = "tabular-nums";
            spanMax.textContent = formatarTemperatura(dia.temperature_2m_max);

            const spanMin = document.createElement("span");
            spanMin.className = "small text-body-secondary";
            spanMin.style.fontVariantNumeric = "tabular-nums";
            spanMin.textContent = formatarTemperatura(dia.temperature_2m_min);

            cardDia.appendChild(spanNomeDia);
            cardDia.appendChild(iconeDia);
            cardDia.appendChild(spanMax);
            cardDia.appendChild(spanMin);

            if (
                dia.precipitation_probability_max !== null &&
                dia.precipitation_probability_max !== undefined &&
                Number(dia.precipitation_probability_max) > 0
            ) {
                const spanChuva = document.createElement("span");
                spanChuva.className = "small text-info";
                spanChuva.style.fontSize = "0.72rem";
                spanChuva.style.fontVariantNumeric = "tabular-nums";
                spanChuva.textContent = `${Math.round(Number(dia.precipitation_probability_max))}%`;
                cardDia.appendChild(spanChuva);
            }

            colDia.appendChild(cardDia);
            gridSemana.appendChild(colDia);
        });

        divColunaPrevisao.appendChild(gridSemana);
        climaContainer.appendChild(divColunaPrevisao);
    }
}