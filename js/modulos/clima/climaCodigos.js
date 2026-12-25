export const MINIMO_ATUALIZACAO_CLIMA_MINUTOS = 120;
export const DIAS_PREVISAO_CLIMA = 7;

const CODIGOS_WMO = {
    0: {
        descricao: "Céu limpo",
        iconeDia: "bi-sun-fill",
        iconeNoite: "bi-moon-stars-fill",
        corDia: "text-warning",
        corNoite: "text-info-emphasis"
    },
    1: {
        descricao: "Predominantemente claro",
        iconeDia: "bi-sun",
        iconeNoite: "bi-moon-stars",
        corDia: "text-warning",
        corNoite: "text-info-emphasis"
    },
    2: {
        descricao: "Parcialmente nublado",
        iconeDia: "bi-cloud-sun-fill",
        iconeNoite: "bi-cloud-moon-fill",
        corDia: "text-warning-emphasis",
        corNoite: "text-secondary-emphasis"
    },
    3: {
        descricao: "Nublado",
        iconeDia: "bi-clouds-fill",
        iconeNoite: "bi-clouds-fill",
        corDia: "text-secondary",
        corNoite: "text-secondary"
    },
    45: {
        descricao: "Neblina",
        iconeDia: "bi-cloud-fog2-fill",
        iconeNoite: "bi-cloud-fog2-fill",
        corDia: "text-secondary",
        corNoite: "text-secondary"
    },
    48: {
        descricao: "Nevoeiro com geada",
        iconeDia: "bi-cloud-fog2-fill",
        iconeNoite: "bi-cloud-fog2-fill",
        corDia: "text-info-emphasis",
        corNoite: "text-info-emphasis"
    },
    51: {
        descricao: "Garoa leve",
        iconeDia: "bi-cloud-drizzle-fill",
        iconeNoite: "bi-cloud-drizzle-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    53: {
        descricao: "Garoa moderada",
        iconeDia: "bi-cloud-drizzle-fill",
        iconeNoite: "bi-cloud-drizzle-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    55: {
        descricao: "Garoa intensa",
        iconeDia: "bi-cloud-drizzle-fill",
        iconeNoite: "bi-cloud-drizzle-fill",
        corDia: "text-primary",
        corNoite: "text-primary"
    },
    56: {
        descricao: "Garoa congelante leve",
        iconeDia: "bi-cloud-sleet-fill",
        iconeNoite: "bi-cloud-sleet-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    57: {
        descricao: "Garoa congelante forte",
        iconeDia: "bi-cloud-sleet-fill",
        iconeNoite: "bi-cloud-sleet-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    61: {
        descricao: "Chuva leve",
        iconeDia: "bi-cloud-rain-fill",
        iconeNoite: "bi-cloud-rain-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    63: {
        descricao: "Chuva moderada",
        iconeDia: "bi-cloud-rain-fill",
        iconeNoite: "bi-cloud-rain-fill",
        corDia: "text-primary",
        corNoite: "text-primary"
    },
    65: {
        descricao: "Chuva forte",
        iconeDia: "bi-cloud-rain-heavy-fill",
        iconeNoite: "bi-cloud-rain-heavy-fill",
        corDia: "text-primary",
        corNoite: "text-primary"
    },
    66: {
        descricao: "Chuva congelante leve",
        iconeDia: "bi-cloud-sleet-fill",
        iconeNoite: "bi-cloud-sleet-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    67: {
        descricao: "Chuva congelante forte",
        iconeDia: "bi-cloud-sleet-fill",
        iconeNoite: "bi-cloud-sleet-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    71: {
        descricao: "Neve leve",
        iconeDia: "bi-cloud-snow-fill",
        iconeNoite: "bi-cloud-snow-fill",
        corDia: "text-light",
        corNoite: "text-light"
    },
    73: {
        descricao: "Neve moderada",
        iconeDia: "bi-cloud-snow-fill",
        iconeNoite: "bi-cloud-snow-fill",
        corDia: "text-light",
        corNoite: "text-light"
    },
    75: {
        descricao: "Neve forte",
        iconeDia: "bi-cloud-snow-fill",
        iconeNoite: "bi-cloud-snow-fill",
        corDia: "text-light",
        corNoite: "text-light"
    },
    77: {
        descricao: "Grãos de neve",
        iconeDia: "bi-cloud-snow",
        iconeNoite: "bi-cloud-snow",
        corDia: "text-light",
        corNoite: "text-light"
    },
    80: {
        descricao: "Pancadas de chuva leves",
        iconeDia: "bi-cloud-rain-fill",
        iconeNoite: "bi-cloud-rain-fill",
        corDia: "text-info",
        corNoite: "text-info"
    },
    81: {
        descricao: "Pancadas de chuva moderadas",
        iconeDia: "bi-cloud-rain-fill",
        iconeNoite: "bi-cloud-rain-fill",
        corDia: "text-primary",
        corNoite: "text-primary"
    },
    82: {
        descricao: "Pancadas de chuva fortes",
        iconeDia: "bi-cloud-rain-heavy-fill",
        iconeNoite: "bi-cloud-rain-heavy-fill",
        corDia: "text-primary",
        corNoite: "text-primary"
    },
    85: {
        descricao: "Pancadas de neve leves",
        iconeDia: "bi-cloud-snow-fill",
        iconeNoite: "bi-cloud-snow-fill",
        corDia: "text-light",
        corNoite: "text-light"
    },
    86: {
        descricao: "Pancadas de neve fortes",
        iconeDia: "bi-cloud-snow-fill",
        iconeNoite: "bi-cloud-snow-fill",
        corDia: "text-light",
        corNoite: "text-light"
    },
    95: {
        descricao: "Tempestade",
        iconeDia: "bi-cloud-lightning-fill",
        iconeNoite: "bi-cloud-lightning-fill",
        corDia: "text-warning",
        corNoite: "text-warning"
    },
    96: {
        descricao: "Tempestade com granizo leve",
        iconeDia: "bi-cloud-lightning-rain-fill",
        iconeNoite: "bi-cloud-lightning-rain-fill",
        corDia: "text-warning",
        corNoite: "text-warning"
    },
    99: {
        descricao: "Tempestade com granizo forte",
        iconeDia: "bi-cloud-lightning-rain-fill",
        iconeNoite: "bi-cloud-lightning-rain-fill",
        corDia: "text-warning",
        corNoite: "text-warning"
    }
};

export function obterInfoClima(weatherCode, isDay = 1) {
    const codigo = Number(weatherCode);
    const info = Number.isFinite(codigo) ? CODIGOS_WMO[codigo] : null;

    if (!info) {
        return {
            descricao: "Previsão indisponível",
            icone: "bi-cloud",
            cor: "text-secondary"
        };
    }

    const ehDia = isDay === 1 || isDay === true || isDay === undefined || isDay === null;
    return {
        descricao: info.descricao,
        icone: ehDia ? info.iconeDia : info.iconeNoite,
        cor: ehDia ? info.corDia : info.corNoite
    };
}

export function normalizarIntervaloClima(valorMinutos) {
    const numero = Number(valorMinutos);
    if (!Number.isFinite(numero) || numero < MINIMO_ATUALIZACAO_CLIMA_MINUTOS) {
        return MINIMO_ATUALIZACAO_CLIMA_MINUTOS;
    }
    return Math.round(numero);
}
