    import "./Utils/bootstrap.js";
    import utils from "./Utils/utils.js";
    import { EstudoViewModel } from "./modulos/estudo/EstudoViewModel.js";
    import { EstudoView } from "./modulos/estudo/EstudoView.js";
    import { CatalogoViewModel } from "./modulos/catalogo/CatalogoViewModel.js";
    import { CatalogoView } from "./modulos/catalogo/CatalogoView.js";
    import { TarefasViewModel } from "./modulos/tarefas/TarefasViewModel.js";
    import { TarefasView } from "./modulos/tarefas/TarefasView.js";
    import { AgendaViewModel } from "./modulos/agenda/AgendaViewModel.js";
    import { AgendaView } from "./modulos/agenda/AgendaView.js";
    import { ClimaViewModel } from "./modulos/clima/ClimaViewModel.js";
    import { ClimaView } from "./modulos/clima/ClimaView.js";
    import { ContagemViewModel } from "./modulos/contagem/ContagemViewModel.js";
    import { ContagemView } from "./modulos/contagem/ContagemView.js";
    import { ContadorViewModel } from "./modulos/contador/ContadorViewModel.js";
    import { ContadorView } from "./modulos/contador/ContadorView.js";
    import { RelogioViewModel } from "./modulos/relogio/RelogioViewModel.js";
    import { RelogioView } from "./modulos/relogio/RelogioView.js";
    import { ConfiguracaoViewModel } from "./modulos/configuracoes/ConfiguracaoViewModel.js";
    import { ConfiguracaoView } from "./modulos/configuracoes/ConfiguracaoView.js";
    import { FinanceiroViewModel } from "./modulos/financeiro/FinanceiroViewModel.js";
    import { FinanceiroView } from "./modulos/financeiro/FinanceiroView.js";
    import { ContasViewModel } from "./modulos/contas/ContasViewModel.js";
    import { ContasView } from "./modulos/contas/ContasView.js";
    import { NesteDiaViewModel } from "./modulos/nesteDia/NesteDiaViewModel.js";
    import { NesteDiaView } from "./modulos/nesteDia/NesteDiaView.js";
    import { ContatosViewModel } from "./modulos/contatos/ContatosViewModel.js";
    import { normalizarIntervaloClima } from "./modulos/clima/climaCodigos.js";
    import { PomodoroViewModel } from "./modulos/pomodoro/PomodoroViewModel.js";
    import { PomodoroView } from "./modulos/pomodoro/PomodoroView.js";
    import { DiarioViewModel } from "./modulos/diario/DiarioViewModel.js";
    import { DiarioView } from "./modulos/diario/DiarioView.js";
    import { CuidadosPessoaisViewModel } from "./modulos/cuidadosPessoais/CuidadosPessoaisViewModel.js";
    import { CuidadosPessoaisView } from "./modulos/cuidadosPessoais/CuidadosPessoaisView.js";
    import apiMAL from "./integracoes/MyAnimeList.js";

    let climaIntervalId = null;
    let malIntervalId = null;
    let pomodoroViewAtivo = null;

   export async function inicializarHome() {
    if (climaIntervalId) {
        clearInterval(climaIntervalId);
        climaIntervalId = null;
    }
    if (malIntervalId) {
        clearInterval(malIntervalId);
        malIntervalId = null;
    }
    if (pomodoroViewAtivo) {
        pomodoroViewAtivo.destruir();
        pomodoroViewAtivo = null;
    }
    const botaoTarefa = document.getElementById('adiciona-tarefa'); 
    const botaoCatalogo = document.getElementById("adicionarCatalogo");   
    const botaoCurso = document.getElementById("adicionarCurso");
    const botaoTransacao = document.getElementById('adicionarTransacao');
    const tvm = new TarefasViewModel("tarefas");
    const tarefaView = new TarefasView(tvm);
    const evm = new EstudoViewModel("cursos");
    const estudoView = new EstudoView(evm);
    const cvm = new CatalogoViewModel("catalogo");
    const catalogoView = new CatalogoView(cvm);
    const avm = new AgendaViewModel("agenda");
    const agendaView = new AgendaView(avm);
    const clvm = new ClimaViewModel("clima");
    const climaView = new ClimaView(clvm);
    const ctvm = new ContagemViewModel();
    const contagemView = new ContagemView(ctvm);
    const ctdvm = new ContadorViewModel();
    const contadorView = new ContadorView(ctdvm);
    const rvm = new RelogioViewModel();
    const relogioView = new RelogioView(rvm);    
    const cfvm = new ConfiguracaoViewModel('configuracoes');
    const configuracaoView = new ConfiguracaoView(cfvm);
    const cf = new FinanceiroViewModel();
    const contasVM = new ContasViewModel();
    const contasView = new ContasView(contasVM);
    const financeiroView = new FinanceiroView(cf, {
        onDadosAlterados: async () => {
            const lista = await cf.obterTransacoes();
            await financeiroView.renderTransacoesAVencer('proximos-transacoes', 7, lista);
            await contasView.renderContas('lista-contas', lista);
        }
    });

        const configuracoes = (await cfvm.obterConfiguracoes())[0];
        const contatosVM = new ContatosViewModel("contatos");
        await evm.obterCursos(); 
        await tvm.obterTarefas();   
        await cvm.obterCatalogo(); 
        await avm.obterAgenda();
        await contasVM.obterContas();
        await contatosVM.obterContatos();
        const diarioVM = new DiarioViewModel("diario");
        const diarioView = new DiarioView(diarioVM);
        await diarioVM.obterEntradas();
        await avm.gerarRecorrenciasAgenda();     
        
        estudoView.renderCursando("lista-cursando");
        tarefaView.listarTarefas('lista-tarefa')
        diarioView.renderPreviaHome('lista-diario-home');
        catalogoView.renderAssistindo(['Assistindo','Re-Assistindo'],'lista-assistindo')
        financeiroView.renderTransacoesAVencer('proximos-transacoes', 7)
        agendaView.renderCalendario('calendario')

        const cpVM = new CuidadosPessoaisViewModel("cuidados-pessoais");
        const cpView = new CuidadosPessoaisView(cpVM);
        try {
            await cpVM.carregarResumo();
            cpView.renderResumoHome('resumo-cuidados-home');
        } catch (erro) {
            console.warn('Resumo de cuidados pessoais indisponível na home:', erro?.message || erro);
            cpView.renderResumoHome('resumo-cuidados-home');
        }

        if (configuracoes?.ativaClima) {
            await climaView.exibirClima('clima', {
                ativaClima: true,
                cidadeConfig: configuracoes.cidade
            });

            const sincronizarClima = async () => {
                if (!document.getElementById('clima')) {
                    if (climaIntervalId) {
                        clearInterval(climaIntervalId);
                        climaIntervalId = null;
                    }
                    return;
                }
                try {
                    const configAtual = (await cfvm.obterConfiguracoes())[0];
                    if (!configAtual?.ativaClima) {
                        if (climaIntervalId) {
                            clearInterval(climaIntervalId);
                            climaIntervalId = null;
                        }
                        climaView.ocultarClima('clima');
                        return;
                    }

                    const resultado = await clvm.atualizarClima(configAtual);
                    if (resultado.atualizado) {
                        await climaView.exibirClima('clima', {
                            ativaClima: true,
                            cidadeConfig: configAtual.cidade
                        });
                    }
                } catch (erro) {
                    console.error('Erro ao atualizar previsão do tempo:', erro);
                }
            };

            await sincronizarClima();

            const intervaloMinutos = normalizarIntervaloClima(configuracoes.atualizaClima);
            climaIntervalId = setInterval(sincronizarClima, intervaloMinutos * 60000);
        } else {
            climaView.ocultarClima('clima');
        }

        if (configuracoes?.ativaMAL) {
            const verificarMAL = async () => {
                try {
                    const configAtual = (await cfvm.obterConfiguracoes())[0];
                    if (!configAtual?.ativaMAL) {
                        if (malIntervalId) {
                            clearInterval(malIntervalId);
                            malIntervalId = null;
                        }
                        return;
                    }
                    const res = await apiMAL.executarVerificacaoDiaria(configAtual);
                    if (res?.ok && ((res.inseridosAnime || 0) + (res.inseridosManga || 0)) > 0) {
                        await cvm.obterCatalogo();
                        catalogoView.renderAssistindo(['Assistindo', 'Re-Assistindo'], 'lista-assistindo');
                    }
                } catch (erro) {
                    console.warn('Verificação diária do MyAnimeList não concluída:', erro?.message || erro);
                }
            };
            verificarMAL();
            malIntervalId = setInterval(verificarMAL, 60 * 60 * 1000);
        }

        contagemView.exibirContagem('contagemRegressiva')
        contadorView.exibirContador('contador')
        const pomodoroVM = new PomodoroViewModel();
        pomodoroViewAtivo = new PomodoroView(pomodoroVM);
        pomodoroViewAtivo.exibirPomodoro('pomodoro');
        relogioView.exibirRelogio('relogio')
        contasView.renderContas('lista-contas')
        const nesteDiaVM = new NesteDiaViewModel({
            agenda: avm.agenda,
            catalogo: cvm.catalogo,
            cursos: evm.cursos,
            contatos: contatosVM.contatos
        });
        const nesteDiaView = new NesteDiaView(nesteDiaVM);
        nesteDiaView.renderNesteDia('lista-neste-dia');

        const formCatalogoHTML = await utils.carregarFormulario("/pages/partials/formCatalogo.html");
        catalogoView.formHTML = formCatalogoHTML;
        const formAgendaHTML = await utils.carregarFormulario("/pages/partials/formAgenda.html");
        agendaView.formHTML = formAgendaHTML;
        const formCursoHTML = await utils.carregarFormulario("/pages/partials/formCurso.html");
        estudoView.formHTML = formCursoHTML;
        const formTransacaoHTML = await utils.carregarFormulario("/pages/partials/formTransacao.html");
        financeiroView.formHTML = formTransacaoHTML
        // const alertTrigger = document.getElementById('liveAlertPlaceholder')

        // if (alertTrigger) {
        //     alertTrigger.addEventListener('click', () => {
        //         mostrarAlerta('Nice, you triggered this alert message!', 'success')
        //     })
        // }

        //Adicionar transação
        botaoTransacao.addEventListener("click", async () => {
            await financeiroView.abrirModalCriarTransacao();
        });

        //Adicionar catalogo
        botaoCatalogo.addEventListener("click", async () => {
            await catalogoView.abrirModalCriarCatalogo();
        });
        //Adicionar curso
        botaoCurso.addEventListener("click", async () => {
            await estudoView.abrirModalCriarCursos();
        });
        // Adiciona ou atualiza tarefa rápida na Home
        const inputDescricaoTarefa = document.getElementById('descricao-tarefa');
        const inputIdTarefaEl = document.getElementById('id-tarefa');

        const salvarTarefaRapida = async () => {
            const descricaoTarefa = inputDescricaoTarefa?.value.trim() || '';
            const inputIdTarefa = inputIdTarefaEl?.value || '';

            if (!descricaoTarefa) {
                inputDescricaoTarefa?.focus();
                return;
            }

            if (inputIdTarefa) {
                const existente = await tvm.obterTarefaPorID(inputIdTarefa);
                await tvm.salvarTarefa({
                    ...(existente || {}),
                    id: inputIdTarefa,
                    tarefa: descricaoTarefa
                });
            } else {
                await tvm.salvarTarefa({
                    tarefa: descricaoTarefa,
                    adicionado: new Date().toISOString(),
                    feito: false,
                    prioridade: 'media',
                    progresso: 0
                });
            }

            if (inputDescricaoTarefa) inputDescricaoTarefa.value = '';
            if (inputIdTarefaEl) inputIdTarefaEl.value = '';
            const iconeBotao = botaoTarefa?.querySelector('i');
            if (iconeBotao) iconeBotao.className = 'bi bi-plus-lg';
            botaoTarefa?.setAttribute('title', 'Adicionar Tarefa');

            await tarefaView.listarTarefas('lista-tarefa');
        };

        botaoTarefa?.addEventListener("click", async (evento) => {
            evento.preventDefault();
            await salvarTarefaRapida();
        });

        inputDescricaoTarefa?.addEventListener("keydown", async (evento) => {
            if (evento.key === "Enter") {
                evento.preventDefault();
                await salvarTarefaRapida();
            }
        });

    } 

