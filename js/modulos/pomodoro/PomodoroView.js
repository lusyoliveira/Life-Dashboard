import {
    CICLOS_PARA_INTERVALO_LONGO,
    MAX_FOCO_MINUTOS,
    MAX_INTERVALO_CURTO_MINUTOS,
    MAX_INTERVALO_LONGO_MINUTOS,
    MIN_FOCO_MINUTOS,
    MIN_INTERVALO_CURTO_MINUTOS,
    MIN_INTERVALO_LONGO_MINUTOS,
    MODOS_POMODORO,
    formatarTempoMMSS
} from './PomodoroViewModel.js';

const RAIO_ANEL = 54;
const CIRCUNFERENCIA_ANEL = 2 * Math.PI * RAIO_ANEL;

function tocarSinalConclusao() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.14);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
    } catch {
        // Ignora caso o navegador bloqueie áudio automático
    }
}

export class PomodoroView {
    constructor(vm) {
        this.vm = vm;
        this.intervalId = null;
        this.elementoId = 'pomodoro';
        this.mensagemAviso = '';
        this.avisoTimeoutId = null;
    }

    destruir() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        if (this.avisoTimeoutId) {
            clearTimeout(this.avisoTimeoutId);
            this.avisoTimeoutId = null;
        }
    }

    iniciarLoop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
        }
        this.intervalId = setInterval(() => {
            const container = document.getElementById(this.elementoId);
            if (!container) {
                this.destruir();
                return;
            }
            const resultado = this.vm.atualizarTick();
            if (resultado.concluiu) {
                this.pararLoop();
                tocarSinalConclusao();
                const msg = resultado.modoConcluido === 'foco'
                    ? `Foco concluído! Hora do ${MODOS_POMODORO[resultado.proximoModo].titulo.toLowerCase()}.`
                    : 'Intervalo concluído! Pronto para focar novamente.';
                this.mostrarAviso(msg);
                this.exibirPomodoro(this.elementoId);
                return;
            }
            this.atualizarDisplay();
        }, 250);
    }

    pararLoop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    mostrarAviso(texto) {
        this.mensagemAviso = texto;
        if (this.avisoTimeoutId) clearTimeout(this.avisoTimeoutId);
        this.avisoTimeoutId = setTimeout(() => {
            this.mensagemAviso = '';
            const avisoEl = document.getElementById('pomodoro-aviso');
            if (avisoEl) {
                avisoEl.textContent = '';
                avisoEl.classList.add('d-none');
            }
        }, 6000);
    }

    atualizarDisplay() {
        const tempoEl = document.getElementById('pomodoro-tempo');
        const anelEl = document.getElementById('pomodoro-anel-progresso');
        if (tempoEl) {
            tempoEl.textContent = formatarTempoMMSS(this.vm.segundosRestantes);
        }
        if (anelEl) {
            const progresso = this.vm.obterProgresso();
            const offset = CIRCUNFERENCIA_ANEL * (1 - progresso);
            anelEl.style.strokeDashoffset = String(offset);
        }
    }

    exibirPomodoro(elementoId = 'pomodoro') {
        this.elementoId = elementoId;
        const container = document.getElementById(elementoId);
        if (!container) return;

        container.innerHTML = '';
        const infoModo = MODOS_POMODORO[this.vm.modo] || MODOS_POMODORO.foco;

        // Cabeçalho
        const titulo = document.createElement('h4');
        titulo.className = 'fst-italic mb-3';
        titulo.textContent = 'Pomodoro';

        // Seletor de modo (Foco / Curto / Longo)
        const grupoModos = document.createElement('div');
        grupoModos.className = 'btn-group btn-group-sm w-100 mb-3';
        grupoModos.setAttribute('role', 'group');
        grupoModos.setAttribute('aria-label', 'Modos do Pomodoro');

        Object.values(MODOS_POMODORO).forEach((modo) => {
            const ativo = this.vm.modo === modo.chave;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = ativo ? 'btn btn-primary' : 'btn btn-outline-secondary';
            btn.textContent = modo.label;
            btn.addEventListener('click', () => {
                this.pararLoop();
                this.mensagemAviso = '';
                this.vm.selecionarModo(modo.chave);
                this.exibirPomodoro(this.elementoId);
            });
            grupoModos.appendChild(btn);
        });

        // Anel SVG + temporizador MM:SS
        const ringWrapper = document.createElement('div');
        ringWrapper.className = `pomodoro-ring-wrap mx-auto mb-3 ${infoModo.corClasse}`;

        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', '0 0 128 128');
        svg.classList.add('pomodoro-ring-svg');
        svg.setAttribute('aria-hidden', 'true');

        const circuloFundo = document.createElementNS(svgNS, 'circle');
        circuloFundo.setAttribute('cx', '64');
        circuloFundo.setAttribute('cy', '64');
        circuloFundo.setAttribute('r', String(RAIO_ANEL));
        circuloFundo.classList.add('pomodoro-ring-track');

        const circuloProgresso = document.createElementNS(svgNS, 'circle');
        circuloProgresso.id = 'pomodoro-anel-progresso';
        circuloProgresso.setAttribute('cx', '64');
        circuloProgresso.setAttribute('cy', '64');
        circuloProgresso.setAttribute('r', String(RAIO_ANEL));
        circuloProgresso.setAttribute('stroke-dasharray', String(CIRCUNFERENCIA_ANEL));
        circuloProgresso.setAttribute(
            'stroke-dashoffset',
            String(CIRCUNFERENCIA_ANEL * (1 - this.vm.obterProgresso()))
        );
        circuloProgresso.classList.add('pomodoro-ring-progress');

        svg.appendChild(circuloFundo);
        svg.appendChild(circuloProgresso);

        const centro = document.createElement('div');
        centro.className = 'pomodoro-ring-center';

        const tempoEl = document.createElement('div');
        tempoEl.id = 'pomodoro-tempo';
        tempoEl.className = 'pomodoro-tempo tabular-nums';
        tempoEl.textContent = formatarTempoMMSS(this.vm.segundosRestantes);

        const labelModo = document.createElement('div');
        labelModo.className = 'small text-body-secondary';
        labelModo.textContent = infoModo.titulo;

        centro.appendChild(tempoEl);
        centro.appendChild(labelModo);
        ringWrapper.appendChild(svg);
        ringWrapper.appendChild(centro);

        // Aviso de conclusão
        const avisoEl = document.createElement('div');
        avisoEl.id = 'pomodoro-aviso';
        avisoEl.className = this.mensagemAviso
            ? 'small text-success mb-2 fw-semibold'
            : 'small text-success mb-2 fw-semibold d-none';
        avisoEl.textContent = this.mensagemAviso;

        // Botões de controle
        const controles = document.createElement('div');
        controles.className = 'd-flex justify-content-center align-items-center gap-2 mb-3';

        const btnPrincipal = document.createElement('button');
        btnPrincipal.type = 'button';
        btnPrincipal.id = 'pomodoro-btn-toggle';
        btnPrincipal.className = this.vm.executando ? 'btn btn-warning btn-sm px-3' : 'btn btn-primary btn-sm px-3';
        btnPrincipal.innerHTML = this.vm.executando
            ? '<i class="bi bi-pause-fill me-1"></i>Pausar'
            : '<i class="bi bi-play-fill me-1"></i>Iniciar';
        btnPrincipal.addEventListener('click', () => {
            if (this.vm.executando) {
                this.vm.pausar();
                this.pararLoop();
            } else {
                this.mensagemAviso = '';
                this.vm.iniciar();
                this.iniciarLoop();
            }
            this.exibirPomodoro(this.elementoId);
        });

        const btnReiniciar = document.createElement('button');
        btnReiniciar.type = 'button';
        btnReiniciar.id = 'pomodoro-btn-reset';
        btnReiniciar.className = 'btn btn-outline-secondary btn-sm';
        btnReiniciar.title = 'Reiniciar tempo atual';
        btnReiniciar.setAttribute('aria-label', 'Reiniciar tempo atual');
        btnReiniciar.innerHTML = '<i class="bi bi-arrow-counterclockwise"></i>';
        btnReiniciar.addEventListener('click', () => {
            this.pararLoop();
            this.mensagemAviso = '';
            this.vm.reiniciar();
            this.exibirPomodoro(this.elementoId);
        });

        const btnPular = document.createElement('button');
        btnPular.type = 'button';
        btnPular.id = 'pomodoro-btn-skip';
        btnPular.className = 'btn btn-outline-secondary btn-sm';
        btnPular.title = 'Ir para a próxima etapa';
        btnPular.setAttribute('aria-label', 'Ir para a próxima etapa');
        btnPular.innerHTML = '<i class="bi bi-skip-end-fill"></i>';
        btnPular.addEventListener('click', () => {
            this.pararLoop();
            this.mensagemAviso = '';
            this.vm.avancarFase(false);
            this.exibirPomodoro(this.elementoId);
        });

        controles.appendChild(btnPrincipal);
        controles.appendChild(btnReiniciar);
        controles.appendChild(btnPular);

        // Ajuste de durações (foco 25–40 min, curto 5–10 min, longo 15–30 min)
        const configGrid = document.createElement('div');
        configGrid.className = 'row g-2 text-start border-top pt-3 mb-2';

        const criarCampoDuracao = ({ id, label, chave, min, max, valor }) => {
            const col = document.createElement('div');
            col.className = 'col-4';

            const lbl = document.createElement('label');
            lbl.htmlFor = id;
            lbl.className = 'form-label small text-body-secondary mb-1 d-block text-center';
            lbl.textContent = label;

            const input = document.createElement('input');
            input.type = 'number';
            input.id = id;
            input.className = 'form-control form-control-sm text-center tabular-nums';
            input.min = String(min);
            input.max = String(max);
            input.step = '1';
            input.value = String(valor);
            input.disabled = this.vm.executando;
            input.title = `Entre ${min} e ${max} minutos`;

            input.addEventListener('change', () => {
                const ajustado = this.vm.definirDuracao(chave, input.value);
                if (ajustado !== null) {
                    input.value = String(ajustado);
                    this.atualizarDisplay();
                }
            });

            col.appendChild(lbl);
            col.appendChild(input);
            return col;
        };

        configGrid.appendChild(criarCampoDuracao({
            id: 'pomodoro-min-foco',
            label: `Foco`,
            chave: 'foco',
            min: MIN_FOCO_MINUTOS,
            max: MAX_FOCO_MINUTOS,
            valor: this.vm.config.foco
        }));
        configGrid.appendChild(criarCampoDuracao({
            id: 'pomodoro-min-curto',
            label: `Curto`,
            chave: 'curto',
            min: MIN_INTERVALO_CURTO_MINUTOS,
            max: MAX_INTERVALO_CURTO_MINUTOS,
            valor: this.vm.config.curto
        }));
        configGrid.appendChild(criarCampoDuracao({
            id: 'pomodoro-min-longo',
            label: `Longo`,
            chave: 'longo',
            min: MIN_INTERVALO_LONGO_MINUTOS,
            max: MAX_INTERVALO_LONGO_MINUTOS,
            valor: this.vm.config.longo
        }));

        const dica = document.createElement('div');
        dica.className = 'small text-body-secondary text-center mb-2';
        dica.textContent = `Foco: ${MIN_FOCO_MINUTOS}–${MAX_FOCO_MINUTOS} min`;

        // Progresso de ciclos diários
        const rodape = document.createElement('div');
        rodape.className = 'd-flex justify-content-between align-items-center border-top pt-2 small text-body-secondary';

        const textoCiclos = document.createElement('span');
        textoCiclos.className = 'tabular-nums';
        textoCiclos.textContent = `Ciclos hoje: ${this.vm.ciclosHoje}`;

        const indicadores = document.createElement('div');
        indicadores.className = 'd-flex align-items-center gap-1';
        indicadores.title = `Intervalo longo a cada ${CICLOS_PARA_INTERVALO_LONGO} ciclos`;
        const cicloAtualNoBloco = this.vm.ciclosHoje % CICLOS_PARA_INTERVALO_LONGO;
        const preenchidos = (this.vm.ciclosHoje > 0 && cicloAtualNoBloco === 0 && this.vm.modo === 'longo')
            ? CICLOS_PARA_INTERVALO_LONGO
            : cicloAtualNoBloco;

        for (let i = 0; i < CICLOS_PARA_INTERVALO_LONGO; i++) {
            const ponto = document.createElement('span');
            ponto.className = i < preenchidos
                ? 'pomodoro-ciclo-dot concluido'
                : 'pomodoro-ciclo-dot';
            indicadores.appendChild(ponto);
        }

        rodape.appendChild(textoCiclos);
        rodape.appendChild(indicadores);

        container.appendChild(titulo);
        container.appendChild(grupoModos);
        container.appendChild(ringWrapper);
        container.appendChild(avisoEl);
        container.appendChild(controles);
        container.appendChild(configGrid);
        container.appendChild(dica);
        container.appendChild(rodape);
    }
}
