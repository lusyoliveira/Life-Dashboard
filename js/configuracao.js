import "./Utils/bootstrap.js";
import { ConfiguracaoViewModel } from './modulos/configuracoes/ConfiguracaoViewModel.js';
import { ConfiguracaoView } from './modulos/configuracoes/ConfiguracaoView.js';
import Configuracao from './modulos/configuracoes/configuracaoModel.js';
import { CatalogoViewModel } from './modulos/catalogo/CatalogoViewModel.js';
import apiOpenMeteo from './integracoes/openMeteo.js';
import apiMAL from './integracoes/MyAnimeList.js';
import {
    MINIMO_ATUALIZACAO_CLIMA_MINUTOS,
    normalizarIntervaloClima
} from './modulos/clima/climaCodigos.js';
import { inicializarPerfilSeguranca } from './modulos/usuarios/perfilSegurancaController.js';

export async function inicializarConfiguracao() {
    inicializarPerfilSeguranca();

    const vm = new ConfiguracaoViewModel();
    const configuracaoView = new ConfiguracaoView(vm);

    // Busca as configurações salvas
    let configuracoes =
        (await vm.obterConfiguracoes())[0];

    // Cria os controles já preenchidos
    await configuracaoView.configuracaoCatalogo(
        'linha-catalogo-config',
        configuracoes
    );

    await configuracaoView.configuracaoContagem(
        'linha-contagem',
        configuracoes
    );

    await configuracaoView.configuracaoRelogio(
        'linha-relogio',
        configuracoes
    );

    await configuracaoView.configuracaoMAL(
        'linha-mal',
        configuracoes
    );

    await configuracaoView.configuracaoGoogle(
        'linha-google',
        configuracoes
    );

    await configuracaoView.configuracaoOutlook(
        'linha-outlook',
        configuracoes
    );

    await configuracaoView.configuracaoClima(
        'linha-clima',
        configuracoes
    );
    await configuracaoView.configuracaoTMDB(
        'linha-tmdb',
        configuracoes
    );

    // Exibe a barra de salvamento apenas em Integrações e Configurações do sistema
    const barraSalvar = document.getElementById('barra-salvar-config');
    const feedbackGeral = document.getElementById('config-feedback');
    const atualizarBarraSalvar = (tabId) => {
        if (!barraSalvar) return;
        const mostrar = tabId === 'tab-integracoes' || tabId === 'tab-sistema';
        barraSalvar.classList.toggle('d-none', !mostrar);
    };
    const mostrarFeedbackGeral = (mensagem, tipo = 'muted') => {
        if (!feedbackGeral) return;
        const classes = {
            success: 'small text-success fw-medium mb-0',
            danger: 'small text-danger fw-medium mb-0',
            warning: 'small text-warning fw-medium mb-0',
            muted: 'small text-body-secondary mb-0'
        };
        feedbackGeral.className = classes[tipo] || classes.muted;
        feedbackGeral.textContent = mensagem;
    };

    const abaInicial = document.querySelector('#config-secoes-nav .nav-link.active')?.id;
    atualizarBarraSalvar(abaInicial);

    document.querySelectorAll('#config-secoes-nav [data-bs-toggle="pill"]').forEach((tabBtn) => {
        tabBtn.addEventListener('shown.bs.tab', (event) => {
            atualizarBarraSalvar(event.target?.id);
        });
    });

    const catalogoVM = new CatalogoViewModel();

    // Helpers de status e sincronização do MyAnimeList
    let malPopupRef = null;
    let malPopupTimer = null;

    const obterConfigMALAtualDaTela = () => ({
        ...configuracoes,
        ativaMAL: Boolean(document.getElementById('habilitar-mal')?.checked),
        chaveMAL: document.getElementById('credencial-mal')?.value.trim() ?? '',
        usuarioMAL: document.getElementById('usuario-mal')?.value.trim() ?? ''
    });

    const atualizarStatusMALNaTela = async (usarCamposTela = false) => {
        try {
            const base = usarCamposTela ? obterConfigMALAtualDaTela() : configuracoes;
            const status = await apiMAL.obterStatus(base);
            configuracaoView.atualizarStatusVisualMAL(status, base);
            const userInput = document.getElementById('usuario-mal');
            if (userInput && status?.username && !userInput.value.trim()) {
                userInput.value = status.username;
            }
            return status;
        } catch (erro) {
            configuracaoView.atualizarStatusVisualMAL(
                { erroBackend: erro?.message || 'Não foi possível verificar o status do MyAnimeList.' },
                configuracoes
            );
            return null;
        }
    };

    const formatarResumoSyncMAL = (res, modo) => {
        const insAnime = res?.inseridosAnime ?? 0;
        const insManga = res?.inseridosManga ?? 0;
        const atuAnime = res?.atualizadosAnime ?? 0;
        const atuManga = res?.atualizadosManga ?? 0;
        const labelModo = modo === 'completa' ? 'Sincronização completa' : 'Verificação de novos itens';
        const avisoLeitura = res?.somenteLeitura
            ? ' (modo leitura — conecte a conta para editar/excluir no MAL)'
            : '';
        return `${labelModo} concluída${avisoLeitura}: ${insAnime} anime(s) e ${insManga} mangá(s) inseridos; ${atuAnime} anime(s) e ${atuManga} mangá(s) atualizados.`;
    };

    const executarSincronizacaoMAL = async (modo = 'novos', btnAcionado = null) => {
        const textoOriginal = btnAcionado?.innerHTML;
        const btnNovos = document.getElementById('btn-sincronizar-mal');
        const btnCompleta = document.getElementById('btn-sincronizar-mal-completa');
        if (btnNovos) btnNovos.disabled = true;
        if (btnCompleta) btnCompleta.disabled = true;
        if (btnAcionado) {
            btnAcionado.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Sincronizando...';
        }
        configuracaoView.mostrarFeedbackMAL(
            modo === 'completa'
                ? 'Importando toda a lista de animes e mangás do MyAnimeList...'
                : 'Consultando novos animes e mangás no MyAnimeList...',
            'info'
        );

        try {
            const configTela = obterConfigMALAtualDaTela();
            const res = await apiMAL.sincronizar(modo, configTela);
            if (res?.skipped) {
                configuracaoView.mostrarFeedbackMAL(
                    res?.mensagem || 'Integração desabilitada. Nenhuma requisição foi feita.',
                    'secondary'
                );
            } else if (!res?.ok) {
                configuracaoView.mostrarFeedbackMAL(
                    res?.mensagem || 'Não foi possível concluir a sincronização com o MyAnimeList.',
                    'warning'
                );
            } else {
                configuracaoView.mostrarFeedbackMAL(formatarResumoSyncMAL(res, modo), 'success');
                configuracoes = (await vm.obterConfiguracoes())[0] || configuracoes;
            }
        } catch (erro) {
            configuracaoView.mostrarFeedbackMAL(
                erro?.message || 'Erro ao sincronizar com o MyAnimeList.',
                'danger'
            );
        } finally {
            if (btnAcionado && textoOriginal) {
                btnAcionado.innerHTML = textoOriginal;
            }
            await atualizarStatusMALNaTela(true);
        }
    };

    const encerrarMonitorPopupMAL = () => {
        if (malPopupTimer) {
            clearInterval(malPopupTimer);
            malPopupTimer = null;
        }
        malPopupRef = null;
    };

    let malOAuthTratado = false;

    const processarConclusaoOAuthMAL = async (resultado) => {
        if (!resultado || malOAuthTratado) return;
        malOAuthTratado = true;
        encerrarMonitorPopupMAL();
        apiMAL.consumirResultadoOAuth();

        if (resultado.ok) {
            const status = await atualizarStatusMALNaTela(true);
            configuracoes = (await vm.obterConfiguracoes())[0] || configuracoes;
            const userInput = document.getElementById('usuario-mal');
            if (userInput && status?.username) {
                userInput.value = status.username;
            }
            if (status?.ativaMAL && !status?.primeiraSincronizacaoMALConcluida) {
                configuracaoView.mostrarFeedbackMAL(
                    'Conta conectada! Iniciando importação completa inicial de animes e mangás...',
                    'info'
                );
                await executarSincronizacaoMAL('completa');
            } else {
                configuracaoView.mostrarFeedbackMAL('Conta MyAnimeList conectada com sucesso.', 'success');
            }
        } else {
            configuracaoView.mostrarFeedbackMAL(
                resultado.error || 'Não foi possível concluir a autenticação com o MyAnimeList.',
                'danger'
            );
        }
    };

    const aoReceberMensagemOAuthMAL = async (event) => {
        if (event.origin !== window.location.origin) return;
        if (malPopupRef && event.source && event.source !== malPopupRef) return;
        if (!event.data || typeof event.data !== 'object') return;

        if (event.data.type === 'OAUTH_AUTH_SUCCESS') {
            await processarConclusaoOAuthMAL({ ok: true });
        } else if (event.data.type === 'OAUTH_AUTH_ERROR') {
            await processarConclusaoOAuthMAL({ ok: false, error: event.data.error });
        }
    };

    const aoMudarStorageOAuthMAL = async (event) => {
        if (event.key !== apiMAL.STORAGE_RESULT_KEY || !event.newValue) return;
        try {
            const parsed = JSON.parse(event.newValue);
            await processarConclusaoOAuthMAL(parsed);
        } catch {
            // Ignora payload malformado
        }
    };

    if (window.__malOAuthMessageHandler) {
        window.removeEventListener('message', window.__malOAuthMessageHandler);
    }
    if (window.__malOAuthStorageHandler) {
        window.removeEventListener('storage', window.__malOAuthStorageHandler);
    }
    window.__malOAuthMessageHandler = aoReceberMensagemOAuthMAL;
    window.__malOAuthStorageHandler = aoMudarStorageOAuthMAL;
    window.addEventListener('message', aoReceberMensagemOAuthMAL);
    window.addEventListener('storage', aoMudarStorageOAuthMAL);

    await atualizarStatusMALNaTela();

    // Caso o usuário tenha voltado do OAuth em aba normal (sem popup) e exista resultado pendente
    const resultadoPendente = apiMAL.consumirResultadoOAuth();
    if (resultadoPendente) {
        await processarConclusaoOAuthMAL(resultadoPendente);
    }

    ['habilitar-mal', 'credencial-mal', 'usuario-mal'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const evento = id === 'habilitar-mal' ? 'change' : 'input';
        el.addEventListener(evento, () => {
            atualizarStatusMALNaTela(true);
        });
    });

    document.getElementById('btn-conectar-mal')?.addEventListener('click', async () => {
        try {
            const configTela = obterConfigMALAtualDaTela();
            if (!configTela.ativaMAL) {
                configuracaoView.mostrarFeedbackMAL(
                    'Ative e salve a integração com o MyAnimeList antes de conectar sua conta.',
                    'warning'
                );
                return;
            }
            if (!configTela.chaveMAL) {
                configuracaoView.mostrarFeedbackMAL(
                    'Informe e salve o Client ID do MyAnimeList antes de conectar sua conta.',
                    'warning'
                );
                return;
            }
            if (!configuracoes?.ativaMAL || String(configuracoes?.chaveMAL || '').trim() !== configTela.chaveMAL) {
                configuracaoView.mostrarFeedbackMAL(
                    'Clique em "Salvar" para gravar o status ativo e o Client ID antes de conectar a conta MyAnimeList.',
                    'warning'
                );
                return;
            }

            configuracaoView.mostrarFeedbackMAL('Abrindo autorização do MyAnimeList...', 'info');
            malOAuthTratado = false;
            const authUrl = await apiMAL.obterUrlOAuth(configTela);
            encerrarMonitorPopupMAL();
            const popup = window.open(authUrl, 'oauth_popup', 'width=600,height=700');
            if (!popup) {
                configuracaoView.mostrarFeedbackMAL(
                    'Permita popups neste navegador para concluir a autenticação com o MyAnimeList.',
                    'warning'
                );
                return;
            }
            malPopupRef = popup;
            malPopupTimer = setInterval(async () => {
                const resStorage = apiMAL.consumirResultadoOAuth();
                if (resStorage) {
                    await processarConclusaoOAuthMAL(resStorage);
                    return;
                }
                if (!malPopupRef || malPopupRef.closed) {
                    encerrarMonitorPopupMAL();
                    if (!malOAuthTratado) {
                        const statusAtual = await atualizarStatusMALNaTela(true);
                        if (statusAtual?.connected) {
                            await processarConclusaoOAuthMAL({ ok: true });
                        }
                    }
                }
            }, 500);
        } catch (erro) {
            configuracaoView.mostrarFeedbackMAL(
                erro?.message || 'Não foi possível iniciar a conexão com o MyAnimeList.',
                'danger'
            );
        }
    });

    document.getElementById('btn-desconectar-mal')?.addEventListener('click', async () => {
        try {
            await apiMAL.desconectar();
            await atualizarStatusMALNaTela();
            configuracaoView.mostrarFeedbackMAL('Conta MyAnimeList desconectada.', 'secondary');
        } catch (erro) {
            configuracaoView.mostrarFeedbackMAL(
                erro?.message || 'Não foi possível desconectar a conta do MyAnimeList.',
                'danger'
            );
        }
    });

    document.getElementById('btn-sincronizar-mal')?.addEventListener('click', async (e) => {
        await executarSincronizacaoMAL('novos', e.currentTarget);
    });

    document.getElementById('btn-sincronizar-mal-completa')?.addEventListener('click', async (e) => {
        await executarSincronizacaoMAL('completa', e.currentTarget);
    });

    const btnSincronizar = document.getElementById('btnSincronizarTMDB');
    if (btnSincronizar) {
        btnSincronizar.addEventListener('click', async () => {
            await configuracaoView.dispararAtualizacaoGeralMidias(catalogoVM);
        });
    }

    const btnBuscarCidade = document.getElementById('btn-buscar-cidade');
    if (btnBuscarCidade) {
        btnBuscarCidade.addEventListener('click', async () => {
            const inputCidade = document.getElementById('cidade');
            const inputLatitude = document.getElementById('latitude');
            const inputLongitude = document.getElementById('longitude');
            const statusCidade = document.getElementById('status-busca-cidade');
            const nome = inputCidade?.value.trim() || '';

            if (!nome) {
                if (statusCidade) statusCidade.textContent = 'Informe o nome de uma cidade para buscar.';
                return;
            }

            try {
                const configAtual = (await vm.obterConfiguracoes())[0] || configuracoes;
                if (!configAtual?.ativaClima) {
                    if (statusCidade) {
                        statusCidade.textContent = 'Ative e salve a integração de Clima antes de buscar a cidade.';
                    }
                    return;
                }

                if (statusCidade) statusCidade.textContent = 'Buscando coordenadas...';
                const resultado = await apiOpenMeteo.obterCidade(nome, configAtual);
                if (!resultado) {
                    if (statusCidade) {
                        statusCidade.textContent = 'Integração de Clima inativa. Ative e salve para consultar a API.';
                    }
                    return;
                }

                const primeira = resultado?.results?.[0];

                if (!primeira) {
                    if (statusCidade) statusCidade.textContent = 'Cidade não encontrada.';
                    return;
                }

                inputCidade.value = primeira.name;
                inputLatitude.value = primeira.latitude;
                inputLongitude.value = primeira.longitude;
                if (statusCidade) {
                    const local = [primeira.name, primeira.admin1, primeira.country].filter(Boolean).join(', ');
                    statusCidade.textContent = `Local encontrado: ${local}.`;
                }
            } catch (erro) {
                if (statusCidade) statusCidade.textContent = `Erro ao buscar cidade: ${erro.message}`;
            }
        });
    }


    // Botão salvar
    const btnSalvar = document.getElementById('btn-salvar');

    if (!btnSalvar) {
        console.error('Botão #btn-salvar não encontrado.');
        return;
    }

    btnSalvar.addEventListener('click', async (e) => {

        e.preventDefault();

        const estavaMALAtivo = Boolean(configuracoes?.ativaMAL);
        const ativaMAL = Boolean(document.getElementById('habilitar-mal')?.checked);
        const chaveMAL = document.getElementById('credencial-mal')?.value.trim() ?? '';
        const usuarioMAL = document.getElementById('usuario-mal')?.value.trim() ?? '';
        const ultimaSincronizacaoMAL = configuracoes?.ultimaSincronizacaoMAL ?? null;
        const primeiraSincronizacaoMALConcluida = Boolean(configuracoes?.primeiraSincronizacaoMALConcluida);

        const ativaOutlook =
            document.getElementById('habilitar-outlook').checked;

        const chaveOutlook =
            document.getElementById('credencial-outlook').value;

        const ativaGoogle =
            document.getElementById('habilitar-google').checked;

        const chaveGoogle =
            document.getElementById('credencial-google').value;

        const cidade =
            document.getElementById('cidade').value;

        const latitude =
            document.getElementById('latitude').value;

        const longitude =
            document.getElementById('longitude').value;

        const ativaClima =
            document.getElementById('habilitar-clima').checked;

        const inputAtualizaClima = document.getElementById('atualiza-clima');
        const atualizaClimaBruto = Number(inputAtualizaClima?.value);
        const atualizaClima = normalizarIntervaloClima(atualizaClimaBruto);

        if (inputAtualizaClima && (!Number.isFinite(atualizaClimaBruto) || atualizaClimaBruto < MINIMO_ATUALIZACAO_CLIMA_MINUTOS)) {
            inputAtualizaClima.value = String(MINIMO_ATUALIZACAO_CLIMA_MINUTOS);
            const statusCidade = document.getElementById('status-busca-cidade');
            if (statusCidade) {
                statusCidade.textContent = 'Intervalo ajustado para o mínimo de 120 minutos (2 horas).';
            }
        }

        const dataContagem =
            document.getElementById('data-contagem').value;

        const descricaoContagem =
            document.getElementById('descricao-contagem').value;


        const ativaTMDB =
            Boolean(document.getElementById('habilitar-tmdb')?.checked);

        const chaveTMDB =
            document.getElementById('credencial-tmdb')?.value.trim() ?? '';

        const salvarImagemCatalogo =
            Boolean(document.getElementById('salvar-imagem-catalogo')?.checked);

        const corSol =
            document.getElementById('cor-sol')?.value || '#e0e025';

        const corPlanetaHora =
            document.getElementById('cor-planeta-hora')?.value || '#1d52a8';

        const corPlanetaMinuto =
            document.getElementById('cor-planeta-minuto')?.value || '#f97316';

        const corPlanetaSegundo =
            document.getElementById('cor-planeta-segundo')?.value || '#808080';

        const localizacaoAlterada =
            String(cidade || '').trim() !== String(configuracoes?.cidade || '').trim() ||
            Number(latitude) !== Number(configuracoes?.latitude) ||
            Number(longitude) !== Number(configuracoes?.longitude);

        const ultimaAtualizacaoClima = localizacaoAlterada
            ? null
            : (configuracoes?.ultimaAtualizacaoClima ?? null);

        const novaConfiguracao = new Configuracao(
            configuracoes?.id ?? null,
            ativaMAL,
            ativaOutlook,
            chaveOutlook,
            ativaGoogle,
            chaveGoogle,
            cidade,
            latitude,
            longitude,
            ativaClima,
            atualizaClima,
            dataContagem,
            descricaoContagem,
            ativaTMDB,
            chaveTMDB,
            salvarImagemCatalogo,
            corSol,
            corPlanetaHora,
            corPlanetaMinuto,
            corPlanetaSegundo,
            ultimaAtualizacaoClima,
            chaveMAL,
            usuarioMAL,
            ultimaSincronizacaoMAL,
            primeiraSincronizacaoMALConcluida,
            configuracoes?.usuarioId ?? null
        );

        const htmlOriginalSalvar = btnSalvar.innerHTML;
        btnSalvar.disabled = true;
        btnSalvar.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Salvando...';
        mostrarFeedbackGeral('Salvando configurações...', 'muted');

        try {
            configuracoes = (await vm.salvarConfiguracao(novaConfiguracao))[0];
            configuracaoView.atualizarDescricaoSalvarImagemCatalogo(
                Boolean(configuracoes?.salvarImagemCatalogo)
            );
            mostrarFeedbackGeral('Configurações salvas com sucesso.', 'success');
        } catch (erro) {
            mostrarFeedbackGeral(
                erro?.message || 'Não foi possível salvar as configurações.',
                'danger'
            );
            return;
        } finally {
            btnSalvar.disabled = false;
            btnSalvar.innerHTML = htmlOriginalSalvar;
        }

        const ultimaEl = document.getElementById('clima-ultima-atualizacao');
        if (ultimaEl) {
            ultimaEl.textContent = configuracaoView.formatarUltimaAtualizacaoClima(
                configuracoes?.ultimaAtualizacaoClima
            );
        }

        const statusMAL = await atualizarStatusMALNaTela();
        if (!ativaMAL) {
            configuracaoView.mostrarFeedbackMAL(
                'Configurações salvas. Integração MyAnimeList desativada — nenhuma requisição será enviada à API.',
                'secondary'
            );
        } else if (!estavaMALAtivo && !configuracoes?.primeiraSincronizacaoMALConcluida) {
            if (statusMAL?.connected || (statusMAL?.temClientId && usuarioMAL)) {
                await executarSincronizacaoMAL('completa');
            } else {
                configuracaoView.mostrarFeedbackMAL(
                    'Integração ativada! Conecte sua conta MyAnimeList (ou salve Client ID + usuário) para iniciar a importação completa.',
                    'info'
                );
            }
        }

    });
}

