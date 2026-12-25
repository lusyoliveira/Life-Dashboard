export const MIN_FOCO_MINUTOS = 25;
export const MAX_FOCO_MINUTOS = 40;
export const PADRAO_FOCO_MINUTOS = 25;

export const MIN_INTERVALO_CURTO_MINUTOS = 5;
export const MAX_INTERVALO_CURTO_MINUTOS = 10;
export const PADRAO_INTERVALO_CURTO_MINUTOS = 5;

export const MIN_INTERVALO_LONGO_MINUTOS = 15;
export const MAX_INTERVALO_LONGO_MINUTOS = 30;
export const PADRAO_INTERVALO_LONGO_MINUTOS = 15;

export const CICLOS_PARA_INTERVALO_LONGO = 4;

const STORAGE_CONFIG_KEY = 'pomodoro_config';
const STORAGE_CICLOS_KEY = 'pomodoro_ciclos_hoje';

export const MODOS_POMODORO = {
    foco: {
        chave: 'foco',
        label: 'Foco',
        titulo: 'Tempo de Foco',
        corClasse: 'pomodoro-cor-foco'
    },
    curto: {
        chave: 'curto',
        label: 'Curto',
        titulo: 'Intervalo Curto',
        corClasse: 'pomodoro-cor-curto'
    },
    longo: {
        chave: 'longo',
        label: 'Longo',
        titulo: 'Intervalo Longo',
        corClasse: 'pomodoro-cor-longo'
    }
};

function limitar(valor, min, max, fallback) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return fallback;
    return Math.min(max, Math.max(min, Math.round(numero)));
}

export function normalizarMinutosFoco(valor) {
    return limitar(valor, MIN_FOCO_MINUTOS, MAX_FOCO_MINUTOS, PADRAO_FOCO_MINUTOS);
}

export function normalizarMinutosCurto(valor) {
    return limitar(valor, MIN_INTERVALO_CURTO_MINUTOS, MAX_INTERVALO_CURTO_MINUTOS, PADRAO_INTERVALO_CURTO_MINUTOS);
}

export function normalizarMinutosLongo(valor) {
    return limitar(valor, MIN_INTERVALO_LONGO_MINUTOS, MAX_INTERVALO_LONGO_MINUTOS, PADRAO_INTERVALO_LONGO_MINUTOS);
}

export function formatarTempoMMSS(segundosTotais) {
    const segs = Math.max(0, Math.ceil(Number(segundosTotais) || 0));
    const minutos = Math.floor(segs / 60);
    const segundos = segs % 60;
    return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}

function obterDataHojeChave() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, '0');
    const dia = String(agora.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
}

export class PomodoroViewModel {
    constructor() {
        this.config = this.carregarConfig();
        this.ciclosHoje = this.carregarCiclosHoje();
        this.modo = 'foco';
        this.executando = false;
        this.segundosRestantes = this.obterDuracaoModoSegundos(this.modo);
        this.fimPrevistoMs = null;
    }

    carregarConfig() {
        try {
            const salvo = JSON.parse(localStorage.getItem(STORAGE_CONFIG_KEY) || 'null');
            if (salvo && typeof salvo === 'object') {
                return {
                    foco: normalizarMinutosFoco(salvo.foco),
                    curto: normalizarMinutosCurto(salvo.curto),
                    longo: normalizarMinutosLongo(salvo.longo)
                };
            }
        } catch {
            // Usa valores padrão caso o localStorage esteja indisponível ou inválido
        }
        return {
            foco: PADRAO_FOCO_MINUTOS,
            curto: PADRAO_INTERVALO_CURTO_MINUTOS,
            longo: PADRAO_INTERVALO_LONGO_MINUTOS
        };
    }

