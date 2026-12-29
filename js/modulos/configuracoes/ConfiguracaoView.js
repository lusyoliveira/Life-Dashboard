import { abrirModalAcao } from "../../Utils/modal.js";

export class ConfiguracaoView {
    constructor(vm) {
        this.vm = vm;
    }

        formatarDataParaInput(data) {

        if (!data) {
            return '';
        }

        const dataConvertida = new Date(data);

        if (Number.isNaN(dataConvertida.getTime())) {
            console.warn('Data inválida:', data);
            return '';
        }

        return dataConvertida.toISOString().slice(0, 16);
    };

    formatarUltimaAtualizacaoClima(valor) {
        if (!valor) {
            return 'Última atualização do clima: ainda não realizada.';
        }
        const data = new Date(valor);
        if (Number.isNaN(data.getTime())) {
            return 'Última atualização do clima: ainda não realizada.';
        }
        return `Última atualização do clima: ${data.toLocaleString('pt-BR')}`;
    }

    formatarUltimaSincronizacaoMAL(valor) {
        if (!valor) {
            return 'Última sincronização com o MyAnimeList: ainda não realizada.';
        }
        const data = new Date(valor);
        if (Number.isNaN(data.getTime())) {
            return 'Última sincronização com o MyAnimeList: ainda não realizada.';
        }
        return `Última sincronização com o MyAnimeList: ${data.toLocaleString('pt-BR')}`;
    }

    mostrarFeedbackMAL(mensagem, tipo = 'info') {
        const el = document.getElementById('mal-feedback');
        if (!el) return;
        if (!mensagem) {
            el.className = 'alert py-2 px-3 small d-none mt-2 mb-0';
            el.textContent = '';
            return;
        }
        el.className = `alert alert-${tipo} py-2 px-3 small mt-2 mb-0`;
        el.textContent = mensagem;
    }

    atualizarStatusVisualMAL(status = {}, configuracoes = null) {
        const statusEl = document.getElementById('mal-status-conexao');
        const ultimaEl = document.getElementById('mal-ultima-sincronizacao');
        const btnConectar = document.getElementById('btn-conectar-mal');
        const btnDesconectar = document.getElementById('btn-desconectar-mal');
        const btnSincronizar = document.getElementById('btn-sincronizar-mal');
        const btnSincronizarCompleta = document.getElementById('btn-sincronizar-mal-completa');
        const callbackEl = document.getElementById('mal-callback-url');

        const ativa = Boolean(status?.ativaMAL ?? configuracoes?.ativaMAL);
        const conectado = Boolean(status?.connected);
        const usuario = String(status?.username ?? configuracoes?.usuarioMAL ?? '').trim();
        const temClientId = Boolean(status?.temClientId ?? String(configuracoes?.chaveMAL || '').trim());
        const ultima = status?.ultimaSincronizacaoMAL ?? configuracoes?.ultimaSincronizacaoMAL ?? null;

        if (callbackEl) {
            callbackEl.textContent = status?.redirectUri || `${window.location.origin}/auth/callback`;
        }

        if (statusEl) {
            if (status?.erroBackend) {
                statusEl.textContent = status.erroBackend;
                statusEl.className = 'form-text text-danger fw-medium mb-2';
            } else if (!ativa) {
                statusEl.textContent = 'Integração desativada — nenhuma requisição é enviada à API do MyAnimeList.';
                statusEl.className = 'form-text text-body-secondary mb-2';
            } else if (conectado) {
                statusEl.textContent = usuario
                    ? `Conectado como @${usuario} (leitura, edição e remoção bidirecional ativas).`
                    : 'Conta conectada (leitura, edição e remoção bidirecional ativas).';
                statusEl.className = 'form-text text-success fw-medium mb-2';
            } else if (temClientId && usuario) {
                statusEl.textContent = `Pronto para sincronizar a lista pública de @${usuario}. Conecte via OAuth se quiser editar e excluir de volta no MyAnimeList.`;
                statusEl.className = 'form-text text-info mb-2';
            } else if (temClientId) {
                statusEl.textContent = 'Client ID informado. Preencha o usuário para leitura pública ou clique em Conectar conta.';
                statusEl.className = 'form-text text-body-secondary mb-2';
            } else {
                statusEl.textContent = 'Desconectado. Informe o Client ID e salve para habilitar a sincronização.';
                statusEl.className = 'form-text text-body-secondary mb-2';
            }
        }

        if (ultimaEl) {
            ultimaEl.textContent = this.formatarUltimaSincronizacaoMAL(ultima);
        }

        const bloqueadoBackend = Boolean(status?.erroBackend);
        if (btnConectar) {
            btnConectar.classList.toggle('d-none', conectado);
            btnConectar.disabled = bloqueadoBackend || !ativa || !temClientId;
        }
        if (btnDesconectar) {
            btnDesconectar.classList.toggle('d-none', !conectado);
            btnDesconectar.disabled = bloqueadoBackend;
        }
        const podeSincronizar = !bloqueadoBackend && ativa && (conectado || (temClientId && Boolean(usuario)));
        if (btnSincronizar) {
            btnSincronizar.disabled = !podeSincronizar;
        }
        if (btnSincronizarCompleta) {
            btnSincronizarCompleta.disabled = !podeSincronizar;
        }
    }

