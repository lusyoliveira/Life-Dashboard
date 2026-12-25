import api from "../../servicos/metodoApi.js";
import apiOpenMeteo from "../../integracoes/openMeteo.js";
import {
    DIAS_PREVISAO_CLIMA,
    normalizarIntervaloClima
} from "./climaCodigos.js";

const CHAVE_ULTIMA_ATUALIZACAO = "clima_ultima_atualizacao_ms";
const CHAVE_COORDENADAS_ATUALIZADAS = "clima_ultima_coordenada";

function normalizarListaDiaria(climaRegistro) {
    if (!climaRegistro) return [];

    if (Array.isArray(climaRegistro.ClimaDaily) && climaRegistro.ClimaDaily.length > 0) {
        return climaRegistro.ClimaDaily.slice(0, DIAS_PREVISAO_CLIMA);
    }

    const daily = climaRegistro.daily;
    if (daily && Array.isArray(daily.temperature_2m_max)) {
        return Array.from({ length: Math.min(DIAS_PREVISAO_CLIMA, daily.temperature_2m_max.length) }, (_, idx) => ({
            time: daily.time?.[idx] ?? null,
            weather_code: daily.weather_code?.[idx] ?? null,
            temperature_2m_max: daily.temperature_2m_max?.[idx] ?? "--",
            temperature_2m_min: daily.temperature_2m_min?.[idx] ?? "--",
            precipitation_probability_max: daily.precipitation_probability_max?.[idx] ?? null
        }));
    }

    return [];
}

export class ClimaViewModel {
    constructor(endpoint = "clima") {
        this.endpoint = endpoint;
        this.clima = [];
    }

    async consultaClima() {
        const resposta = await api.buscarDados(this.endpoint);
        this.clima = Array.isArray(resposta) ? resposta : [];
        return this.clima;
    }

    obterIntervaloMs(configuracoes) {
        const minutos = normalizarIntervaloClima(configuracoes?.atualizaClima);
        return minutos * 60 * 1000;
    }

    obterAssinaturaLocalizacao(configuracoes) {
        const lat = Number(configuracoes?.latitude);
        const lon = Number(configuracoes?.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            return "";
        }
        return `${lat.toFixed(4)},${lon.toFixed(4)}`;
    }

    obterUltimaAtualizacaoMs(climaAtual = null) {
        const doStorage = Number(localStorage.getItem(CHAVE_ULTIMA_ATUALIZACAO));
        if (Number.isFinite(doStorage) && doStorage > 0) {
            return doStorage;
        }

        const doRegistro = climaAtual?.atualizadoEm
            ? new Date(climaAtual.atualizadoEm).getTime()
            : NaN;
        if (Number.isFinite(doRegistro) && doRegistro > 0) {
            return doRegistro;
        }

        return 0;
    }

    precisaAtualizar(configuracoes, climaAtual = null) {
        if (!configuracoes?.ativaClima) {
            return false;
        }

        const dadosAtuaisInvalidos =
            !climaAtual ||
            climaAtual.ClimaCurrent?.temperature_2m === "--" ||
            climaAtual.ClimaCurrent?.temperature_2m === undefined ||
            normalizarListaDiaria(climaAtual).length < DIAS_PREVISAO_CLIMA;

        if (dadosAtuaisInvalidos) {
            return true;
        }

        const assinaturaAtual = this.obterAssinaturaLocalizacao(configuracoes);
        const assinaturaSalva = localStorage.getItem(CHAVE_COORDENADAS_ATUALIZADAS) || "";
        const intervaloMs = this.obterIntervaloMs(configuracoes);
        const ultimaMs = this.obterUltimaAtualizacaoMs(climaAtual);

        // Respeita sempre o mínimo de 2 horas (ou valor maior configurado)
        if (ultimaMs > 0 && Date.now() - ultimaMs < intervaloMs) {
            return false;
        }

        if (assinaturaAtual && assinaturaSalva && assinaturaAtual !== assinaturaSalva) {
            return true;
        }

        return true;
    }

    async atualizarClima(configuracoes, { forcar = false } = {}) {
        if (!configuracoes?.ativaClima) {
            return { atualizado: false, motivo: "desativado" };
        }

        const listaAtual = await this.consultaClima();
        const registroExistente = listaAtual[0] || null;

        if (!forcar && !this.precisaAtualizar(configuracoes, registroExistente)) {
            return { atualizado: false, motivo: "intervalo_nao_atingido", clima: registroExistente };
        }

        const dadosClima = await apiOpenMeteo.obterClima(configuracoes);
        if (!dadosClima || !dadosClima.current || !dadosClima.daily) {
            return { atualizado: false, motivo: "sem_dados" };
        }

        const diasFormatados = Array.from({ length: DIAS_PREVISAO_CLIMA }, (_, idx) => ({
            time: dadosClima.daily.time?.[idx] ?? null,
            weather_code: dadosClima.daily.weather_code?.[idx] ?? null,
            temperature_2m_max:
                dadosClima.daily.temperature_2m_max?.[idx] !== undefined
                    ? Math.round(dadosClima.daily.temperature_2m_max[idx])
                    : "--",
            temperature_2m_min:
                dadosClima.daily.temperature_2m_min?.[idx] !== undefined
                    ? Math.round(dadosClima.daily.temperature_2m_min[idx])
                    : "--",
            precipitation_probability_max:
                dadosClima.daily.precipitation_probability_max?.[idx] ?? null
        }));

        const agoraISO = new Date().toISOString();
        const climaPayload = {
            ...(registroExistente || {}),
            id: registroExistente?.id ?? 1,
            name: configuracoes.cidade || registroExistente?.name || "Cidade",
            latitude: Number(configuracoes.latitude ?? registroExistente?.latitude ?? 0),
            longitude: Number(configuracoes.longitude ?? registroExistente?.longitude ?? 0),
            timezone: dadosClima.timezone || registroExistente?.timezone || "auto",
            atualizadoEm: agoraISO,
            current_units: dadosClima.current_units || {},
            current: dadosClima.current || {},
            daily_units: dadosClima.daily_units || {},
            daily: dadosClima.daily || {},
            ClimaCurrent: {
                ...dadosClima.current,
                temperature_2m:
                    dadosClima.current.temperature_2m !== undefined
                        ? Math.round(dadosClima.current.temperature_2m)
                        : "--",
                apparent_temperature:
                    dadosClima.current.apparent_temperature !== undefined
                        ? Math.round(dadosClima.current.apparent_temperature)
                        : null
            },
            ClimaDaily: diasFormatados
        };

        if (registroExistente?.id) {
            await api.atualizarDados(climaPayload, this.endpoint);
        } else {
            await api.salvarDados(climaPayload, this.endpoint);
        }

        localStorage.setItem(CHAVE_ULTIMA_ATUALIZACAO, String(Date.now()));
        const assinatura = this.obterAssinaturaLocalizacao(configuracoes);
        if (assinatura) {
            localStorage.setItem(CHAVE_COORDENADAS_ATUALIZADAS, assinatura);
        }

        await this.consultaClima();
        return { atualizado: true, clima: this.clima[0] || climaPayload };
    }
}
