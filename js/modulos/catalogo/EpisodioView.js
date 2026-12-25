import utils from "../../Utils/utils.js"

export class EpisodioView {
        constructor(vm) {
        this.vm = vm;
    }   

    // Gera o HTML de um episódio
    renderizarItemEpisodio(episodio) {
        const epNum = episodio.numero_episodio ?? 'N/A';
        const epNome = episodio.titulo_episodio ?? 'Sem título';
        const epIdTMDB = episodio.id_tmdb_episodio ?? episodio.idTMDB ?? '';
        const epId = episodio.id ?? null;
        const epEstreiaRaw = episodio.exibicao_episodios || episodio.estreia || '';
        const epDuracaoRaw = episodio.duracao_episodio ?? episodio.duracao ?? null;
        const epVotosRaw = episodio.media_votos_episodio ?? episodio.votos ?? null;

        const itemDiv = document.createElement('div');
        itemDiv.className = 'list-group-item list-group-item-action gap-3 py-2 item-episodio';
        itemDiv.setAttribute('data-id', epId ?? '');
        itemDiv.setAttribute('data-episodio', epNum);
        itemDiv.setAttribute('data-epidtmdb', epIdTMDB);
        itemDiv.setAttribute('data-epnumero', epNum);
        itemDiv.setAttribute('data-estreia', epEstreiaRaw && epEstreiaRaw !== 'N/A' ? (epEstreiaRaw instanceof Date ? epEstreiaRaw.toISOString() : String(epEstreiaRaw)) : '');
        itemDiv.setAttribute('data-duracao', Number(epDuracaoRaw) || 0);
        itemDiv.setAttribute('data-votos', Number(epVotosRaw) || 0);

        const flexDiv = document.createElement('div');
        flexDiv.className = 'd-flex gap-2 justify-content-between align-items-center flex-wrap';

        const leftDiv = document.createElement('div');
        leftDiv.className = 'd-flex align-items-center gap-2';

        const checkbox = document.createElement('input');
        checkbox.className = 'form-check-input mt-0 chk-episodio-assistido';
        checkbox.type = 'checkbox';
        checkbox.checked = Boolean(episodio.assistido);

        // Evento 'change' para atualizar contador e persistir no banco quando o episódio já tem ID
        checkbox.addEventListener('change', async () => {
            const totalMarcados = document.querySelectorAll('#accordionTemporadas input.chk-episodio-assistido:checked').length;
            const inputAssistidos = document.getElementById('assistidos-adicionar');
            if (inputAssistidos) inputAssistidos.value = totalMarcados;

            if (epId) {
                try {
                    await this.vm.atualizarEpisodioAssistido(epId, checkbox.checked);
                } catch (err) {
                    console.error('Erro ao salvar status do episódio:', err);
                }
            }
        });

        const badgeNum = document.createElement('span');
        badgeNum.className = 'badge bg-secondary-subtle text-body-emphasis tabular-nums';
        badgeNum.textContent = `E${epNum}`;

        const titulo = document.createElement('h6');
        titulo.className = 'mb-0 titulo-episodio';
        titulo.textContent = epNome;

        const metaDiv = document.createElement('div');
        metaDiv.className = 'd-flex align-items-center gap-3 small flex-wrap';

        const containerDuracao = document.createElement('small');
        containerDuracao.className = 'text-body-secondary';
        containerDuracao.textContent = 'Duração: ';
        const smallDuracao = document.createElement('span');
        smallDuracao.className = 'duracao-episodio tabular-nums';
        smallDuracao.textContent = Number(epDuracaoRaw) > 0 ? `${epDuracaoRaw} min` : 'N/A';
        containerDuracao.appendChild(smallDuracao);
        
        const containerExibicao = document.createElement('small');
        containerExibicao.className = 'text-body-secondary';
        containerExibicao.textContent = 'Estreia: ';
        const smallExibicao = document.createElement('span');
        smallExibicao.className = 'exibicao-episodio tabular-nums';
        smallExibicao.textContent = utils.formatarDataBR(epEstreiaRaw) || 'N/A';
        containerExibicao.appendChild(smallExibicao);

        const containerVotos = document.createElement('span');
        containerVotos.className = 'small text-body-secondary';
        containerVotos.textContent = 'TMDB: ';
        const spanVotos = document.createElement('span');
        spanVotos.className = 'badge text-bg-warning votos-episodio tabular-nums';
        spanVotos.textContent = Number(epVotosRaw) > 0 ? Number(epVotosRaw).toFixed(1) : 'N/A';
        containerVotos.appendChild(spanVotos);

        const containerSinopse = document.createElement('div');
        containerSinopse.className = 'mt-1';

        const pSinopse = document.createElement('p');
        pSinopse.className = 'mb-0 small text-body-secondary sinopse-episodio';
        pSinopse.textContent = episodio.sinopse_episodio || episodio.sinopse || 'Sinopse indisponível.';

        containerSinopse.appendChild(pSinopse);
        metaDiv.appendChild(containerDuracao);
        metaDiv.appendChild(containerExibicao);
        metaDiv.appendChild(containerVotos);
        leftDiv.appendChild(checkbox);
        leftDiv.appendChild(badgeNum);
        leftDiv.appendChild(titulo);
        flexDiv.appendChild(leftDiv);
        flexDiv.appendChild(metaDiv);
        itemDiv.appendChild(flexDiv);
        itemDiv.appendChild(containerSinopse);

        return itemDiv;
    }
}