        async carregarConfiguracoes() {
        const configuracoes = (await this.vm.obterConfiguracoes())[0];

        // Contagem
        document.getElementById('data-contagem').value =
            new Date(configuracoes.dataContagem).toISOString().slice(0, 16);

        document.getElementById('descricao-contagem').value =
            configuracoes.descricaoContagem ?? "";

        // MyAnimeList
        const switchMAL = document.getElementById('habilitar-mal');
        const credMAL = document.getElementById('credencial-mal');
        const userMAL = document.getElementById('usuario-mal');
        if (switchMAL) switchMAL.checked = Boolean(configuracoes.ativaMAL);
        if (credMAL) credMAL.value = configuracoes.chaveMAL ?? "";
        if (userMAL) userMAL.value = configuracoes.usuarioMAL ?? "";
        const ultimaMALEl = document.getElementById('mal-ultima-sincronizacao');
        if (ultimaMALEl) {
            ultimaMALEl.textContent = this.formatarUltimaSincronizacaoMAL(
                configuracoes.ultimaSincronizacaoMAL
            );
        }

        // Google
        const switchGoogle = document.getElementById('habilitar-google');
        const credGoogle = document.getElementById('credencial-google');
        if (switchGoogle) switchGoogle.checked = Boolean(configuracoes.ativaGoogle);
        if (credGoogle) credGoogle.value = configuracoes.chaveGoogle ?? "";

        // Outlook
        const switchOutlook = document.getElementById('habilitar-outlook');
        const credOutlook = document.getElementById('credencial-outlook');
        if (switchOutlook) switchOutlook.checked = Boolean(configuracoes.ativaOutlook);
        if (credOutlook) credOutlook.value = configuracoes.chaveOutlook ?? "";

        // Clima
        document.getElementById('habilitar-clima').checked =
            Boolean(configuracoes.ativaClima);

        document.getElementById('cidade').value =
            configuracoes.cidade ?? "";

        document.getElementById('latitude').value =
            configuracoes.latitude ?? "";

        document.getElementById('longitude').value =
            configuracoes.longitude ?? "";

        document.getElementById('atualiza-clima').value =
            configuracoes.atualizaClima ?? "";

        const ultimaClimaEl = document.getElementById('clima-ultima-atualizacao');
        if (ultimaClimaEl) {
            ultimaClimaEl.textContent = this.formatarUltimaAtualizacaoClima(
                configuracoes.ultimaAtualizacaoClima
            );
        }

        // TMDB
        document.getElementById('habilitar-tmdb').checked =
            Boolean(configuracoes.ativaTMDB);
        document.getElementById('credencial-tmdb').value =
            configuracoes.chaveTMDB ?? "";

        // Catálogo (salvarImagemCatalogo)
        const switchSalvarImagem = document.getElementById('salvar-imagem-catalogo');
        if (switchSalvarImagem) {
            switchSalvarImagem.checked = Boolean(configuracoes.salvarImagemCatalogo);
            this.atualizarDescricaoSalvarImagemCatalogo(switchSalvarImagem.checked);
        }

        // Relógio Solar
        const inputCorSol = document.getElementById('cor-sol');
        const inputCorHora = document.getElementById('cor-planeta-hora');
        const inputCorMinuto = document.getElementById('cor-planeta-minuto');
        const inputCorSegundo = document.getElementById('cor-planeta-segundo');

        if (inputCorSol) inputCorSol.value = configuracoes.corSol ?? '#e0e025';
        if (inputCorHora) inputCorHora.value = configuracoes.corPlanetaHora ?? '#1d52a8';
        if (inputCorMinuto) inputCorMinuto.value = configuracoes.corPlanetaMinuto ?? '#f97316';
        if (inputCorSegundo) inputCorSegundo.value = configuracoes.corPlanetaSegundo ?? '#808080';
            
    };

    atualizarDescricaoSalvarImagemCatalogo(salvarNoBanco) {
        const statusEl = document.getElementById('status-salvar-imagem-catalogo');
        const badgeEl = document.getElementById('badge-salvar-imagem-catalogo');
        const ativo = Boolean(salvarNoBanco);

        if (badgeEl) {
            badgeEl.textContent = ativo ? 'Banco de dados' : 'Pasta local';
            badgeEl.className = ativo
                ? 'badge text-bg-primary flex-shrink-0'
                : 'badge text-bg-secondary flex-shrink-0';
        }

        if (statusEl) {
            statusEl.textContent = ativo
                ? 'Ativado: novas capas e edições de títulos do catálogo serão salvas diretamente no banco de dados.'
                : 'Desativado: novas capas e edições de títulos do catálogo serão salvas na pasta local do servidor (/uploads/catalogo/).';
        }
    }