    salvarConfig() {
        try {
            localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(this.config));
        } catch {
            // Ignora falhas de armazenamento
        }
    }

    carregarCiclosHoje() {
        try {
            const salvo = JSON.parse(localStorage.getItem(STORAGE_CICLOS_KEY) || 'null');
            const hoje = obterDataHojeChave();
            if (salvo && salvo.data === hoje && Number.isFinite(Number(salvo.total))) {
                return Math.max(0, Math.floor(Number(salvo.total)));
            }
        } catch {
            // Ignora erros de leitura
        }
        return 0;
    }

    salvarCiclosHoje() {
        try {
            localStorage.setItem(
                STORAGE_CICLOS_KEY,
                JSON.stringify({ data: obterDataHojeChave(), total: this.ciclosHoje })
            );
        } catch {
            // Ignora falhas de armazenamento
        }
    }

    obterDuracaoModoMinutos(modo = this.modo) {
        if (modo === 'curto') return this.config.curto;
        if (modo === 'longo') return this.config.longo;
        return this.config.foco;
    }

    obterDuracaoModoSegundos(modo = this.modo) {
        return this.obterDuracaoModoMinutos(modo) * 60;
    }

    obterProgresso() {
        const total = this.obterDuracaoModoSegundos(this.modo);
        if (total <= 0) return 0;
        const decorrido = total - this.segundosRestantes;
        return Math.min(1, Math.max(0, decorrido / total));
    }

    definirDuracao(modo, minutos) {
        let valorNormalizado;
        if (modo === 'foco') {
            valorNormalizado = normalizarMinutosFoco(minutos);
            this.config.foco = valorNormalizado;
        } else if (modo === 'curto') {
            valorNormalizado = normalizarMinutosCurto(minutos);
            this.config.curto = valorNormalizado;
        } else if (modo === 'longo') {
            valorNormalizado = normalizarMinutosLongo(minutos);
            this.config.longo = valorNormalizado;
        } else {
            return null;
        }

        this.salvarConfig();

        if (!this.executando && this.modo === modo) {
            this.segundosRestantes = valorNormalizado * 60;
        }

        return valorNormalizado;
    }

    selecionarModo(novoModo) {
        if (!MODOS_POMODORO[novoModo]) return;
        this.modo = novoModo;
        this.executando = false;
        this.fimPrevistoMs = null;
        this.segundosRestantes = this.obterDuracaoModoSegundos(novoModo);
    }

    iniciar(agoraMs = Date.now()) {
        if (this.executando) return;
        if (this.segundosRestantes <= 0) {
            this.segundosRestantes = this.obterDuracaoModoSegundos(this.modo);
        }
        this.executando = true;
        this.fimPrevistoMs = agoraMs + this.segundosRestantes * 1000;
    }

    pausar(agoraMs = Date.now()) {
        if (!this.executando) return;
        if (this.fimPrevistoMs !== null) {
            this.segundosRestantes = Math.max(0, Math.ceil((this.fimPrevistoMs - agoraMs) / 1000));
        }
        this.executando = false;
        this.fimPrevistoMs = null;
    }

    reiniciar() {
        this.executando = false;
        this.fimPrevistoMs = null;
        this.segundosRestantes = this.obterDuracaoModoSegundos(this.modo);
    }

    atualizarTick(agoraMs = Date.now()) {
        if (!this.executando || this.fimPrevistoMs === null) {
            return { concluiu: false, modoConcluido: null, proximoModo: this.modo };
        }

        const restante = Math.max(0, Math.ceil((this.fimPrevistoMs - agoraMs) / 1000));
        this.segundosRestantes = restante;

        if (restante > 0) {
            return { concluiu: false, modoConcluido: null, proximoModo: this.modo };
        }

        return this.avancarFase(true);
    }

    avancarFase(registrarCiclo = false) {
        const modoConcluido = this.modo;
        let proximoModo = 'foco';

        if (modoConcluido === 'foco') {
            if (registrarCiclo) {
                this.ciclosHoje += 1;
                this.salvarCiclosHoje();
            }
            const ehLongo = this.ciclosHoje > 0 && this.ciclosHoje % CICLOS_PARA_INTERVALO_LONGO === 0;
            proximoModo = ehLongo ? 'longo' : 'curto';
        } else {
            proximoModo = 'foco';
        }

        this.selecionarModo(proximoModo);
        return { concluiu: true, modoConcluido, proximoModo };
    }
}
