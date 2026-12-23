export class RelogioView {
    constructor(vm) {
        this.vm = vm;
    }  

    async exibirRelogio(elementoId) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

         elementoDestino.innerHTML = '';

        const cores = await this.vm.obterCores();

        const sistemaSolar = document.createElement('div');
        sistemaSolar.classList.add('sistema-solar');
        sistemaSolar.style.setProperty('--cor-sol', cores.corSol);
        sistemaSolar.style.setProperty('--cor-planeta-hora', cores.corPlanetaHora);
        sistemaSolar.style.setProperty('--cor-planeta-minuto', cores.corPlanetaMinuto);
        sistemaSolar.style.setProperty('--cor-planeta-segundo', cores.corPlanetaSegundo);

        const orbitaHora = document.createElement('div');
        orbitaHora.classList.add('orbita', 'hora');

        const rotacaoHora = document.createElement('div');
        rotacaoHora.classList.add('rotacao', 'hora');

        const globoHora = document.createElement('div');
        globoHora.classList.add('globo', 'hora');
        globoHora.id = 'hour';
        globoHora.title = 'Hora';

        const orbitaMinuto = document.createElement('div');
        orbitaMinuto.classList.add('orbita', 'minuto');

        const rotacaoMinuto = document.createElement('div');
        rotacaoMinuto.classList.add('rotacao', 'minuto');

        const globoMinuto = document.createElement('div');
        globoMinuto.classList.add('globo', 'minuto');
        globoMinuto.id = 'minute';
        globoMinuto.title = 'Minutos';

        const orbitaSegundo = document.createElement('div');
        orbitaSegundo.classList.add('orbita', 'segundo');

        const rotacaoSegundo = document.createElement('div');
        rotacaoSegundo.classList.add('rotacao', 'segundo');

        const globoSegundo = document.createElement('div');
        globoSegundo.classList.add('globo', 'segundo');
        globoSegundo.id = 'second';
        globoSegundo.title = 'Segundos';

        const divRelogio = document.createElement('div');
        divRelogio.classList.add('relogio');
        divRelogio.id = 'relogio-digital';
        divRelogio.style.color = this.vm.calcularCorTexto(cores.corSol);

        rotacaoHora.appendChild(globoHora);
        orbitaHora.appendChild(rotacaoHora);

        rotacaoMinuto.appendChild(globoMinuto);
        orbitaMinuto.appendChild(rotacaoMinuto);

        rotacaoSegundo.appendChild(globoSegundo);
        orbitaSegundo.appendChild(rotacaoSegundo);

        sistemaSolar.appendChild(orbitaHora);
        sistemaSolar.appendChild(orbitaMinuto);
        sistemaSolar.appendChild(orbitaSegundo);
        sistemaSolar.appendChild(divRelogio);

        elementoDestino.appendChild(sistemaSolar); 
        
        for await (const valores of this.vm.atualizaRelogio()) {
            if (!elementoDestino.isConnected) {
                return;
            }

            divRelogio.textContent = `${valores.horaFormatada}:${valores.minutoFormatado}:${valores.segundoFormatado}`;
            const { secondsDegrees, minutesDegrees, hoursDegrees } = this.vm.calculaPonteiros(valores);
            rotacaoSegundo.style.transform = `rotate(${secondsDegrees}deg)`;
            rotacaoMinuto.style.transform = `rotate(${minutesDegrees}deg)`;
            rotacaoHora.style.transform = `rotate(${hoursDegrees}deg)`;
        }
    }
}