    async configuracaoCatalogo(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const card = document.createElement('div');
        card.className = 'card bg-body-tertiary border shadow-sm';

        const cardBody = document.createElement('div');
        cardBody.className = 'card-body p-4';

        const header = document.createElement('div');
        header.className = 'd-flex flex-wrap justify-content-between align-items-start gap-2 border-bottom pb-2 mb-3';

        const headerText = document.createElement('div');
        const titulo = document.createElement('h3');
        titulo.className = 'h5 mb-1';
        titulo.innerHTML = '<i class="bi bi-images me-2 text-primary"></i>Catálogo — Capas dos títulos';
        const subtitulo = document.createElement('div');
        subtitulo.className = 'small text-body-secondary';
        subtitulo.textContent = 'Defina onde as imagens de capa dos títulos do catálogo serão armazenadas.';
        headerText.appendChild(titulo);
        headerText.appendChild(subtitulo);

        const badge = document.createElement('span');
        badge.id = 'badge-salvar-imagem-catalogo';
        badge.className = 'badge text-bg-secondary flex-shrink-0';

        header.appendChild(headerText);
        header.appendChild(badge);

        const divSwitch = document.createElement('div');
        divSwitch.className = 'form-check form-switch mb-2';

        const inputSwitch = document.createElement('input');
        inputSwitch.className = 'form-check-input';
        inputSwitch.type = 'checkbox';
        inputSwitch.role = 'switch';
        inputSwitch.id = 'salvar-imagem-catalogo';
        inputSwitch.checked = Boolean(configuracoes?.salvarImagemCatalogo);

        const labelSwitch = document.createElement('label');
        labelSwitch.className = 'form-check-label fw-medium';
        labelSwitch.setAttribute('for', 'salvar-imagem-catalogo');
        labelSwitch.textContent = 'Salvar capas do catálogo no banco de dados';

        divSwitch.appendChild(inputSwitch);
        divSwitch.appendChild(labelSwitch);

        const statusTexto = document.createElement('div');
        statusTexto.id = 'status-salvar-imagem-catalogo';
        statusTexto.className = 'form-text mb-0';

        const listaOpcoes = document.createElement('div');
        listaOpcoes.className = 'row g-2 mt-3 small';

        const colBanco = document.createElement('div');
        colBanco.className = 'col-md-6';
        colBanco.innerHTML = `
            <div class="border rounded p-3 bg-body h-100">
                <div class="fw-semibold mb-1"><i class="bi bi-database me-1 text-primary"></i>Ativado (Banco de dados)</div>
                <div class="text-body-secondary">Armazena a imagem da capa diretamente no registro do título no banco (Base64 / Data URL).</div>
            </div>
        `;

        const colLocal = document.createElement('div');
        colLocal.className = 'col-md-6';
        colLocal.innerHTML = `
            <div class="border rounded p-3 bg-body h-100">
                <div class="fw-semibold mb-1"><i class="bi bi-folder2-open me-1 text-secondary"></i>Desativado (Pasta local)</div>
                <div class="text-body-secondary">Salva a imagem como arquivo na pasta local do servidor (<code>/uploads/catalogo/</code>) e guarda apenas o caminho no banco.</div>
            </div>
        `;

        listaOpcoes.appendChild(colBanco);
        listaOpcoes.appendChild(colLocal);

        inputSwitch.addEventListener('change', () => {
            this.atualizarDescricaoSalvarImagemCatalogo(inputSwitch.checked);
        });

        cardBody.appendChild(header);
        cardBody.appendChild(divSwitch);
        cardBody.appendChild(statusTexto);
        cardBody.appendChild(listaOpcoes);
        card.appendChild(cardBody);
        elementoDestino.appendChild(card);

        this.atualizarDescricaoSalvarImagemCatalogo(inputSwitch.checked);
    }

    async configuracaoRelogio(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const padroes = {
            corSol: '#e0e025',
            corPlanetaHora: '#1d52a8',
            corPlanetaMinuto: '#f97316',
            corPlanetaSegundo: '#808080'
        };

        const divContainer = document.createElement('div');

        const grid = document.createElement('div');
        grid.classList.add('row', 'g-3');

        const campos = [
            { id: 'cor-sol', label: 'Sol (Relógio Digital)', valor: configuracoes?.corSol || padroes.corSol },
            { id: 'cor-planeta-hora', label: 'Planeta da Hora', valor: configuracoes?.corPlanetaHora || padroes.corPlanetaHora },
            { id: 'cor-planeta-minuto', label: 'Planeta dos Minutos', valor: configuracoes?.corPlanetaMinuto || padroes.corPlanetaMinuto },
            { id: 'cor-planeta-segundo', label: 'Planeta dos Segundos', valor: configuracoes?.corPlanetaSegundo || padroes.corPlanetaSegundo }
        ];

        campos.forEach((campo) => {
            const col = document.createElement('div');
            col.classList.add('col-6');

            const label = document.createElement('label');
            label.classList.add('form-label', 'small', 'mb-1');
            label.setAttribute('for', campo.id);
            label.textContent = campo.label;

            const input = document.createElement('input');
            input.setAttribute('type', 'color');
            input.setAttribute('id', campo.id);
            input.setAttribute('title', campo.label);
            input.classList.add('form-control', 'form-control-color', 'w-100');
            input.value = campo.valor;

            col.appendChild(label);
            col.appendChild(input);
            grid.appendChild(col);
        });

        const btnRestaurar = document.createElement('button');
        btnRestaurar.setAttribute('type', 'button');
        btnRestaurar.classList.add('btn', 'btn-sm', 'btn-outline-secondary', 'mt-3');
        btnRestaurar.textContent = 'Restaurar cores padrão';
        btnRestaurar.addEventListener('click', () => {
            document.getElementById('cor-sol').value = padroes.corSol;
            document.getElementById('cor-planeta-hora').value = padroes.corPlanetaHora;
            document.getElementById('cor-planeta-minuto').value = padroes.corPlanetaMinuto;
            document.getElementById('cor-planeta-segundo').value = padroes.corPlanetaSegundo;
        });

        divContainer.appendChild(grid);
        divContainer.appendChild(btnRestaurar);
        elementoDestino.appendChild(divContainer);
    };

