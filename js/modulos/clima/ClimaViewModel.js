import api from "../../servicos/metodoApi.js";
import apiOpenMeteo from "../../integracoes/openMeteo.js";
import {
    DIAS_PREVISAO_CLIMA,
    normalizarIntervaloClima
} from "./climaCodigos.js";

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

function parseTimestampMs(valor) {
    if (!valor) return 0;
    if (valor instanceof Date) {
        const ms = valor.getTime();
        return Number.isFinite(ms) && ms > 0 ? ms : 0;
    }
    if (typeof valor === "number") {
        return Number.isFinite(valor) && valor > 0 ? valor : 0;
    }
    const texto = String(valor).trim();
    if (!texto) return 0;
    // Suporta formato SQL "YYYY-MM-DD HH:MM:SS" além de ISO 8601
    const normalizado = texto.replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/, "$1T$2");
    const ms = new Date(normalizado).getTime();
    return Number.isFinite(ms) && ms > 0 ? ms : 0;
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

    obterAssinaturaLocalizacao(objeto) {
        const lat = Number(objeto?.latitude);
        const lon = Number(objeto?.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            return "";
        }
        return `${lat.toFixed(4)},${lon.toFixed(4)}`;
    }

    obterUltimaAtualizacaoMs(configuracoes = null, climaAtual = null) {
        const daConfig = parseTimestampMs(configuracoes?.ultimaAtualizacaoClima);
        if (daConfig > 0) {
            return daConfig;
        }

        const doRegistro = parseTimestampMs(climaAtual?.atualizadoEm);
        if (doRegistro > 0) {
            return doRegistro;
        }

        const doCurrent = parseTimestampMs(climaAtual?.ClimaCurrent?.time);
        if (doCurrent > 0) {
            return doCurrent;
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
        const assinaturaSalva = this.obterAssinaturaLocalizacao(climaAtual);

        // Atualiza imediatamente se a localização configurada mudou
        if (assinaturaAtual && assinaturaSalva && assinaturaAtual !== assinaturaSalva) {
            return true;
        }

        const intervaloMs = this.obterIntervaloMs(configuracoes);
        const ultimaMs = this.obterUltimaAtualizacaoMs(configuracoes, climaAtual);

        if (ultimaMs > 0) {
            const decorrido = Date.now() - ultimaMs;
            if (decorrido >= 0 && decorrido < intervaloMs) {
                return false;
            }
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

        const climaId = registroExistente?.id ?? null;
        const currentExistente = registroExistente?.ClimaCurrent || null;
        const currentUnitsExistente = registroExistente?.ClimaCurrentUnits || null;
        const dailyUnitsExistente = registroExistente?.ClimaDailyUnits || null;
        const listaDailyExistente = Array.isArray(registroExistente?.ClimaDaily)
            ? registroExistente.ClimaDaily
            : [];

        const diasFormatados = Array.from({ length: DIAS_PREVISAO_CLIMA }, (_, idx) => {
            const diaExistente = listaDailyExistente[idx] || {};
            return {
                ...(diaExistente.id !== undefined ? { id: diaExistente.id } : {}),
                ...(climaId !== null ? { climaId } : {}),
                time: dadosClima.daily.time?.[idx] ?? null,
                weather_code: dadosClima.daily.weather_code?.[idx] ?? null,
                temperature_2m_max:
                    dadosClima.daily.temperature_2m_max?.[idx] !== undefined
                        ? dadosClima.daily.temperature_2m_max[idx]
                        : "--",
                temperature_2m_min:
                    dadosClima.daily.temperature_2m_min?.[idx] !== undefined
                        ? dadosClima.daily.temperature_2m_min[idx]
                        : "--",
                precipitation_probability_max:
                    dadosClima.daily.precipitation_probability_max?.[idx] ?? null
            };
        });

        const climaCurrentPayload = {
            ...(currentExistente?.id !== undefined ? { id: currentExistente.id } : {}),
            ...(climaId !== null ? { climaId } : {}),
            ...dadosClima.current
        };

        const climaCurrentUnitsPayload = {
            ...(currentUnitsExistente?.id !== undefined ? { id: currentUnitsExistente.id } : {}),
            ...(climaId !== null ? { climaId } : {}),
            ...(dadosClima.current_units || {})
        };

        const climaDailyUnitsPayload = {
            ...(dailyUnitsExistente?.id !== undefined ? { id: dailyUnitsExistente.id } : {}),
            ...(climaId !== null ? { climaId } : {}),
            ...(dadosClima.daily_units || {})
        };

        const agoraISO = new Date().toISOString();
        const climaPayload = {
            ...(registroExistente || {}),
            id: climaId ?? 1,
            name: configuracoes.cidade || registroExistente?.name || "Cidade",
            latitude: Number(configuracoes.latitude ?? registroExistente?.latitude ?? 0),
            longitude: Number(configuracoes.longitude ?? registroExistente?.longitude ?? 0),
            timezone: dadosClima.timezone || registroExistente?.timezone || "auto",
            atualizadoEm: agoraISO,
            current_units: dadosClima.current_units || {},
            current: dadosClima.current || {},
            daily_units: dadosClima.daily_units || {},
            daily: dadosClima.daily || {},
            ClimaCurrent: climaCurrentPayload,
            ClimaCurrentUnits: climaCurrentUnitsPayload,
            ClimaDaily: diasFormatados,
            ClimaDailyUnits: climaDailyUnitsPayload
        };

        if (registroExistente?.id) {
            await api.atualizarDados(climaPayload, this.endpoint);
        } else {
            await api.salvarDados(climaPayload, this.endpoint);
        }

        const listaAposSalvar = await this.consultaClima();
        const registroAposSalvar = listaAposSalvar[0] || null;

        const tempoAnteriorMs = parseTimestampMs(registroExistente?.ClimaCurrent?.time);
        const tempoNovoMs = parseTimestampMs(registroAposSalvar?.ClimaCurrent?.time);
        const tempoEnviadoMs = parseTimestampMs(dadosClima.current?.time);
        const umDiaMs = 24 * 60 * 60 * 1000;

        const persistiuClima =
            !registroExistente ||
            (tempoNovoMs > 0 && tempoNovoMs > tempoAnteriorMs) ||
            (tempoNovoMs > 0 && tempoEnviadoMs > 0 && Math.abs(tempoNovoMs - tempoEnviadoMs) <= umDiaMs);

        if (!persistiuClima) {
            console.warn(
                "A API respondeu com sucesso ao atualizar /clima, mas ClimaCurrent/ClimaDaily permaneceram com a data anterior. Verifique se climaService.atualizar no backend também atualiza as associações.",
                {
                    tempoAnterior: registroExistente?.ClimaCurrent?.time ?? null,
                    tempoEnviado: dadosClima.current?.time ?? null,
                    tempoSalvo: registroAposSalvar?.ClimaCurrent?.time ?? null
                }
            );
            return {
                atualizado: false,
                motivo: "backend_nao_persistiu_clima",
                clima: registroAposSalvar || registroExistente
            };
        }

        if (configuracoes?.id) {
            await api.atualizarCampo(
                { ultimaAtualizacaoClima: agoraISO },
                `configuracoes/${configuracoes.id}`
            );
            configuracoes.ultimaAtualizacaoClima = agoraISO;
        }

        return {
            atualizado: true,
            ultimaAtualizacaoClima: agoraISO,
            clima: registroAposSalvar || climaPayload
        };
    }
}