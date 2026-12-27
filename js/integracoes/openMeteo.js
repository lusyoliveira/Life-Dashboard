import { ConfiguracaoViewModel } from '../modulos/configuracoes/ConfiguracaoViewModel.js';
import { DIAS_PREVISAO_CLIMA } from '../modulos/clima/climaCodigos.js';

const urlBaseClima = 'https://api.open-meteo.com/v1/forecast';
const urlBaseCidade = 'https://geocoding-api.open-meteo.com/v1/search';

async function carregarConfiguracaoAtual(configuracao) {
    if (configuracao) {
        return configuracao;
    }
    const cfvm = new ConfiguracaoViewModel();
    const lista = await cfvm.obterConfiguracoes();
    return Array.isArray(lista) ? lista[0] : null;
}

const apiOpenMeteo = {
    async obterClima(configuracao = null) {
        const dadosConfig = await carregarConfiguracaoAtual(configuracao);
        if (!dadosConfig || !Boolean(dadosConfig.ativaClima)) {
            return null;
        }

        const latitude = Number(dadosConfig.latitude);
        const longitude = Number(dadosConfig.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            throw new Error('Latitude e longitude inválidas nas configurações de clima.');
        }

        const parametroClima = {
            latitude: String(latitude),
            longitude: String(longitude),
            daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
            current: 'weather_code,temperature_2m,relative_humidity_2m,apparent_temperature,is_day,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,rain,showers,snowfall,cloud_cover,pressure_msl,surface_pressure',
            timeformat: 'iso8601',
            timezone: 'auto',
            forecast_days: String(DIAS_PREVISAO_CLIMA)
        };

        const queryClima = new URLSearchParams(parametroClima).toString();
        const urlClima = `${urlBaseClima}?${queryClima}`;

        const response = await fetch(urlClima);
        if (!response.ok) {
            throw new Error(`Erro ao consultar Open-Meteo (${response.status})`);
        }
        return await response.json();
    },

    async obterCidade(nomeCidade = null, configuracao = null) {
        const dadosConfig = await carregarConfiguracaoAtual(configuracao);
        if (!dadosConfig || !Boolean(dadosConfig.ativaClima)) {
            return null;
        }

        const cidade = String(nomeCidade ?? dadosConfig?.cidade ?? dadosConfig?.Cidade ?? '').trim();
        if (!cidade) {
            throw new Error('Informe o nome da cidade.');
        }

        const parametroCidade = {
            name: cidade,
            count: '5',
            language: 'pt',
            format: 'json'
        };

        const queryCidade = new URLSearchParams(parametroCidade).toString();
        const urlCidade = `${urlBaseCidade}?${queryCidade}`;

        const response = await fetch(urlCidade);
        if (!response.ok) {
            throw new Error(`Erro ao buscar cidade (${response.status})`);
        }
        return await response.json();
    }
};

export default apiOpenMeteo;