    async configuracaoContagem(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const divDescricaoContagem = document.createElement('div');
        divDescricaoContagem.classList.add('col-12');

        const labelDescricaoContagem = document.createElement('label');
        labelDescricaoContagem.classList.add('form-label', 'small', 'mb-1');
        labelDescricaoContagem.setAttribute('for', 'descricao-contagem');
        labelDescricaoContagem.textContent = 'Descrição';

        const inputDescricaoContagem = document.createElement('input');
        inputDescricaoContagem.classList.add('form-control');
        inputDescricaoContagem.setAttribute('type', 'text');
        inputDescricaoContagem.setAttribute('id', 'descricao-contagem');
        inputDescricaoContagem.setAttribute('placeholder', 'Informe a descrição');
        inputDescricaoContagem.setAttribute('aria-label', 'Informe a descrição');
        inputDescricaoContagem.value = configuracoes?.descricaoContagem ?? '';

        divDescricaoContagem.appendChild(labelDescricaoContagem);
        divDescricaoContagem.appendChild(inputDescricaoContagem);

        const divDataContagem = document.createElement('div');
        divDataContagem.classList.add('col-12');

        const labelDataContagem = document.createElement('label');
        labelDataContagem.classList.add('form-label', 'small', 'mb-1');
        labelDataContagem.setAttribute('for', 'data-contagem');
        labelDataContagem.textContent = 'Data e hora';

        const inputDataContagem = document.createElement('input');
        inputDataContagem.classList.add('form-control');
        inputDataContagem.setAttribute('type', 'datetime-local');
        inputDataContagem.setAttribute('id', 'data-contagem');
        inputDataContagem.setAttribute('placeholder', 'Informe a data');
        inputDataContagem.setAttribute('aria-label', 'Informe a data');
        inputDataContagem.value = this.formatarDataParaInput(configuracoes?.dataContagem);

        divDataContagem.appendChild(labelDataContagem);
        divDataContagem.appendChild(inputDataContagem);

        elementoDestino.appendChild(divDescricaoContagem);
        elementoDestino.appendChild(divDataContagem);
    };

