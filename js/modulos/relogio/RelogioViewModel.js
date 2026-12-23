import { ConfiguracaoViewModel } from "../configuracoes/ConfiguracaoViewModel.js";

export const CORES_PADRAO_RELOGIO = {
    corSol: '#e0e025',
    corPlanetaHora: '#1d52a8',
    corPlanetaMinuto: '#f97316',
    corPlanetaSegundo: '#808080'
};

export class RelogioViewModel {
    constructor(configVM = new ConfiguracaoViewModel()) {
        this.configVM = configVM;
        this.relogio = {};
    }

    async obterCores() {
        try {
            const lista = await this.configVM.obterConfiguracoes();
            const config = Array.isArray(lista) ? lista[0] : lista;

            return {
                corSol: config?.corSol || CORES_PADRAO_RELOGIO.corSol,
                corPlanetaHora: config?.corPlanetaHora || CORES_PADRAO_RELOGIO.corPlanetaHora,
                corPlanetaMinuto: config?.corPlanetaMinuto || CORES_PADRAO_RELOGIO.corPlanetaMinuto,
                corPlanetaSegundo: config?.corPlanetaSegundo || CORES_PADRAO_RELOGIO.corPlanetaSegundo
            };
        } catch {
            return { ...CORES_PADRAO_RELOGIO };
        }
    }

    calcularCorTexto(hex) {
        const limpo = String(hex || '').replace('#', '');
        if (limpo.length !== 6) return '#000000';

        const r = parseInt(limpo.slice(0, 2), 16);
        const g = parseInt(limpo.slice(2, 4), 16);
        const b = parseInt(limpo.slice(4, 6), 16);
        const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        return luminancia > 0.55 ? '#000000' : '#ffffff';
    }

    async *atualizaRelogio() {
        while (true) {
            const now = new Date();

            const seconds = now.getSeconds();
            const minutes = now.getMinutes();
            const hours = now.getHours();

            const horaFormatada = String(hours).padStart(2, '0');
            const minutoFormatado = String(minutes).padStart(2, '0');
            const segundoFormatado = String(seconds).padStart(2, '0');

            this.relogio = { horaFormatada, minutoFormatado, segundoFormatado, hours, minutes, seconds };

            yield this.relogio;
            await new Promise((resolve) => setTimeout(resolve, 1000));
        }
    }

    calculaPonteiros(relogio) {
        // Planetas iniciam no topo (12h = 0deg), girando no sentido horário como ponteiros reais
        const secondsDegrees = (relogio.seconds / 60) * 360;
        const minutesDegrees = (relogio.minutes / 60) * 360 + (relogio.seconds / 60) * 6;
        const hoursDegrees = ((relogio.hours % 12) / 12) * 360 + (relogio.minutes / 60) * 30;

        return { secondsDegrees, minutesDegrees, hoursDegrees };
    }
}