    async configuracaoMAL(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const divMAL = document.createElement('div');
        divMAL.className = 'card bg-body-tertiary border shadow-sm h-100';

        const bodyMAL = document.createElement('div');
        bodyMAL.className = 'card-body p-4';

        const tituloMAL = document.createElement('h3');
        tituloMAL.className = 'h5 border-bottom pb-2 mb-3';
        tituloMAL.innerHTML = '<i class="bi bi-journal-bookmark me-2 text-primary"></i>MyAnimeList';

        const divSwitch = document.createElement('div');
        divSwitch.classList.add('form-check', 'form-switch', 'mb-3');

        const inputSwitch = document.createElement('input');
        inputSwitch.classList.add('form-check-input');
        inputSwitch.setAttribute('type', 'checkbox');
        inputSwitch.setAttribute('role', 'switch');
        inputSwitch.setAttribute('id', 'habilitar-mal');
        inputSwitch.checked = Boolean(configuracoes?.ativaMAL);

        const labelSwitch = document.createElement('label');
        labelSwitch.classList.add('form-check-label');
        labelSwitch.setAttribute('for', 'habilitar-mal');
        labelSwitch.textContent = 'Habilitar integração com MyAnimeList';

        const divCredencial = document.createElement('div');
        divCredencial.classList.add('mb-2');

        const labelCredencial = document.createElement('label');
        labelCredencial.classList.add('form-label', 'small', 'mb-1');
        labelCredencial.setAttribute('for', 'credencial-mal');
        labelCredencial.textContent = 'Client ID (API v2):';

        const inputCredencial = document.createElement('input');
        inputCredencial.classList.add('form-control');
        inputCredencial.setAttribute('type', 'text');
        inputCredencial.setAttribute('placeholder', 'Informe o Client ID do app no MyAnimeList');
        inputCredencial.setAttribute('aria-label', 'Client ID do MyAnimeList');
        inputCredencial.setAttribute('id', 'credencial-mal');
        inputCredencial.value = configuracoes?.chaveMAL ?? '';

        const ajudaCredencial = document.createElement('div');
        ajudaCredencial.className = 'form-text';
        ajudaCredencial.appendChild(
            document.createTextNode('Quando desativada, nenhuma requisição é feita mesmo com a chave salva. Redirect URI: ')
        );
        const codeCallback = document.createElement('code');
        codeCallback.id = 'mal-callback-url';
        codeCallback.textContent = `${window.location.origin}/auth/callback`;
        ajudaCredencial.appendChild(codeCallback);

        divCredencial.appendChild(labelCredencial);
        divCredencial.appendChild(inputCredencial);
        divCredencial.appendChild(ajudaCredencial);

        const divUsuario = document.createElement('div');
        divUsuario.classList.add('mb-3');

        const labelUsuario = document.createElement('label');
        labelUsuario.classList.add('form-label', 'small', 'mb-1');
        labelUsuario.setAttribute('for', 'usuario-mal');
        labelUsuario.textContent = 'Usuário MyAnimeList (opcional para leitura pública):';

        const inputUsuario = document.createElement('input');
        inputUsuario.classList.add('form-control');
        inputUsuario.setAttribute('type', 'text');
        inputUsuario.setAttribute('placeholder', 'Preenchido automaticamente ao conectar sua conta');
        inputUsuario.setAttribute('aria-label', 'Usuário do MyAnimeList');
        inputUsuario.setAttribute('id', 'usuario-mal');
        inputUsuario.value = configuracoes?.usuarioMAL ?? '';

        divUsuario.appendChild(labelUsuario);
        divUsuario.appendChild(inputUsuario);

        const statusConexao = document.createElement('div');
        statusConexao.id = 'mal-status-conexao';
        statusConexao.className = 'form-text mb-2';
        statusConexao.textContent = configuracoes?.ativaMAL
            ? 'Verificando status da conexão...'
            : 'Integração desativada — nenhuma requisição é enviada à API do MyAnimeList.';

        const divAcoes = document.createElement('div');
        divAcoes.className = 'd-flex flex-wrap gap-2';

        const btnConectar = document.createElement('button');
        btnConectar.type = 'button';
        btnConectar.id = 'btn-conectar-mal';
        btnConectar.className = 'btn btn-sm btn-primary d-inline-flex align-items-center gap-1';
        btnConectar.innerHTML = '<i class="bi bi-box-arrow-up-right"></i>Conectar conta MyAnimeList';

        const btnDesconectar = document.createElement('button');
        btnDesconectar.type = 'button';
        btnDesconectar.id = 'btn-desconectar-mal';
        btnDesconectar.className = 'btn btn-sm btn-outline-danger d-none d-inline-flex align-items-center gap-1';
        btnDesconectar.innerHTML = '<i class="bi bi-box-arrow-right"></i>Desconectar';

        const btnSincronizar = document.createElement('button');
        btnSincronizar.type = 'button';
        btnSincronizar.id = 'btn-sincronizar-mal';
        btnSincronizar.className = 'btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1';
        btnSincronizar.innerHTML = '<i class="bi bi-arrow-repeat"></i>Sincronizar novos agora';

        const btnSincronizarCompleta = document.createElement('button');
        btnSincronizarCompleta.type = 'button';
        btnSincronizarCompleta.id = 'btn-sincronizar-mal-completa';
        btnSincronizarCompleta.className = 'btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1';
        btnSincronizarCompleta.innerHTML = '<i class="bi bi-cloud-download"></i>Sincronização completa';

        divAcoes.appendChild(btnConectar);
        divAcoes.appendChild(btnDesconectar);
        divAcoes.appendChild(btnSincronizar);
        divAcoes.appendChild(btnSincronizarCompleta);

        const ajudaSync = document.createElement('div');
        ajudaSync.className = 'form-text mt-2';
        ajudaSync.textContent = 'A verificação automática ocorre diariamente quando ativa. Você pode sincronizar manualmente a qualquer momento.';

        const ultimaEl = document.createElement('div');
        ultimaEl.id = 'mal-ultima-sincronizacao';
        ultimaEl.className = 'form-text mt-1';
        ultimaEl.textContent = this.formatarUltimaSincronizacaoMAL(configuracoes?.ultimaSincronizacaoMAL);

        const feedbackEl = document.createElement('div');
        feedbackEl.id = 'mal-feedback';
        feedbackEl.className = 'alert py-2 px-3 small d-none mt-2 mb-0';

        divSwitch.appendChild(inputSwitch);
        divSwitch.appendChild(labelSwitch);
        bodyMAL.appendChild(tituloMAL);
        bodyMAL.appendChild(divSwitch);
        bodyMAL.appendChild(divCredencial);
        bodyMAL.appendChild(divUsuario);
        bodyMAL.appendChild(statusConexao);
        bodyMAL.appendChild(divAcoes);
        bodyMAL.appendChild(ajudaSync);
        bodyMAL.appendChild(ultimaEl);
        bodyMAL.appendChild(feedbackEl);
        divMAL.appendChild(bodyMAL);
        elementoDestino.appendChild(divMAL);

        this.atualizarStatusVisualMAL({}, configuracoes);
    };
    async configuracaoGoogle(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const divGoogle = document.createElement('div');
        divGoogle.className = 'card bg-body-tertiary border shadow-sm h-100';

        const bodyGoogle = document.createElement('div');
        bodyGoogle.className = 'card-body p-4';

        const tituloGoogle = document.createElement('h3');
        tituloGoogle.className = 'h5 border-bottom pb-2 mb-3';
        tituloGoogle.innerHTML = '<i class="bi bi-calendar-event me-2 text-primary"></i>Google Agenda';

        const divSwitch = document.createElement('div');
        divSwitch.className = 'form-check form-switch mb-3';

        const inputSwitch = document.createElement('input');
        inputSwitch.className = 'form-check-input';
        inputSwitch.setAttribute('type', 'checkbox');
        inputSwitch.setAttribute('role', 'switch');
        inputSwitch.setAttribute('id', 'habilitar-google');
        inputSwitch.checked = Boolean(configuracoes?.ativaGoogle);

        const labelSwitch = document.createElement('label');
        labelSwitch.className = 'form-check-label';
        labelSwitch.setAttribute('for', 'habilitar-google');
        labelSwitch.textContent = 'Habilitar integração com Google Agenda';

        const divCredencial = document.createElement('div');

        const labelCredencial = document.createElement('label');
        labelCredencial.className = 'form-label small mb-1';
        labelCredencial.setAttribute('for', 'credencial-google');
        labelCredencial.textContent = 'Client ID / Credenciais:';

        const inputCredencial = document.createElement('input');
        inputCredencial.className = 'form-control';
        inputCredencial.setAttribute('type', 'text');
        inputCredencial.setAttribute('placeholder', 'Informe o client-ID');
        inputCredencial.setAttribute('aria-label', 'Informe o client-ID');
        inputCredencial.setAttribute('id', 'credencial-google');
        inputCredencial.value = configuracoes?.chaveGoogle ?? '';

        divSwitch.appendChild(inputSwitch);
        divSwitch.appendChild(labelSwitch);
        divCredencial.appendChild(labelCredencial);
        divCredencial.appendChild(inputCredencial);
        bodyGoogle.appendChild(tituloGoogle);
        bodyGoogle.appendChild(divSwitch);
        bodyGoogle.appendChild(divCredencial);
        divGoogle.appendChild(bodyGoogle);
        elementoDestino.appendChild(divGoogle);
    };

    async configuracaoOutlook(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const divOutlook = document.createElement('div');
        divOutlook.className = 'card bg-body-tertiary border shadow-sm h-100';

        const bodyOutlook = document.createElement('div');
        bodyOutlook.className = 'card-body p-4';

        const titulOutlook = document.createElement('h3');
        titulOutlook.className = 'h5 border-bottom pb-2 mb-3';
        titulOutlook.innerHTML = '<i class="bi bi-envelope-at me-2 text-primary"></i>Outlook';

        const divSwitch = document.createElement('div');
        divSwitch.className = 'form-check form-switch mb-3';

        const inputSwitch = document.createElement('input');
        inputSwitch.className = 'form-check-input';
        inputSwitch.setAttribute('type', 'checkbox');
        inputSwitch.setAttribute('role', 'switch');
        inputSwitch.setAttribute('id', 'habilitar-outlook');
        inputSwitch.checked = Boolean(configuracoes?.ativaOutlook);

        const labelSwitch = document.createElement('label');
        labelSwitch.className = 'form-check-label';
        labelSwitch.setAttribute('for', 'habilitar-outlook');
        labelSwitch.textContent = 'Habilitar integração com Outlook';

        const divCredencial = document.createElement('div');

        const labelCredencial = document.createElement('label');
        labelCredencial.className = 'form-label small mb-1';
        labelCredencial.setAttribute('for', 'credencial-outlook');
        labelCredencial.textContent = 'Client ID / Credenciais:';

        const inputCredencial = document.createElement('input');
        inputCredencial.className = 'form-control';
        inputCredencial.setAttribute('type', 'text');
        inputCredencial.setAttribute('placeholder', 'Informe o client-ID');
        inputCredencial.setAttribute('aria-label', 'Informe o client-ID');
        inputCredencial.setAttribute('id', 'credencial-outlook');
        inputCredencial.value = configuracoes?.chaveOutlook ?? '';

        divSwitch.appendChild(inputSwitch);
        divSwitch.appendChild(labelSwitch);
        divCredencial.appendChild(labelCredencial);
        divCredencial.appendChild(inputCredencial);
        bodyOutlook.appendChild(titulOutlook);
        bodyOutlook.appendChild(divSwitch);
        bodyOutlook.appendChild(divCredencial);
        divOutlook.appendChild(bodyOutlook);
        elementoDestino.appendChild(divOutlook);
    };

    async configuracaoClima(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const divClima = document.createElement('div');
        divClima.className = 'card bg-body-tertiary border shadow-sm';

        const bodyClima = document.createElement('div');
        bodyClima.className = 'card-body p-4';

        const titulClima = document.createElement('h3');
        titulClima.className = 'h5 border-bottom pb-2 mb-3';
        titulClima.innerHTML = '<i class="bi bi-cloud-sun me-2 text-info"></i>Clima (Open-Meteo)';

        const divSwitch = document.createElement('div');
        divSwitch.className = 'form-check form-switch mb-3';

        const labelSwitch = document.createElement('label');
        labelSwitch.className = 'form-check-label';
        labelSwitch.setAttribute('for', 'habilitar-clima');
        labelSwitch.textContent = 'Habilitar Clima na página inicial';

        const inputSwitch = document.createElement('input');
        inputSwitch.className = 'form-check-input';
        inputSwitch.setAttribute('type', 'checkbox');
        inputSwitch.setAttribute('role', 'switch');
        inputSwitch.setAttribute('id', 'habilitar-clima');
        inputSwitch.checked = Boolean(configuracoes?.ativaClima);

        const divCidade = document.createElement('div');
        divCidade.className = 'input-group mb-2';

        const inputCidade = document.createElement('input');
        inputCidade.className = 'form-control';
        inputCidade.setAttribute('type', 'text');
        inputCidade.setAttribute('placeholder', 'Informe a cidade');
        inputCidade.setAttribute('aria-label', 'Informe a cidade');
        inputCidade.setAttribute('id', 'cidade');
        inputCidade.value = configuracoes?.cidade ?? '';

        const btnBuscar = document.createElement('button');
        btnBuscar.className = 'btn btn-outline-primary';
        btnBuscar.setAttribute('type', 'button');
        btnBuscar.setAttribute('id', 'btn-buscar-cidade');
        btnBuscar.setAttribute('title', 'Buscar Cidade');
        btnBuscar.textContent = 'Buscar';

        const statusCidade = document.createElement('div');
        statusCidade.id = 'status-busca-cidade';
        statusCidade.className = 'form-text mb-2';

        const divLocalizacao = document.createElement('div');
        divLocalizacao.className = 'row g-3';

        const colAtualizacao = document.createElement('div');
        colAtualizacao.className = 'col-md-4';

        const labelAtualizacao = document.createElement('label');
        labelAtualizacao.className = 'form-label small mb-1';
        labelAtualizacao.setAttribute('for', 'atualiza-clima');
        labelAtualizacao.textContent = 'Tempo de atualização (minutos)';

        const inputAtualizacao = document.createElement('input');
        inputAtualizacao.className = 'form-control';
        inputAtualizacao.setAttribute('type', 'number');
        inputAtualizacao.setAttribute('id', 'atualiza-clima');
        inputAtualizacao.setAttribute('min', '120');
        inputAtualizacao.setAttribute('step', '1');
        const intervaloInicial = Number(configuracoes?.atualizaClima);
        inputAtualizacao.value =
            Number.isFinite(intervaloInicial) && intervaloInicial >= 120
                ? String(Math.round(intervaloInicial))
                : '120';

        const ajudaAtualizacao = document.createElement('div');
        ajudaAtualizacao.className = 'form-text';
        ajudaAtualizacao.textContent = 'Mínimo de 120 minutos (2 horas) para não sobrecarregar a API.';

        colAtualizacao.appendChild(labelAtualizacao);
        colAtualizacao.appendChild(inputAtualizacao);
        colAtualizacao.appendChild(ajudaAtualizacao);

        const colLatitude = document.createElement('div');
        colLatitude.className = 'col-6 col-md-4';

        const labelLatitude = document.createElement('label');
        labelLatitude.className = 'form-label small mb-1';
        labelLatitude.setAttribute('for', 'latitude');
        labelLatitude.textContent = 'Latitude';

        const inputLatitude = document.createElement('input');
        inputLatitude.className = 'form-control';
        inputLatitude.setAttribute('type', 'text');
        inputLatitude.setAttribute('placeholder', 'Informe a latitude');
        inputLatitude.setAttribute('aria-label', 'Informe a latitude');
        inputLatitude.setAttribute('id', 'latitude');
        inputLatitude.value = configuracoes?.latitude ?? '';

        colLatitude.appendChild(labelLatitude);
        colLatitude.appendChild(inputLatitude);

        const colLongitude = document.createElement('div');
        colLongitude.className = 'col-6 col-md-4';

        const labelLongitude = document.createElement('label');
        labelLongitude.className = 'form-label small mb-1';
        labelLongitude.setAttribute('for', 'longitude');
        labelLongitude.textContent = 'Longitude';

        const inputLongitude = document.createElement('input');
        inputLongitude.className = 'form-control';
        inputLongitude.setAttribute('type', 'text');
        inputLongitude.setAttribute('placeholder', 'Informe a longitude');
        inputLongitude.setAttribute('aria-label', 'Informe a longitude');
        inputLongitude.setAttribute('id', 'longitude');
        inputLongitude.value = configuracoes?.longitude ?? '';

        colLongitude.appendChild(labelLongitude);
        colLongitude.appendChild(inputLongitude);

        const ultimaAtualizacaoEl = document.createElement('div');
        ultimaAtualizacaoEl.id = 'clima-ultima-atualizacao';
        ultimaAtualizacaoEl.className = 'form-text mt-2';
        ultimaAtualizacaoEl.textContent = this.formatarUltimaAtualizacaoClima(
            configuracoes?.ultimaAtualizacaoClima
        );

        divLocalizacao.appendChild(colAtualizacao);
        divLocalizacao.appendChild(colLatitude);
        divLocalizacao.appendChild(colLongitude);
        divSwitch.appendChild(inputSwitch);
        divSwitch.appendChild(labelSwitch);
        divCidade.appendChild(inputCidade);
        divCidade.appendChild(btnBuscar);
        bodyClima.appendChild(titulClima);
        bodyClima.appendChild(divSwitch);
        bodyClima.appendChild(divCidade);
        bodyClima.appendChild(statusCidade);
        bodyClima.appendChild(divLocalizacao);
        bodyClima.appendChild(ultimaAtualizacaoEl);
        divClima.appendChild(bodyClima);
        elementoDestino.appendChild(divClima);
    }
    async configuracaoTMDB(elementoId, configuracoes) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        elementoDestino.innerHTML = '';

        const divTMDB = document.createElement('div');
        divTMDB.className = 'card bg-body-tertiary border shadow-sm h-100';

        const bodyTMDB = document.createElement('div');
        bodyTMDB.className = 'card-body p-4';

        const tituloTMDB = document.createElement('h3');
        tituloTMDB.className = 'h5 border-bottom pb-2 mb-3';
        tituloTMDB.innerHTML = '<i class="bi bi-film me-2 text-primary"></i>The Movie Database (TMDB)';

        const divSwitch = document.createElement('div');
        divSwitch.className = 'form-check form-switch mb-3';

        const inputSwitch = document.createElement('input');
        inputSwitch.className = 'form-check-input';
        inputSwitch.setAttribute('type', 'checkbox');
        inputSwitch.setAttribute('role', 'switch');
        inputSwitch.setAttribute('id', 'habilitar-tmdb');
        inputSwitch.checked = Boolean(configuracoes?.ativaTMDB);

        const labelSwitch = document.createElement('label');
        labelSwitch.className = 'form-check-label';
        labelSwitch.setAttribute('for', 'habilitar-tmdb');
        labelSwitch.textContent = 'Habilitar integração com The Movie Database';

        const divCredencial = document.createElement('div');

        const labelCredencial = document.createElement('label');
        labelCredencial.className = 'form-label small mb-1';
        labelCredencial.setAttribute('for', 'credencial-tmdb');
        labelCredencial.textContent = 'Chave da API / Token:';

        const inputCredencial = document.createElement('input');
        inputCredencial.className = 'form-control';
        inputCredencial.setAttribute('type', 'text');
        inputCredencial.setAttribute('placeholder', 'Informe a chave da API do TMDB');
        inputCredencial.setAttribute('aria-label', 'Chave da API do TMDB');
        inputCredencial.setAttribute('id', 'credencial-tmdb');
        inputCredencial.value = configuracoes?.chaveTMDB ?? '';

        const divSincronizacao = document.createElement('div');
        divSincronizacao.className = 'mt-3';

        const btnSincronizar = document.createElement('button');
        btnSincronizar.setAttribute('type', 'button');
        btnSincronizar.setAttribute('id', 'btnSincronizarTMDB');
        btnSincronizar.className = 'btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2';
        const iconeSincronizar = document.createElement('i');
        iconeSincronizar.className = 'bi bi-arrow-repeat';
        btnSincronizar.appendChild(iconeSincronizar);
        btnSincronizar.appendChild(document.createTextNode('Atualizar Catálogo com TMDB'));

        const statusSincronizacao = document.createElement('div');
        statusSincronizacao.setAttribute('id', 'status-sincronizacao-tmdb');
        statusSincronizacao.className = 'form-text mt-2';

        divSincronizacao.appendChild(btnSincronizar);
        divSincronizacao.appendChild(statusSincronizacao);

        divSwitch.appendChild(inputSwitch);
        divSwitch.appendChild(labelSwitch);
        divCredencial.appendChild(labelCredencial);
        divCredencial.appendChild(inputCredencial);
        bodyTMDB.appendChild(tituloTMDB);
        bodyTMDB.appendChild(divSwitch);
        bodyTMDB.appendChild(divCredencial);
        bodyTMDB.appendChild(divSincronizacao);
        divTMDB.appendChild(bodyTMDB);
        elementoDestino.appendChild(divTMDB);
    };

    async dispararAtualizacaoGeralMidias(catalogoVM) {
        const chaveAtual = (document.getElementById('credencial-tmdb')?.value || '').trim();
        const statusPagina = document.getElementById('status-sincronizacao-tmdb');

        if (!chaveAtual) {
            if (statusPagina) {
                statusPagina.textContent = 'Informe e salve a chave da API do TMDB antes de atualizar o catálogo.';
            }
            return;
        }

        abrirModalAcao({
            titulo: "Atualizar Catálogo via TMDB",
            conteudoHTML: `
                <p>Deseja sincronizar e atualizar os títulos pendentes do catálogo com os dados do TMDB?</p>
                <div class="form-check mb-2">
                    <input class="form-check-input" type="checkbox" id="tmdb-atualizar-todos">
                    <label class="form-check-label" for="tmdb-atualizar-todos">
                        Atualizar também os títulos que já possuem ID do TMDB vinculado
                    </label>
                </div>
                <div id="status-sincronizacao-lote" class="text-muted small fw-bold"></div>
            `,
            textoConfirmar: "Iniciar Atualização",
            classeBotao: "btn-primary",

            onConfirmar: async () => {
                const containerStatus = document.getElementById("status-sincronizacao-lote");
                const atualizarTodos = Boolean(document.getElementById("tmdb-atualizar-todos")?.checked);

                try {
                    const msgInicial = "Pesquisando títulos no TMDB e atualizando metadados...";
                    if (containerStatus) containerStatus.textContent = msgInicial;
                    if (statusPagina) statusPagina.textContent = msgInicial;

                    const resultado = await catalogoVM.atualizarCatalogoEmLote((mensagem) => {
                        if (containerStatus) containerStatus.textContent = mensagem;
                        if (statusPagina) statusPagina.textContent = mensagem;
                    }, { atualizarTodos });

                    const resumoFinal = `Concluído! Atualizados: ${resultado.processados} | Não encontrados: ${resultado.naoEncontrados} | Erros: ${resultado.erros}`;
                    if (containerStatus) containerStatus.textContent = resumoFinal;
                    if (statusPagina) statusPagina.textContent = resumoFinal;
                } catch (erro) {
                    const msgErro = `Erro ao atualizar catálogo: ${erro.message}`;
                    if (containerStatus) containerStatus.textContent = msgErro;
                    if (statusPagina) statusPagina.textContent = msgErro;
                    return false;
                }
            }
        });
    };
}