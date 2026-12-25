import utils from "../../Utils/utils.js";
import TemporadaView from "./TemporadasView.js"
import { StatusViewModel } from "../status/StatusViewModel.js";
import { PlataformaViewModel } from "../plataformas/PlataformasViewModel.js";
import { TipoViewModel } from "../tipos/TipoViewModel.js";
import { graficoBarra } from "../../componentes/graficos/GraficosFactory.js";
import { criarDataTable } from "../../componentes/tabelas/DataTable.js";
import { colunaAcoes } from "../../componentes/tabelas/colunasAcoes.js";
import { abrirModalAcao } from "../../Utils/modal.js";
import Catalogo from "./catalogoModel.js";
import { ConfiguracaoViewModel } from '../../modulos/configuracoes/ConfiguracaoViewModel.js';
const cfvm = new ConfiguracaoViewModel();
const dadosConfig = (await cfvm.obterConfiguracoes())[0];

export class CatalogoView {
    constructor(vm, temporadaVM = new TemporadaView()) {
        this.vm = vm;
        this.temporadaVM = temporadaVM;
        this.registrarEventosTabela();
        this.editarColecao();
        this.paginaAtualColecao = 1;
        this.itensPorPaginaColecao = 4; // Ajuste este número para quantos cards
        this.resultadosBuscaTMDB = [];
        this.termoBuscaTMDB = '';
        this.paginaAtualBusca = 1;
        this.itensPorPaginaBusca = 4;
    }

    registrarEventosTabela() {
        const tabela = document.getElementById("tabelaCatalogo");
        if (!tabela) return;

        tabela.addEventListener("click", async (e) => {
            const btnEditar = e.target.closest(".btn-editar");
            const btnExcluir = e.target.closest(".btn-excluir");

            if (btnEditar) {
                await this.abrirModalEditarCatalogo(btnEditar.dataset.id);
            }

            if (btnExcluir) {
                await this.abrirModalExcluirCatalogo(btnExcluir.dataset.id);
            }
        });
    };

    async abrirModalExcluirCatalogo(id) {
        abrirModalAcao({
            titulo: "Excluir título",
            conteudoHTML: `<p>Deseja realmente excluir este título?</p>`,
            textoConfirmar: "Excluir",
            classeBotao: "btn-danger",

            onConfirmar: async () => {
                await this.vm.excluirTitulo(id);
                await this.listarCatalogo();
            }
        });
    };

    async abrirModalCriarCatalogo() {
        abrirModalAcao({
            titulo: "Adicionar título",
            conteudoHTML: this.formHTML,
            textoConfirmar: "Salvar",

            onConfirmar: async () => {
                const form = document.getElementById("formCatalogo");

                if (!form.checkValidity()) {
                    form.reportValidity();
                    return false;
                }

                await this.salvarFormularioCatalogo(form);

                const possuiTabela = document.getElementById("tabelaCatalogo");
                const possuiGridCards = document.getElementById("saved-grid");
                if (possuiTabela) {
                    await this.listarCatalogo();
                } else if (possuiGridCards) {
                    await this.listarColecao();
                }
            }
        });

        utils.limparFormulario();

        await this.listarTipos("tipo-adicionar");
        await this.listarPlataforma("plataforma-adicionar");
        await this.listarStatus("status-adicionar");

        const btnBuscarTMDB = document.getElementById("btn-buscar-tmdb-manual");
        if (btnBuscarTMDB) {
            // Remove qualquer listener antigo para não duplicar cliques
            const novoBtn = btnBuscarTMDB.cloneNode(true);
            btnBuscarTMDB.parentNode.replaceChild(novoBtn, btnBuscarTMDB);

            novoBtn.addEventListener("click", async (e) => {
                e.preventDefault();
                await this.vincularCamposFormularioTMDB();
            });
        }
    };

    async abrirModalEditarCatalogo(id, { abaInicial = 'dados-tab' } = {}) {
        const titulo = await this.vm.obterTituloPorID(id);
        if (!titulo) return;

        abrirModalAcao({
            titulo: "Editar título",
            conteudoHTML: this.formHTML,
            textoConfirmar: "Salvar alterações",

            onConfirmar: async () => {
                const form = document.getElementById("formCatalogo");

                if (!form.checkValidity()) {
                    form.reportValidity();
                    return false;
                }

                await this.salvarFormularioCatalogo(form);

                // Atualiza a tela de forma adaptável baseado no componente ativo no DOM
                const possuiTabela = document.getElementById("tabelaCatalogo");
                const possuiGridCards = document.getElementById("saved-grid");

                if (possuiTabela) {
                    await this.listarCatalogo();
                } else if (possuiGridCards) {
                    await this.listarColecao();
                }
            }
        });

        // Carrega as tabelas auxiliares nos selects da modal
        await this.listarTipos("tipo-adicionar");
        await this.listarPlataforma("plataforma-adicionar");
        await this.listarStatus("status-adicionar");

        const formatarInputDateTime = (valor) => {
            if (!valor) return '';
            const d = new Date(valor);
            return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16);
        };

        // Preenchimento da Aba 1 (Dados Gerais)
        document.getElementById("id-adicionar").value = titulo.id;
        document.getElementById('titulo-adicionar').value = titulo.Titulo || '';
        document.getElementById('capa-adicionar').value = titulo.Capa || '';
        document.getElementById('data-inicio').value = formatarInputDateTime(titulo.Inicio);
        document.getElementById('data-fim').value = formatarInputDateTime(titulo.Fim);
        if (titulo.Tipo?.id) document.getElementById('tipo-adicionar').value = titulo.Tipo.id;
        if (titulo.Status?.id) document.getElementById('status-adicionar').value = titulo.Status.id;
        if (titulo.Plataforma?.id) document.getElementById('plataforma-adicionar').value = titulo.Plataforma.id;
        document.getElementById('episodios-adicionar').value = titulo.Episodios ?? 0;
        document.getElementById('assistidos-adicionar').value = titulo.Assistidos ?? 0;
        document.getElementById('temporada-adicionar').value = titulo.Temporadas ?? 0;
        document.getElementById('pontuacao-adicionar').value = titulo.Score ?? 0;
        document.getElementById('vezes-adicionar').value = titulo.Vezes ?? 0;

        // Preenchimento dos metadados ocultos de controle
        if (document.getElementById('id-tmdb-adicionar')) document.getElementById('id-tmdb-adicionar').value = titulo.IdTMDB || '';
        if (document.getElementById('original-name-adicionar')) document.getElementById('original-name-adicionar').value = titulo.Original_Name || '';
        if (document.getElementById('first-air-date-adicionar')) document.getElementById('first-air-date-adicionar').textContent = utils.formatarDataBR(titulo.First_Air_Date) || 'N/A';
        if (document.getElementById('tmdb-lbl-vote')) document.getElementById('tmdb-lbl-vote').textContent = titulo.Vote_Average || 'N/A';
        if (document.getElementById('tmdb-lbl-pop')) document.getElementById('tmdb-lbl-pop').textContent = titulo.Popularity ? Number(titulo.Popularity).toFixed(1) : 'N/A';
        if (document.getElementById('tmdb-lbl-year')) document.getElementById('tmdb-lbl-year').textContent = titulo.Year || 'N/A';
        if (document.getElementById('overview-adicionar')) document.getElementById('overview-adicionar').value = titulo.Overview || '';

        // Renderiza o pôster no preview gráfico
        const previewImg = document.getElementById('poster-path-adicionar');
        if (previewImg) {
            previewImg.src = utils.renderMiniatura(titulo.Poster_Path);
        }

        // Renderiza a segunda aba com as temporadas e episódios já salvos no banco
        if (titulo.listaTemporadas && titulo.listaTemporadas.length > 0) {
            this.temporadaVM.renderizarAbaTemporadas(titulo.listaTemporadas);
        } else {
            const containerAlvo = document.getElementById("accordionTemporadas");
            if (containerAlvo) {
                containerAlvo.innerHTML = '<p class="text-muted text-center my-3">Nenhuma temporada encontrada.</p>';
            }
        }

        if (abaInicial) {
            const tabBtn = document.getElementById(abaInicial);
            if (tabBtn && typeof bootstrap !== 'undefined' && bootstrap.Tab) {
                bootstrap.Tab.getOrCreateInstance(tabBtn).show();
            }
        }

        const btnBuscarTMDB = document.getElementById("btn-buscar-tmdb-manual");
        
        if (btnBuscarTMDB) {
            const novoBtn = btnBuscarTMDB.cloneNode(true);
            btnBuscarTMDB.parentNode.replaceChild(novoBtn, btnBuscarTMDB);

            novoBtn.addEventListener("click", async (e) => {
                e.preventDefault();

                await this.vincularCamposFormularioTMDB();
            });
        };
    };


    async vincularCamposFormularioTMDB() {
        const nomeInput = document.getElementById('titulo-adicionar')?.value.trim();
        const idTMDB = document.getElementById("id-tmdb-adicionar")?.value;
        const tipo = document.getElementById("tipo-adicionar")?.value;

        if (!nomeInput && !idTMDB) {
            alert("⚠️ Por favor, digite o nome do título ou o ID do TMDB antes de realizar a busca!");
            return;
        }
        
        try {
            let item;
            if (idTMDB) {
                item = await this.vm.obterDadosTMDBPorId(idTMDB, tipo);
            } else {
                item = await this.vm.obterDadosTMDBPorDescricao(nomeInput, tipo);
            }

            if (document.getElementById('titulo-adicionar')) document.getElementById('titulo-adicionar').value = item.titulo || nomeInput;
            if (document.getElementById('overview-adicionar')) document.getElementById('overview-adicionar').value = item.sinopse || '';
            if (document.getElementById('id-tmdb-adicionar')) document.getElementById('id-tmdb-adicionar').value = item.id_tmdb || '';
            if (document.getElementById('tmdb-lbl-vote')) document.getElementById('tmdb-lbl-vote').textContent = item.media_votos || '0';
            if (document.getElementById('tmdb-lbl-pop')) document.getElementById('tmdb-lbl-pop').textContent = item.popularidade || 'N/A';
            if (document.getElementById('tmdb-lbl-year')) document.getElementById('tmdb-lbl-year').textContent = item.ano || 'N/A';
            if (document.getElementById('first-air-date-adicionar')) document.getElementById('first-air-date-adicionar').textContent = utils.formatarDataBR(item.exibicao) || 'N/A';
            const previewImg = document.getElementById('poster-path-adicionar');
            const posterInput = document.getElementById('capa-adicionar');

            if (previewImg) {
                previewImg.src = item.poster || '';
            }

            if (posterInput) {
                posterInput.value = item.poster || '';
            }

            if (document.getElementById('temporada-adicionar') && item.total_temporadas !== null && item.total_temporadas !== undefined) {
                document.getElementById('temporada-adicionar').value = item.total_temporadas;
            }
            if (document.getElementById('episodios-adicionar') && item.total_episodios !== null && item.total_episodios !== undefined) {
                document.getElementById('episodios-adicionar').value = item.total_episodios;
            }

            // Renderização na Segunda Aba (Aba de Temporadas e Episódios)
            if (item.temporadas && item.temporadas.length > 0) {
                const temporadasTratadas = await this.vm.normalizarTemporadasTMDB(item.temporadas);
                this.temporadaVM.renderizarAbaTemporadas(temporadasTratadas);
            }

            alert(`✅ Dados sincronizados na tela com sucesso!`);
        } catch (error) {
            alert(`❌ Erro ao buscar dados: ${error.message}`);
        }
    };

    async salvarFormularioCatalogo(form, { listaTemporadasOverride = null, dadosTMDBOverride = null } = {}) {
        let dadosTMDB = {};
        if (dadosTMDBOverride) {
            dadosTMDB = dadosTMDBOverride;
        } else if (form.dataset.payload) {
            try {
                dadosTMDB = JSON.parse(form.dataset.payload);
            } catch (e) {
                console.error("Erro ao ler payload do formulário", e);
            }
        }

        const idInput = form.querySelector('#id-adicionar')?.value || null;
        const descricao = dadosTMDB.titulo || form.querySelector('#titulo-adicionar')?.value || '';
        const capa = dadosTMDB.posterPath || form.querySelector('#capa-adicionar')?.value || '';
        const dataInicio = form.querySelector('[id^="data-inicio-buscar"]')?.value || form.querySelector('#data-inicio')?.value || '';
        const dataFim = form.querySelector('[id^="data-fim-buscar"]')?.value || form.querySelector('#data-fim')?.value || '';
        const tipoId = form.querySelector('[id^="tipo-buscar"]')?.value || form.querySelector('#tipo-adicionar')?.value || '';
        const statusId = dadosTMDB.statusId || form.querySelector('#status-adicionar')?.value || '';
        const plataformaId = form.querySelector('[id^="plataforma-buscar"]')?.value || form.querySelector('#plataforma-adicionar')?.value || '';  
        const episodios = dadosTMDB.episodios ?? form.querySelector('#episodios-adicionar')?.value ?? 0;
        const assistidos = form.querySelector('[id^="assistidos-buscar"]')?.value ?? form.querySelector('#assistidos-adicionar')?.value ?? 0;
        const temporada = dadosTMDB.temporada ?? form.querySelector('#temporada-adicionar')?.value ?? 0;
        const pontuacao = form.querySelector('[id^="pontuacao-buscar"]')?.value ?? form.querySelector('#pontuacao-adicionar')?.value ?? 0;
        const vezes = form.querySelector('#vezes-adicionar')?.value || 1;
        const idtmdb = dadosTMDB.idtmdb || form.querySelector('#id-tmdb-adicionar')?.value || '';
        const originalName = dadosTMDB.originalName || descricao;
        const overview = dadosTMDB.overview ?? form.querySelector('#overview-adicionar')?.value ?? '';
        const posterPath = capa;
        const popularity = dadosTMDB.popularity ?? form.querySelector('#tmdb-lbl-pop')?.textContent ?? '0';
        const firstAirDate = dadosTMDB.firstAirDate ?? form.querySelector('#first-air-date-adicionar')?.textContent ?? '';
        const year = dadosTMDB.year ?? form.querySelector('#tmdb-lbl-year')?.textContent ?? '';
        const voteAverage = dadosTMDB.scoreTMDB ?? form.querySelector('#tmdb-lbl-vote')?.textContent ?? '0';

        let listaTemporadas = [];
        if (Array.isArray(listaTemporadasOverride)) {
            listaTemporadas = listaTemporadasOverride;
        } else {
            const elementosTemporadas = form.querySelectorAll('#accordionTemporadas .item-temporada');
            elementosTemporadas.forEach(elTemp => {
                const id = elTemp.dataset.id || null;
                const tituloId = idInput || null;
                const idTMDBTemporada = elTemp.dataset.temporadaidtmdb || null;
                const numeroTemporada = Number(elTemp.dataset.temporada) || 0;
                const nomeTemporada = elTemp.querySelector('.titulo-temporada')?.textContent || `Temporada ${numeroTemporada}`;
                const sinopseTemporada = elTemp.querySelector('.sinopse-temporada')?.textContent || '';
                const estreiaBruta = elTemp.dataset.estreia || (elTemp.querySelector('.estreia-temporada')?.textContent || '').replace(/^Estreia:\s*/i, '').trim();
                const estreiaTemporada = (estreiaBruta && estreiaBruta !== 'N/A') ? utils.formatarParaISO(estreiaBruta) : null;
                const posterTemporada = elTemp.querySelector('.poster-temporada')?.getAttribute('src') || '';
                const votosTempNum = Number(elTemp.dataset.votos ?? elTemp.querySelector('.nota-temporada')?.textContent.replace('Nota TMDB: ', ''));
                const votosTemporada = Number.isFinite(votosTempNum) ? votosTempNum : 0;

                const epsElements = elTemp.querySelectorAll('.item-episodio');
                const listaEpisodios = [];

                epsElements.forEach(elEp => {
                    const idEp = elEp.dataset.id || null;
                    const temporadaId = id || null;
                    const idTMDBEp = elEp.dataset.epidtmdb || null;
                    const numeroEpisodio = Number(elEp.dataset.epnumero) || 0;
                    const assistidoInput = elEp.querySelector('input.chk-episodio-assistido');
                    const assistido = assistidoInput ? assistidoInput.checked : false;
                    const tituloEpisodio = elEp.querySelector('.titulo-episodio')?.textContent || `Episódio ${numeroEpisodio}`;
                    const sinopseEp = elEp.querySelector('.sinopse-episodio')?.textContent || '';
                    const duracaoNum = Number(elEp.dataset.duracao ?? (elEp.querySelector('.duracao-episodio')?.textContent || '').replace(/\D+/g, ''));
                    const duracaoEp = Number.isFinite(duracaoNum) ? duracaoNum : 0;
                    const estreiaEpBruta = elEp.dataset.estreia || (elEp.querySelector('.exibicao-episodio')?.textContent || '').trim();
                    const estreiaEp = (estreiaEpBruta && estreiaEpBruta !== 'N/A') ? utils.formatarParaISO(estreiaEpBruta) : null;
                    const votosEpNum = Number(elEp.dataset.votos ?? elEp.querySelector('.votos-episodio')?.textContent);
                    const votosEp = Number.isFinite(votosEpNum) ? votosEpNum : 0;

                    listaEpisodios.push({
                        id: idEp,
                        temporadaId: temporadaId,
                        id_tmdb_episodio: idTMDBEp,
                        numero_episodio: numeroEpisodio,
                        assistido: assistido,
                        titulo_episodio: tituloEpisodio,
                        sinopse: sinopseEp,
                        duracao: duracaoEp,
                        estreia: estreiaEp,
                        votos: votosEp
                    });
                });

                listaTemporadas.push({
                    id: id,
                    tituloId: tituloId,
                    id_tmdb_temporada: idTMDBTemporada,
                    numero_temporada: numeroTemporada,
                    nome_temporada: nomeTemporada,
                    sinopse: sinopseTemporada,
                    estreia: estreiaTemporada,
                    poster: posterTemporada,
                    votos: votosTemporada,
                    quantidade_episodios: listaEpisodios.length,
                    listaEpisodios: listaEpisodios
                });
            });
        }

        let adicaoOriginal = new Date();
        if (idInput) {
            const tituloExistente = await this.vm.obterTituloPorID(idInput);
            if (tituloExistente) {
                adicaoOriginal = tituloExistente.Adicao;
            }
        }

        const titulo = new Catalogo(
            idInput,
            descricao,
            capa,
            tipoId,
            statusId,
            plataformaId,
            dataInicio ? utils.formatarParaISO(dataInicio) : null,
            dataFim ? utils.formatarParaISO(dataFim) : null,
            Number(episodios) || 0,
            Number(assistidos) || 0,
            Number(temporada) || 0,
            Number(pontuacao) || 0,
            Number(vezes) || 1,
            adicaoOriginal,
            idtmdb,
            originalName,
            overview,
            posterPath,
            popularity,
            (firstAirDate && firstAirDate !== 'N/A') ? utils.formatarParaISO(firstAirDate) : null,
            year,
            voteAverage,
            listaTemporadas
        );
        return await this.vm.salvarTitulo(titulo);
    };

    // Método para listar a coleção de títulos e renderizar em cards
    async listarColecao() {
        const savedGrid = document.getElementById('saved-grid');
        if (!savedGrid) return;

        savedGrid.innerHTML = '<p class="text-muted text-center my-4">Carregando sua lista...</p>';

        try {
            const dados = await this.vm.obterCatalogo();

            // Ordena por data de adição decrescente
            const listaOrdenada = dados.sort(
                (b, a) => new Date(a.Adicao).getTime() - new Date(b.Adicao).getTime()
            );

            // Como a listagem padrão busca tudo do banco de uma vez, fazemos a paginação no frontend com slice
            const totalPaginas = Math.ceil(listaOrdenada.length / this.itensPorPaginaColecao);
            const indiceInicio = (this.paginaAtualColecao - 1) * this.itensPorPaginaColecao;
            const indiceFim = indiceInicio + this.itensPorPaginaColecao;
            const itensPaginados = listaOrdenada.slice(indiceInicio, indiceFim);

            // Chama o renderizador unificado
            this.renderizarGradeColecao(savedGrid, itensPaginados, totalPaginas, this.paginaAtualColecao);

        } catch (error) {
            savedGrid.innerHTML = '<p class="text-center text-danger my-4">Erro ao carregar sua lista.</p>';
            console.error(error);
        }
    };

    async listarColecaoPorDescricao(termoBusca, paginaAlvo = 1) {
        const savedGrid = document.getElementById('saved-grid');
        const btnBuscar = document.getElementById("buscar-catalogo-button");
        const inputBuscar = document.getElementById("buscar-catalogo-input");

        if (!savedGrid) return;

        // Feedback visual de Loading
        if (btnBuscar) {
            btnBuscar.disabled = true;
            btnBuscar.innerHTML = `<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Buscando...`;
        }
        if (inputBuscar) inputBuscar.disabled = true;

        savedGrid.innerHTML = '<p class="text-muted text-center my-4">Pesquisando na sua coleção...</p>';

        try {
            const resultadoPaginado = await this.vm.obterCatalogoPorDescricao(termoBusca, this.itensPorPaginaColecao, paginaAlvo);

            // Extrai as propriedades corretas retornadas pela ViewModel
            const { dados, totalPaginas, paginaAtual } = resultadoPaginado;

            // Chama o renderizador passando os dados já paginados pelo backend
            this.renderizarGradeColecao(savedGrid, dados, totalPaginas, paginaAtual, termoBusca);

        } catch (error) {
            savedGrid.innerHTML = '<p class="text-center text-danger my-4">Erro ao realizar a busca local.</p>';
            console.error(error);
        } finally {
            if (btnBuscar) {
                btnBuscar.disabled = false;
                btnBuscar.innerHTML = 'Buscar';
            }
            if (inputBuscar) inputBuscar.disabled = false;
        }
    };

    // Método para listar o catálogo e renderizar na tabela
    async listarCatalogo() {
        const dados = await this.vm.obterCatalogo();
        const listaOrdenada = dados.sort(
            (a, b) => new Date(a.Adicao).getTime() - new Date(b.Adicao).getTime()
        );

        criarDataTable({
            tabelaId: "tabelaCatalogo",
            dados: listaOrdenada,
            colunas: [
                { title: "Título", data: "Titulo" },
                {
                    title: "Tipo",
                    data: "Tipo",
                    render: (data) => data.descricao
                },
                {
                    title: "Status", data: "Status",
                    render: (data) => data.descricao
                },
                {
                    title: "Plataforma", data: "Plataforma",
                    render: (data) => data.descricao
                },
                {
                    title: "Início",
                    data: "Inicio",
                    render: (data) => utils.formatarDataBR(data)
                },
                {
                    title: "Fim",
                    data: "Fim",
                    render: (data) => utils.formatarDataBR(data)
                },
                { title: "Episódios", data: "Episodios" },
                { title: "Assistidos", data: "Assistidos" },
                { title: "Temporadas", data: "Temporadas" },
                { title: "Score", data: "Score" },
                { title: "Vezes", data: "Vezes" },
                { title: "Dias", data: "Dias" },
                colunaAcoes({ campoId: "id" })

            ]
        });
    };

    // Renderiza o painel de estatistica na página de catálogo, com base no tipo de mídia (Filme, Serie, Desenho)
    renderEstatistica(tipo, elementoId) {
        const stats = this.vm.estatisticasPorTipo(tipo);
        const elementoDestino = document.getElementById(elementoId);

        if (elementoDestino) {
            elementoDestino.innerHTML = "";
            elementoDestino.innerHTML +=
                `
                    <div class="card">
                        <div class="card-header">
                                Estatísticas de ${tipo}
                        </div>
                        <div class="card-body">
                            <div class="d-flex justify-content-between align-items-center">
                                <p class="card-title">Dias: ${stats.dias}</p>
                                <p class="card-text">Pontuação Média: ${stats.mediaPontuacao}</p>
                            </div>
                            <div class="progress-stacked">
                                <div class="progress" role="progressbar" aria-label="Completado" aria-valuenow="${(stats.completado / 100) * stats.total}" aria-valuemin="0" aria-valuemax="100" style="width: ${(stats.completado / 100) * stats.total}%">
                                    <div class="progress-bar"></div>
                                </div>
                                <div class="progress" role="progressbar" aria-label="Assistido" aria-valuenow="${(stats.assistindo / 100) * stats.total}" aria-valuemin="0" aria-valuemax="100" style="width: ${(stats.assistindo / 100) * stats.total}%">
                                    <div class="progress-bar bg-success"></div>
                                </div>
                                <div class="progress" role="progressbar" aria-label="Dropped" aria-valuenow="${(stats.dropped / 100) * stats.total}" aria-valuemin="0" aria-valuemax="100" style="width: ${(stats.dropped / 100) * stats.total}%">
                                    <div class="progress-bar bg-danger"></div>
                                </div>
                                <div class="progress" role="progressbar" aria-label="EmEspera" aria-valuenow="${(stats.emEspera / 100) * stats.total}" aria-valuemin="0" aria-valuemax="100" style="width: ${(stats.emEspera / 100) * stats.total}%">
                                    <div class="progress-bar bg-warning"></div>
                                </div>
                                <div class="progress" role="progressbar" aria-label="Planejado" aria-valuenow="${(stats.planejado / 100) * stats.total}" aria-valuemin="0" aria-valuemax="100" style="width: ${(stats.planejado / 100) * stats.total}%">
                                    <div class="progress-bar bg-info"></div>
                                </div>
                            </div>
                            <div class="d-flex justify-content-between align-items-start mt-2">
                                <ul class="list-unstyled mb-0"> 
                                    <li>
                                        <a class="dropdown-item d-flex align-items-center gap-2 py-1" href="#"> 
                                            <span class="d-inline-block bg-success rounded-circle p-1"></span>
                                            Assistindo: ${stats.assistindo}
                                        </a>
                                    </li> 
                                    <li>
                                        <a class="dropdown-item d-flex align-items-center gap-2 py-1" href="#">
                                            <span class="d-inline-block bg-primary rounded-circle p-1"></span>
                                            Completo: ${stats.completado}
                                        </a>
                                    </li> 
                                    <li>
                                        <a class="dropdown-item d-flex align-items-center gap-2 py-1" href="#"> 
                                        <span class="d-inline-block bg-danger rounded-circle p-1"></span>
                                            Dropped: ${stats.dropped}
                                        </a>
                                    </li> 
                                    <li>
                                        <a class="dropdown-item d-flex align-items-center gap-2 py-1" href="#"> 
                                        <span class="d-inline-block bg-warning rounded-circle p-1"></span>
                                            Em Espera: ${stats.emEspera}
                                        </a>
                                    </li>  
                                    <li>
                                        <a class="dropdown-item d-flex align-items-center gap-2 py-1" href="#"> 
                                        <span class="d-inline-block bg-info rounded-circle p-1"></span>
                                            Planejado: ${stats.planejado}
                                        </a>
                                    </li> 
                                </ul>

                                <ul class="list-unstyled mb-0"> 
                                    <li>
                                        Total: ${stats.total}
                                    </li> 
                                    <li>
                                        Reassitindos: ${stats.reassistidos}
                                    </li> 
                                    <li>
                                        Episódios: ${stats.totalEpisodios}
                                    </li> 
                                </ul>
                            </div>
                        </div>
                    </div>
                `;
        }
    }

    // Renderiza os gráficos de barra para Tipo, Status e Plataforma
    renderGraficos() {
        graficoBarra(
            "graficoTipo",
            this.vm.dadosGraficoTipo(),
            "Títulos por Tipo"
        );

        graficoBarra(
            "graficoStatus",
            this.vm.dadosGraficoStatus(),
            "Títulos por Status"
        );

        graficoBarra(
            "graficoPlataforma",
            this.vm.dadosGraficoPlataforma(),
            "Títulos por Plataforma"
        );
    };

    renderizarGradeColecao(savedGrid, dados, totalPaginas, paginaAtual, termoBusca = null) {
        if (!dados || dados.length === 0) {
            savedGrid.innerHTML = '<p class="text-center text-muted my-4">Nenhum título encontrado.</p>';
            return;
        }

        savedGrid.innerHTML = '';

        // Cria a linha (row) para os cards do Bootstrap
        const divRow = document.createElement('div');
        divRow.className = 'row w-100 m-0';

        dados.forEach(item => {
            const card = document.createElement('div');
            card.className = 'card h-100 shadow-sm';
            card.style.cursor = 'pointer';
            card.setAttribute('data-id', item.id);

            const dataInicio = item.Inicio ? utils.formatarDataBR(item.Inicio) : 'Não iniciada';
            const dataFim = item.Fim ? utils.formatarDataBR(item.Fim) : 'Não finalizada';
            const textoNota = item.Score ? item.Score : 'Sem nota';
            const notaTMDB = item.Vote_Average ? item.Vote_Average : 'N/A';
            const progresso = item.Progresso ? item.Progresso : 0;
                       
            //let fonteImagem
            
            // if (dadosConfig.salvarImagemCatalogo) {
            //     // Tratamento de imagem unificado (URL ou Base64)
            //     fonteImagem = utils.renderMiniatura(item.Poster_Path);
            // } else {
            //     fonteImagem = `http://localhost:3000/${item.Poster_Path};`
            // }

            // Tratamento de imagem unificado (URL ou Base64)
            let fonteImagem = utils.renderMiniatura(item.Poster_Path);

            card.innerHTML =
                '<div class="position-relative">' +
                `<img class="card-img-top" src="${fonteImagem}" alt="${item.Titulo}" style="height: 320px;">` +
                `<span class="position-absolute top-0 start-0 badge bg-dark m-2">${item.Tipo?.descricao || 'N/A'}</span>` +
                '<div class="position-absolute bottom-0 end-0 m-2 d-flex gap-1 align-items-center">' +
                `<span class="badge bg-warning fs-6 px-2 py-1">${notaTMDB || 'N/A'}</span>` +
                `<span class="badge bg-info fs-6 px-2 py-1">${textoNota || '0'}</span>` +
                '</div>' +
                '</div>' +
                '<div class="card-body d-flex flex-column justify-content-between">' +
                '<div>' +
                `<h5 class="card-title text-truncate">${item.Titulo}</h5>` +
                '<p class="card-text small text-muted mb-2 d-flex gap-1 align-items-center">' +
                `<span class="badge bg-secondary">${item.Plataforma?.descricao || 'Não informado'}</span> ` +
                `<span class="badge bg-secondary">${item.Status?.descricao || 'Não informado'}</span> ` +
                '</p>' +
                '</div>' +
                `<div class="progress" role="progressbar" aria-label="Animated striped example" aria-valuenow="${progresso}" aria-valuemin="0" aria-valuemax="100">` +
                `<div class="progress-bar progress-bar-striped progress-bar-animated" style="width: ${progresso}%">` +
                `${progresso}%` +
                '</div>' +
                '</div>' +

                `<div class="border-top pt-2 mt-2 small text-muted">📅 ${dataInicio} até ${dataFim}</div>` +
                '</div>';

            const coluna = document.createElement('div');
            coluna.className = 'col-md-3 col-sm-6 mb-4';

            coluna.appendChild(card);
            divRow.appendChild(coluna);
        });

        savedGrid.appendChild(divRow);

        // Renderização do componente de Paginação nativo do Bootstrap (Truncada/Limitada)
        if (totalPaginas > 1) {
            const navPaginacao = document.createElement('nav');
            navPaginacao.className = 'd-flex justify-content-center mt-4 w-100';

            // Configuração da janela visual: quantos números mostrar antes e depois da página ativa
            const maxBotoesVisiveis = 2;
            let htmlItens = '';

            // Botão para ir direto para a PRIMEIRA página (mostra apenas se estiver longe dela)
            if (paginaAtual > maxBotoesVisiveis + 1) {
                htmlItens += `
                    <li class="page-item">
                        <button class="page-link btn-ir-pagina" data-pagina="1">1</button>
                    </li>
                `;
                if (paginaAtual > maxBotoesVisiveis + 2) {
                    htmlItens += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
                }
            }

            // Calcula dinamicamente o intervalo de páginas que vão aparecer na tela
            const paginaInicio = Math.max(1, paginaAtual - maxBotoesVisiveis);
            const paginaFim = Math.min(totalPaginas, paginaAtual + maxBotoesVisiveis);

            // Renderiza apenas os números que estão dentro do limite da janela calculada
            for (let i = paginaInicio; i <= paginaFim; i++) {
                const classeAtiva = (i === paginaAtual) ? 'active' : '';
                htmlItens += `
                    <li class="page-item ${classeAtiva}">
                        <button class="page-link btn-ir-pagina" data-pagina="${i}">${i}</button>
                    </li>
                `;
            }

            // Botão para ir direto para a ÚLTIMA página (mostra apenas se estiver longe dela)
            if (paginaAtual < totalPaginas - maxBotoesVisiveis) {
                if (paginaAtual < totalPaginas - maxBotoesVisiveis - 1) {
                    htmlItens += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
                }
                htmlItens += `
                    <li class="page-item">
                        <button class="page-link btn-ir-pagina" data-pagina="${totalPaginas}">${totalPaginas}</button>
                    </li>
                `;
            }

            // Montagem final com os botões de Anterior, Próximo e o miolo dinâmico calculado
            navPaginacao.innerHTML = `
                <ul class="pagination pagination-sm mb-0">
                    <li class="page-item ${paginaAtual === 1 ? 'disabled' : ''}">
                        <button class="page-link btn-ir-pagina" data-pagina="${paginaAtual - 1}">Anterior</button>
                    </li>
                    ${htmlItens}
                    <li class="page-item ${paginaAtual === totalPaginas ? 'disabled' : ''}">
                        <button class="page-link btn-ir-pagina" data-pagina="${paginaAtual + 1}">Próximo</button>
                    </li>
                </ul>
            `;

            // Mantém o mesmo escutador de cliques por delegação que já criamos
            navPaginacao.addEventListener('click', async (e) => {
                const botaoLink = e.target.closest('.btn-ir-pagina');
                if (botaoLink) {
                    const paginaSelecionada = parseInt(botaoLink.dataset.pagina);
                    if (termoBusca) {
                        await this.listarColecaoPorDescricao(termoBusca, paginaSelecionada);
                    } else {
                        this.paginaAtualColecao = paginaSelecionada;
                        await this.listarColecao();
                    }
                }
            });

            savedGrid.appendChild(navPaginacao);
        }
    };

    // Renderiza os títulos adicionados recentemente na página de catálogo
    renderRecentes(elementoId) {
        const recentes = this.vm.recentes(4);
        const elementoDestino = document.getElementById(elementoId);

        if (!elementoDestino) return;
        elementoDestino.innerHTML = "";

        recentes.forEach(titulo => {
            let fonteImagem = utils.renderMiniatura(titulo.Poster_Path);

            const card = document.createElement('div');
            card.className = 'card h-100 shadow-sm';
            card.style.cursor = 'pointer';
            card.setAttribute('data-id', titulo.id);

            const divContainer = document.createElement('div');
            divContainer.className = 'position-relative';

            const imgCapa = document.createElement('img');
            imgCapa.src = fonteImagem;
            imgCapa.alt = titulo.Titulo;
            imgCapa.className = 'card-img-top';
            imgCapa.style.height = '320px';

            const spanTipo = document.createElement('span');
            spanTipo.className = 'position-absolute top-0 start-0 badge bg-dark m-2';
            spanTipo.textContent = titulo.Tipo?.descricao || 'N/A';

            const divBadges = document.createElement('div');
            divBadges.className = 'position-absolute bottom-0 end-0 m-2 d-flex gap-1 align-items-center';

            const spanNotaTMDB = document.createElement('span');
            spanNotaTMDB.className = 'badge bg-warning fs-6 px-2 py-1';
            spanNotaTMDB.textContent = titulo.Vote_Average || 'N/A';

            const spanNotaUsuario = document.createElement('span');
            spanNotaUsuario.className = 'badge bg-info fs-6 px-2 py-1';
            spanNotaUsuario.textContent = titulo.Score || 'Sem nota';

            divBadges.appendChild(spanNotaTMDB);
            divBadges.appendChild(spanNotaUsuario);
            divContainer.appendChild(imgCapa);
            divContainer.appendChild(spanTipo);
            divContainer.appendChild(divBadges);
            card.appendChild(divContainer);

            const divCardBody = document.createElement('div');
            divCardBody.className = 'card-body d-flex flex-column justify-content-between';

            const divTitulo = document.createElement('div');
            const h5Titulo = document.createElement('h5');
            h5Titulo.className = 'card-title text-truncate';
            h5Titulo.textContent = titulo.Titulo;

            const pPlataforma = document.createElement('p');
            pPlataforma.className = 'card-text small text-muted mb-2 d-flex gap-1 align-items-center';
            pPlataforma.innerHTML = `<span class="badge bg-secondary">${titulo.Plataforma?.descricao || 'Não informado'}</span> <span class="badge bg-secondary">${titulo.Status?.descricao || 'Não informado'}</span>`;

            divTitulo.appendChild(h5Titulo);
            divCardBody.appendChild(divTitulo);
            divCardBody.appendChild(pPlataforma);

            const divProgresso = document.createElement('div');
            divProgresso.className = 'progress';
            divProgresso.setAttribute('role', 'progressbar');
            divProgresso.setAttribute('aria-label', 'Progresso');
            divProgresso.setAttribute('aria-valuenow', titulo.Progresso || 0);
            divProgresso.setAttribute('aria-valuemin', '0');
            divProgresso.setAttribute('aria-valuemax', '100');

            const divBarraProgresso = document.createElement('div');
            divBarraProgresso.className = 'progress-bar progress-bar-striped progress-bar-animated';
            divBarraProgresso.style.width = `${titulo.Progresso || 0}%`;
            divBarraProgresso.textContent = `${titulo.Progresso || 0}%`;

            divProgresso.appendChild(divBarraProgresso);
            divCardBody.appendChild(divProgresso);

            const divDataAdicao = document.createElement('div');
            divDataAdicao.className = 'border-top pt-2 mt-2 small text-muted';
            const dataUTC = new Date(titulo.Adicao);
            const dataLocal = new Date(dataUTC.getTime() + dataUTC.getTimezoneOffset() * 60000);
            divDataAdicao.textContent = `📅 ${dataLocal.toLocaleDateString("pt-BR")}`;

            divCardBody.appendChild(divDataAdicao);
            card.appendChild(divCardBody);
            elementoDestino.appendChild(card);

            const coluna = document.createElement('div');
            coluna.className = 'col-md-3 col-sm-6 mb-4';
            coluna.appendChild(card);
            elementoDestino.appendChild(coluna);
        });
    };

    // Renderiza os títulos recentes por status na página de catálogo
    renderCardStatus(status, elementoId) {
        const catalogoStatus = this.vm.recentesPorStatus(status, 4);
        const elementoDestino = document.getElementById(elementoId);

        if (elementoDestino) {
            elementoDestino.innerHTML = "";
            catalogoStatus.forEach(titulo => {
                const li = document.createElement('li');
                li.classList.add('list-group-item', 'd-flex', 'gap-2', 'p-0');

                const imgCapa = document.createElement('img');
                imgCapa.src = utils.renderMiniatura(titulo.Poster_Path);
                imgCapa.alt = titulo.Titulo;
                imgCapa.width = 60;
                imgCapa.height = 80;
                imgCapa.classList.add('flex-shrink-0');

                const divInfo = document.createElement('div');
                divInfo.classList.add('d-flex', 'gap-2', 'w-100', 'justify-content-between', 'align-items-center');

                const divTitulo = document.createElement('div');
                divTitulo.classList.add('d-flex', 'flex-column', 'gap-1');

                const h6Titulo = document.createElement('h6');
                h6Titulo.classList.add('mb-0');
                h6Titulo.textContent = titulo.Titulo;

                const divProgresso = document.createElement('div');
                divProgresso.classList.add('progress');
                divProgresso.setAttribute('role', 'progressbar');
                divProgresso.setAttribute('aria-label', 'Progresso');
                divProgresso.setAttribute('aria-valuenow', titulo.Status.descricao === 'Planejado' ? 0 : (titulo.Assistidos / titulo.Episodios).toFixed(1) * 100);
                divProgresso.setAttribute('aria-valuemin', '0');
                divProgresso.setAttribute('aria-valuemax', '100');

                const divBarraProgresso = document.createElement('div');
                divBarraProgresso.classList.add('progress-bar');
                divBarraProgresso.style.width = `${titulo.Status.descricao === 'Planejado' ? 0 : (titulo.Assistidos / titulo.Episodios).toFixed(1) * 100}%`;
                divBarraProgresso.textContent = `${titulo.Status.descricao === 'Planejado' ? 0 : (titulo.Assistidos / titulo.Episodios).toFixed(1) * 100}%`;

                const smallDataAdicao = document.createElement('small');
                smallDataAdicao.classList.add('opacity-50', 'text-nowrap');
                const dataUTC = new Date(titulo.Adicao);
                const dataLocal = new Date(dataUTC.getTime() + dataUTC.getTimezoneOffset() * 60000);
                smallDataAdicao.textContent = utils.calculaTempoData(dataLocal);

                divTitulo.appendChild(h6Titulo);
                divProgresso.appendChild(divBarraProgresso);
                divInfo.appendChild(divTitulo);
                divTitulo.appendChild(divProgresso);
                li.appendChild(imgCapa);
                li.appendChild(divInfo);
                li.appendChild(smallDataAdicao);
                elementoDestino.appendChild(li);

            });
        }
    };

    // Renderiza os títulos recentes por tipo na página de catálogo
    renderCardTipo(tipo, elementoId) {
        const catalogoTipo = this.vm.topPorScore(tipo, 4);
        const elementoDestino = document.getElementById(elementoId);


        if (elementoDestino) {
            elementoDestino.innerHTML = "";
            catalogoTipo.forEach(titulo => {
                const li = document.createElement('li');
                li.classList.add('list-group-item', 'd-flex', 'align-items-center', 'gap-2', 'p-0');

                const imgCapa = document.createElement('img');
                imgCapa.src = utils.renderMiniatura(titulo.Poster_Path);
                imgCapa.alt = titulo.Titulo;
                imgCapa.width = 60;
                imgCapa.height = 80;
                imgCapa.classList.add('flex-shrink-0');

                const divTituloContainer = document.createElement('div');
                divTituloContainer.classList.add('ms-2', 'me-auto');

                const divTitulo = document.createElement('div');
                divTitulo.classList.add('fw-bold');
                divTitulo.textContent = titulo.Titulo;

                const spanScore = document.createElement('span');
                spanScore.classList.add('badge', 'text-bg-primary', 'rounded-pill');
                spanScore.textContent = titulo.Score;

                divTituloContainer.appendChild(divTitulo);
                li.appendChild(imgCapa);
                li.appendChild(divTituloContainer);
                li.appendChild(spanScore);
                elementoDestino.appendChild(li);

            });
        }
    };

    // Renderiza os títulos recentes de forma geral na página de catálogo
    renderCardGeral(elementoId) {
        const catalogoTipo = this.vm.topGeral(4);
        const elementoDestino = document.getElementById(elementoId);

        if (elementoDestino) {
            elementoDestino.innerHTML = "";
            catalogoTipo.forEach(titulo => {
                const li = document.createElement('li');
                li.classList.add('list-group-item', 'd-flex', 'align-items-center', 'gap-2', 'p-0');

                const imgCapa = document.createElement('img');
                imgCapa.src = utils.renderMiniatura(titulo.Poster_Path);
                imgCapa.alt = titulo.Titulo;
                imgCapa.width = 60;
                imgCapa.height = 80;
                imgCapa.classList.add('flex-shrink-0');

                const divTituloContainer = document.createElement('div');
                divTituloContainer.classList.add('ms-2', 'me-auto');

                const divTitulo = document.createElement('div');
                divTitulo.classList.add('fw-bold');
                divTitulo.textContent = titulo.Titulo;

                const spanScore = document.createElement('span');
                spanScore.classList.add('badge', 'text-bg-primary', 'rounded-pill');
                spanScore.textContent = titulo.Score;

                divTituloContainer.appendChild(divTitulo);
                li.appendChild(imgCapa);
                li.appendChild(divTituloContainer);
                li.appendChild(spanScore);
                elementoDestino.appendChild(li);

            });
        }
    };

    // Renderiza a contagem geral de títulos, episódios, assistidos, dias, horas e pontuação média na página de catálogo
    renderContagemGeral(elementoId, tipoContagem, resumo) {
        const catalogo = resumo || this.vm.resumoGeral();
        const elementoDestino = document.getElementById(elementoId);
        const porcentagem = catalogo.totalAssistidos / catalogo.totalEpisodios * 100;

        let contagem = 0;

        if (tipoContagem === 'Progresso') {
            contagem = catalogo.totalAssistidos

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = `${contagem} de ${catalogo.totalEpisodios}`;
            elementoDestino.appendChild(h6Card);

            // Exibe a barra de progresso
            const divProgressoContainer = document.createElement('div');
            divProgressoContainer.classList.add('progress');
            divProgressoContainer.setAttribute('role', 'progressbar');
            divProgressoContainer.setAttribute('aria-label', 'Success example');
            divProgressoContainer.setAttribute('aria-valuenow', porcentagem.toFixed(1));
            divProgressoContainer.setAttribute('aria-valuemin', '0');
            divProgressoContainer.setAttribute('aria-valuemax', '100');

            const divProgressoBarra = document.createElement('div');
            divProgressoBarra.classList.add('progress-bar', 'text-bg-success');
            divProgressoBarra.style.width = `${porcentagem.toFixed(1)}%`;
            divProgressoBarra.textContent = `${porcentagem.toFixed(1)}%`;
            divProgressoContainer.appendChild(divProgressoBarra);
            elementoDestino.appendChild(divProgressoContainer);

        } else if (tipoContagem === 'Total') {
            contagem = catalogo.Total

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);

        } else if (tipoContagem === 'Pontuacao') {
            contagem = catalogo.mediaPontuacao

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);

        } else if (tipoContagem === 'Assistidos') {
            contagem = catalogo.totalAssistidos

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);

        } else if (tipoContagem === 'Episodios') {
            contagem = catalogo.totalEpisodios

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);

        } else if (tipoContagem === 'Dias') {
            contagem = catalogo.totalDias

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);

        } else if (tipoContagem === 'Horas') {
            contagem = catalogo.totalHoras

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);

        } else if (tipoContagem === 'Completado') {
            contagem = catalogo.completado

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Em Espera') {
            contagem = catalogo.emEspera

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Dropped') {
            contagem = catalogo.dropped

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Planejado') {
            contagem = catalogo.planejado

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Assistindo') {
            contagem = catalogo.assistindo

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Desenho') {
            contagem = catalogo.desenho

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Filme') {
            contagem = catalogo.filme

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Serie') {
            contagem = catalogo.serie

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Show') {
            contagem = catalogo.show

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Reality') {
            contagem = catalogo.reality

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        } else if (tipoContagem === 'Documentário') {
            contagem = catalogo.documentario

            const h6Card = document.createElement('h6');
            h6Card.classList.add('card-subtitle', 'mb-2', 'text-body-secondary');
            h6Card.textContent = contagem;
            elementoDestino.appendChild(h6Card);
        }
    };
    async renderAssistindo(statusFiltro, elementoDestinoId) {
        const catalogoStatus = this.vm.assistindo(statusFiltro, 4);
        const elementoDestino = document.getElementById(elementoDestinoId);

        if (elementoDestino) {
            elementoDestino.innerHTML = "";
            if (!catalogoStatus.length == 0) {

                catalogoStatus.forEach(titulo => {
                    const li = document.createElement('li');
                    li.classList.add('list-group-item', 'd-flex', 'gap-2', 'p-0');

                    const imgCapa = document.createElement('img');
                    imgCapa.src = utils.renderMiniatura(titulo.Poster_Path);
                    imgCapa.alt = titulo.Titulo;
                    imgCapa.width = 80;
                    imgCapa.height = 120;
                    imgCapa.classList.add('flex-shrink-0');

                    const divInfo = document.createElement('div');
                    divInfo.classList.add('d-flex', 'gap-2', 'w-100', 'justify-content-between', 'align-items-center');

                    const divTitulo = document.createElement('div');
                    divTitulo.classList.add('d-flex', 'flex-column', 'gap-1');

                    const h6Titulo = document.createElement('h6');
                    h6Titulo.classList.add('mb-0');
                    h6Titulo.textContent = titulo.Titulo;

                    const divProgresso = document.createElement('div');
                    divProgresso.classList.add('progress');
                    divProgresso.setAttribute('role', 'progressbar');
                    divProgresso.setAttribute('aria-label', 'Progresso');
                    divProgresso.setAttribute('aria-valuenow', titulo.Status.descricao === 'Planejado' ? 0 : (titulo.Assistidos / titulo.Episodios).toFixed(1) * 100);
                    divProgresso.setAttribute('aria-valuemin', '0');
                    divProgresso.setAttribute('aria-valuemax', '100');

                    const divBarraProgresso = document.createElement('div');
                    divBarraProgresso.classList.add('progress-bar');
                    divBarraProgresso.style.width = `${titulo.Status.descricao === 'Planejado' ? 0 : (titulo.Assistidos / titulo.Episodios).toFixed(1) * 100}%`;
                    divBarraProgresso.textContent = `${titulo.Status.descricao === 'Planejado' ? 0 : (titulo.Assistidos / titulo.Episodios).toFixed(1) * 100}%`;

                    const smallDataAdicao = document.createElement('small');
                    smallDataAdicao.classList.add('opacity-50', 'text-nowrap');
                    const dataUTC = new Date(titulo.Adicao);
                    const dataLocal = new Date(dataUTC.getTime() + dataUTC.getTimezoneOffset() * 60000);
                    smallDataAdicao.textContent = utils.calculaTempoData(dataLocal);

                    divProgresso.appendChild(divBarraProgresso);
                    divInfo.appendChild(divTitulo);
                    divTitulo.appendChild(h6Titulo);
                    divTitulo.appendChild(divProgresso);
                    divTitulo.appendChild(smallDataAdicao);
                    li.appendChild(imgCapa);
                    li.appendChild(divInfo);
                    elementoDestino.appendChild(li);

                });
            } else {
                const liMensagem = document.createElement('li');
                liMensagem.classList.add('list-group-item', 'd-flex', 'gap-2', 'p-0');
                liMensagem.textContent = 'Não há títulos em andamento no momento.';
                elementoDestino.appendChild(liMensagem);
            }
        }
    };

    // Renderiza os títulos mais frequentes na página do catalogo
    renderCardFrequentes(tipo, elementoId) {
        const catalogoTipo = this.vm.fequentes(tipo, 4);
        const elementoDestino = document.getElementById(elementoId);

        if (elementoDestino) {
            elementoDestino.innerHTML = "";
            catalogoTipo.forEach(titulo => {
                const li = document.createElement('li');
                li.classList.add('list-group-item', 'd-flex', 'align-items-center', 'gap-2', 'p-0');

                const imgCapa = document.createElement('img');
                imgCapa.src = utils.renderMiniatura(titulo.Poster_Path);
                imgCapa.alt = titulo.Titulo;
                imgCapa.width = 60;
                imgCapa.height = 80;
                imgCapa.classList.add('flex-shrink-0');

                const divTituloContainer = document.createElement('div');
                divTituloContainer.classList.add('ms-2', 'me-auto');

                const divTitulo = document.createElement('div');
                divTitulo.classList.add('fw-bold');
                divTitulo.textContent = titulo.Titulo;

                const spanScore = document.createElement('span');
                spanScore.classList.add('badge', 'text-bg-primary', 'rounded-pill');
                spanScore.textContent = titulo.Vezes;

                divTituloContainer.appendChild(divTitulo);
                li.appendChild(imgCapa);
                li.appendChild(divTituloContainer);
                li.appendChild(spanScore);
                elementoDestino.appendChild(li);

            });
        }
    };

    //Lista os status disponíveis no select da página de catálogo
    async listarStatus(elementoId) {
        const statusVM = new StatusViewModel();
        const status = await statusVM.obterStatus('Catalogo')
        if (!document.getElementById(elementoId)) return;

        utils.popularSelect(status, elementoId)
    };

    //Lista os tipos disponíveis no select da página de catálogo
    // async listarTipos(elementoId) {
    //     const tiposVM = new TipoViewModel();
    //     const tipos = await tiposVM.obterTipos('Catalogo')

    //     utils.popularSelect(tipos, elementoId)
    // };
    async listarTipos(elementoAlvo) {
        const tiposVM = new TipoViewModel();
        const tipos = await tiposVM.obterTipos('Catalogo');

        const idOuElemento = typeof elementoAlvo === 'string' ? elementoAlvo : elementoAlvo.id;
        if (!document.getElementById(idOuElemento)) return;
        utils.popularSelect(tipos, idOuElemento);
    };

    //Lista as plataformas disponíveis no select da página de catálogo
    // async listarPlataforma(elementoId) {
    //     const plataformaVM = new PlataformaViewModel();
    //     const plataforma = await plataformaVM.obterPlataforma('Catalogo');

    //     utils.popularSelect(plataforma, elementoId);
    // };
    async listarPlataforma(elementoAlvo) {
        const plataformaVM = new PlataformaViewModel();
        const plataforma = await plataformaVM.obterPlataforma('Catalogo');

        const idOuElemento = typeof elementoAlvo === 'string' ? elementoAlvo : elementoAlvo.id;
        if (!document.getElementById(idOuElemento)) return;
        utils.popularSelect(plataforma, idOuElemento);
    };

    async renderizarCardsBusca(termobusca, elementoId) {
        const elementoDestino = document.getElementById(elementoId);

        if (!elementoDestino) {
            console.warn(`Aviso: O elemento "${elementoId}" ainda não está pronto no DOM.`);
            return;
        }

        elementoDestino.innerHTML = '<p class="text-center text-body-secondary my-3"><span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Buscando no catálogo do TMDB...</p>';

        try {
            const items = await this.vm.obterDadosTMDB(termobusca, elementoId);

            if (!items || items.length === 0) {
                this.resultadosBuscaTMDB = [];
                this.termoBuscaTMDB = termobusca;
                this.paginaAtualBusca = 1;
                elementoDestino.innerHTML = '<p class="text-center text-body-secondary my-3">Nenhuma mídia encontrada no TMDB.</p>';
                return;
            }

            this.resultadosBuscaTMDB = items;
            this.termoBuscaTMDB = termobusca;
            this.paginaAtualBusca = 1;
            this.renderizarPaginaBusca(elementoId);
        } catch (error) {
            elementoDestino.innerHTML = '<p class="text-center text-danger my-3">Erro na conexão com o servidor.</p>';
            console.error(error);
        }
    }

    renderizarPaginaBusca(elementoId) {
        const elementoDestino = document.getElementById(elementoId);
        if (!elementoDestino) return;

        const items = this.resultadosBuscaTMDB || [];
        elementoDestino.innerHTML = '';

        if (items.length === 0) return;

        const totalPaginas = Math.max(1, Math.ceil(items.length / this.itensPorPaginaBusca));
        this.paginaAtualBusca = Math.min(Math.max(1, this.paginaAtualBusca), totalPaginas);

        const inicio = (this.paginaAtualBusca - 1) * this.itensPorPaginaBusca;
        const paginaItems = items.slice(inicio, inicio + this.itensPorPaginaBusca);

        const wrapper = document.createElement('div');
        wrapper.className = 'catalogo-busca-wrapper';

        // Cabeçalho compacto com contagem, setas do carrossel e botão fechar
        const header = document.createElement('div');
        header.className = 'catalogo-busca-header';

        const infoResultados = document.createElement('div');
        infoResultados.className = 'small text-body-secondary';
        infoResultados.textContent = `${items.length} resultado${items.length === 1 ? '' : 's'} para "${this.termoBuscaTMDB}"`;

        const controles = document.createElement('div');
        controles.className = 'd-flex align-items-center gap-2';

        if (totalPaginas > 1) {
            const btnAnterior = document.createElement('button');
            btnAnterior.type = 'button';
            btnAnterior.className = 'btn btn-sm btn-outline-secondary px-2 py-1';
            btnAnterior.disabled = this.paginaAtualBusca === 1;
            btnAnterior.setAttribute('aria-label', 'Resultados anteriores');
            btnAnterior.innerHTML = '<i class="bi bi-chevron-left"></i>';
            btnAnterior.addEventListener('click', () => {
                if (this.paginaAtualBusca > 1) {
                    this.paginaAtualBusca--;
                    this.renderizarPaginaBusca(elementoId);
                }
            });

            const indicadorPagina = document.createElement('span');
            indicadorPagina.className = 'small text-body-secondary tabular-nums px-1';
            indicadorPagina.textContent = `${this.paginaAtualBusca} / ${totalPaginas}`;

            const btnProximo = document.createElement('button');
            btnProximo.type = 'button';
            btnProximo.className = 'btn btn-sm btn-outline-secondary px-2 py-1';
            btnProximo.disabled = this.paginaAtualBusca === totalPaginas;
            btnProximo.setAttribute('aria-label', 'Próximos resultados');
            btnProximo.innerHTML = '<i class="bi bi-chevron-right"></i>';
            btnProximo.addEventListener('click', () => {
                if (this.paginaAtualBusca < totalPaginas) {
                    this.paginaAtualBusca++;
                    this.renderizarPaginaBusca(elementoId);
                }
            });

            controles.appendChild(btnAnterior);
            controles.appendChild(indicadorPagina);
            controles.appendChild(btnProximo);
        }

        const btnFechar = document.createElement('button');
        btnFechar.type = 'button';
        btnFechar.className = 'btn btn-sm btn-outline-secondary px-2 py-1';
        btnFechar.title = 'Fechar resultados da busca';
        btnFechar.setAttribute('aria-label', 'Fechar resultados da busca');
        btnFechar.innerHTML = '<i class="bi bi-x-lg"></i>';
        btnFechar.addEventListener('click', () => {
            this.resultadosBuscaTMDB = [];
            this.termoBuscaTMDB = '';
            this.paginaAtualBusca = 1;
            elementoDestino.innerHTML = '';
        });
        controles.appendChild(btnFechar);

        header.appendChild(infoResultados);
        header.appendChild(controles);
        wrapper.appendChild(header);

        // Grade compacta de 4 cards (carrossel)
        const grid = document.createElement('div');
        grid.className = 'catalogo-busca-grid';

        paginaItems.forEach(item => {
            const mediaType = item.media_type === 'movie' ? 'movie' : 'tv';
            const tipoLabel = item.type || (mediaType === 'movie' ? 'Filme' : 'Série');

            const card = document.createElement('div');
            card.className = 'catalogo-busca-card';

            const posterWrap = document.createElement('div');
            posterWrap.className = 'catalogo-busca-poster-wrap';

            if (item.image) {
                const img = document.createElement('img');
                img.className = 'catalogo-busca-poster';
                img.src = item.image;
                img.alt = item.title || 'Capa';
                img.loading = 'lazy';
                posterWrap.appendChild(img);
            } else {
                const placeholder = document.createElement('div');
                placeholder.className = 'd-flex flex-column align-items-center justify-content-center h-100 text-body-secondary small gap-1';
                placeholder.innerHTML = '<i class="bi bi-film fs-2"></i><span>Sem capa</span>';
                posterWrap.appendChild(placeholder);
            }

            const badgeTipo = document.createElement('span');
            badgeTipo.className = 'position-absolute top-0 start-0 badge bg-dark m-2';
            badgeTipo.textContent = tipoLabel;

            const badgeNota = document.createElement('span');
            badgeNota.className = 'position-absolute bottom-0 end-0 badge bg-warning text-dark m-2 tabular-nums';
            badgeNota.textContent = item.score && item.score !== 'N/A' ? `★ ${item.score}` : '★ N/A';

            posterWrap.appendChild(badgeTipo);
            posterWrap.appendChild(badgeNota);

            const body = document.createElement('div');
            body.className = 'p-2 d-flex flex-column gap-2';

            const topoTexto = document.createElement('div');
            const tituloEl = document.createElement('h6');
            tituloEl.className = 'mb-0 text-truncate';
            tituloEl.id = `titulo-buscar-${item.id_tmdb}`;
            tituloEl.title = item.title || '';
            tituloEl.textContent = item.title || 'Sem título';

            const anoEl = document.createElement('div');
            anoEl.className = 'small text-body-secondary tabular-nums';
            anoEl.textContent = item.year && item.year !== 'N/A' ? `${item.year}` : 'Ano N/A';

            const sinopseEl = document.createElement('p');
            sinopseEl.className = 'small text-body-secondary mb-0 mt-1 catalogo-busca-sinopse';
            sinopseEl.textContent = item.synopsis || 'Sem sinopse disponível.';

            topoTexto.appendChild(tituloEl);
            topoTexto.appendChild(anoEl);
            topoTexto.appendChild(sinopseEl);

            const containerAcao = document.createElement('div');
            containerAcao.className = 'action-container';

            const selectStatus = document.createElement('select');
            selectStatus.id = `status-buscar-${item.id_tmdb}`;
            selectStatus.className = 'form-select form-select-sm';
            selectStatus.required = true;
            containerAcao.appendChild(selectStatus);

            body.appendChild(topoTexto);
            body.appendChild(containerAcao);
            card.appendChild(posterWrap);
            card.appendChild(body);
            grid.appendChild(card);

            // Popular select de status com opção vazia inicial para permitir escolher qualquer status
            this.listarStatus(selectStatus.id).then(() => {
                if (!selectStatus.isConnected) return;
                const optPlaceholder = new Option('Adicionar como...', '');
                optPlaceholder.selected = true;
                selectStatus.add(optPlaceholder, 0);
            });

            selectStatus.addEventListener('change', (e) => {
                const statusSelecionado = e.target.value;

                const payload = {
                    item,
                    mediaType,
                    statusId: statusSelecionado,
                    idtmdb: item.id_tmdb,
                    titulo: item.title,
                    originalName: item.originalTitle || item.title,
                    overview: item.synopsis || '',
                    posterPath: item.image || '',
                    popularity: item.popularity,
                    firstAirDate: item.releaseDate || '',
                    year: item.year,
                    scoreTMDB: item.score || 'N/A',
                    episodios: mediaType === 'movie' ? 1 : 0,
                    temporada: 0
                };

                this.alternarFormulario(statusSelecionado, containerAcao, payload, item.id_tmdb);
            });
        });

        wrapper.appendChild(grid);

        // Indicadores de página (bolinhas) na base do carrossel
        if (totalPaginas > 1) {
            const rodape = document.createElement('div');
            rodape.className = 'd-flex justify-content-center mt-3';

            const dots = document.createElement('div');
            dots.className = 'catalogo-busca-dots';

            for (let i = 1; i <= totalPaginas; i++) {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = i === this.paginaAtualBusca ? 'catalogo-busca-dot ativo' : 'catalogo-busca-dot';
                dot.setAttribute('aria-label', `Ir para página ${i}`);
                dot.addEventListener('click', () => {
                    this.paginaAtualBusca = i;
                    this.renderizarPaginaBusca(elementoId);
                });
                dots.appendChild(dot);
            }

            rodape.appendChild(dots);
            wrapper.appendChild(rodape);
        }

        elementoDestino.appendChild(wrapper);
    }

    // Formulário rápido de adição com busca automática de temporadas/episódios e redirecionamento para edição
    alternarFormulario(val, containerAlvo, payload, mediaId) {
        const formAntigo = containerAlvo.querySelector('.form-tracker-dinamico');
        if (formAntigo) formAntigo.remove();
        if (!val) return;

        const formDinamico = document.createElement('form');
        formDinamico.className = 'form-tracker-dinamico mt-2 border-top pt-2';
        formDinamico.dataset.payload = JSON.stringify(payload);

        formDinamico.innerHTML = `
            <div class="mb-2">
                <label for="plataforma-buscar-${mediaId}" class="form-label small mb-1 fw-bold">Plataforma</label>
                <select class="form-select form-select-sm" id="plataforma-buscar-${mediaId}" required></select>
            </div>

            <div class="row g-2 mb-2">
                <div class="col-6">
                    <label for="tipo-buscar-${mediaId}" class="form-label small fw-bold mb-1">Tipo</label>
                    <select class="form-select form-select-sm" id="tipo-buscar-${mediaId}" required></select>
                </div>
                <div class="col-6">
                    <label for="pontuacao-buscar-${mediaId}" class="form-label small fw-bold mb-1">Minha Nota</label>
                    <select id="pontuacao-buscar-${mediaId}" class="form-select form-select-sm">
                        <option value="0">Sem nota</option>
                        <option value="10">★ (10) Obra-Prima</option>
                        <option value="9">★ (9) Excelente</option>
                        <option value="8">★ (8) Muito Bom</option>
                        <option value="7">★ (7) Bom</option>
                        <option value="6">★ (6) OK</option>
                        <option value="5">★ (5) Mediano</option>
                        <option value="4">★ (4) Ruim</option>
                        <option value="3">★ (3) Muito Ruim</option>
                        <option value="2">★ (2) Horrível</option>
                        <option value="1">★ (1) Tragédia</option>
                    </select>
                </div>
            </div>

            <div class="mb-2">
                <label for="assistidos-buscar-${mediaId}" class="form-label small mb-1 fw-bold">Episódios Assistidos</label>
                <input type="number" id="assistidos-buscar-${mediaId}" class="form-control form-control-sm" value="0" min="0" required>
            </div>

            <div class="row g-2 mb-2">
                <div class="col-6">
                    <label for="data-inicio-buscar-${mediaId}" class="form-label small mb-1 fw-bold">Início</label>
                    <input type="date" id="data-inicio-buscar-${mediaId}" class="form-control form-control-sm">
                </div>
                <div class="col-6">
                    <label for="data-fim-buscar-${mediaId}" class="form-label small mb-1 fw-bold">Fim</label>
                    <input type="date" id="data-fim-buscar-${mediaId}" class="form-control form-control-sm">
                </div>
            </div>

            <div class="erro-salvar-dinamico text-danger small mb-2 d-none"></div>
            <button type="submit" class="btn btn-success btn-sm w-100 btn-salvar-dinamico">Salvar</button>
        `;

        containerAlvo.appendChild(formDinamico);

        const selectTipo = formDinamico.querySelector(`#tipo-buscar-${mediaId}`);
        const selectPlataforma = formDinamico.querySelector(`#plataforma-buscar-${mediaId}`);

        if (selectTipo) {
            this.listarTipos(selectTipo).then(() => {
                if (!selectTipo.isConnected) return;
                const opcaoAlvo = Array.from(selectTipo.options).find((opt) => {
                    const txt = opt.textContent.trim().toLowerCase();
                    if (payload.mediaType === 'movie') return txt === 'filme';
                    return txt === 'série' || txt === 'serie';
                });
                if (opcaoAlvo) selectTipo.value = opcaoAlvo.value;
            });
        }
        if (selectPlataforma) this.listarPlataforma(selectPlataforma);

        formDinamico.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSalvar = formDinamico.querySelector('.btn-salvar-dinamico');
            const erroEl = formDinamico.querySelector('.erro-salvar-dinamico');
            const mediaTypeAlvo = payload.mediaType === 'movie' ? 'movie' : 'tv';
            const isSerie = mediaTypeAlvo === 'tv';

            if (erroEl) {
                erroEl.classList.add('d-none');
                erroEl.textContent = '';
            }
            if (btnSalvar) {
                btnSalvar.disabled = true;
                btnSalvar.innerHTML = isSerie
                    ? '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>Buscando temporadas...'
                    : '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>Salvando...';
            }

            try {
                // Busca detalhes completos no TMDB; para séries já traz temporadas e episódios
                const detalhes = await this.vm.obterDadosTMDBPorId(
                    payload.idtmdb,
                    mediaTypeAlvo,
                    isSerie
                );

                let listaTemporadas = [];
                if (isSerie && Array.isArray(detalhes?.temporadas) && detalhes.temporadas.length > 0) {
                    listaTemporadas = await this.vm.normalizarTemporadasTMDB(detalhes.temporadas);
                }

                const totalEpisodiosTemporadas = listaTemporadas.reduce(
                    (acc, temp) => acc + (temp.listaEpisodios?.length || 0),
                    0
                );

                const dadosCompletos = {
                    ...payload,
                    titulo: detalhes?.titulo || payload.titulo,
                    originalName: detalhes?.nome_original || payload.originalName,
                    overview: detalhes?.sinopse || payload.overview,
                    posterPath: detalhes?.poster || payload.posterPath,
                    popularity: detalhes?.popularidade ?? payload.popularity,
                    firstAirDate: (detalhes?.exibicao && detalhes.exibicao !== 'N/A')
                        ? detalhes.exibicao
                        : payload.firstAirDate,
                    year: (detalhes?.ano && detalhes.ano !== 'N/A') ? detalhes.ano : payload.year,
                    scoreTMDB: detalhes?.media_votos ?? payload.scoreTMDB,
                    temporada: isSerie
                        ? (detalhes?.total_temporadas || listaTemporadas.length || 0)
                        : 0,
                    episodios: isSerie
                        ? (detalhes?.total_episodios || totalEpisodiosTemporadas || 0)
                        : (detalhes?.total_episodios || 1)
                };

                const registroSalvo = await this.salvarFormularioCatalogo(formDinamico, {
                    listaTemporadasOverride: listaTemporadas,
                    dadosTMDBOverride: dadosCompletos
                });

                const selectStatus = containerAlvo.querySelector(`#status-buscar-${mediaId}`);
                if (selectStatus) selectStatus.value = '';
                formDinamico.remove();

                const possuiGridCards = document.getElementById("saved-grid");
                if (possuiGridCards) await this.listarColecao();

                // Redireciona para o modal de edição (direto na aba Episódios para séries)
                const novoId = registroSalvo?.id ?? registroSalvo?.registro?.id ?? registroSalvo?.dados?.id;
                if (novoId !== null && novoId !== undefined && novoId !== '') {
                    await this.abrirModalEditarCatalogo(novoId, {
                        abaInicial: isSerie ? 'tmdb-tab' : 'dados-tab'
                    });
                }
            } catch (error) {
                console.error('Erro ao adicionar título do TMDB:', error);
                if (erroEl) {
                    erroEl.textContent = `Não foi possível salvar: ${error?.message || 'erro inesperado'}`;
                    erroEl.classList.remove('d-none');
                }
                if (btnSalvar) {
                    btnSalvar.disabled = false;
                    btnSalvar.textContent = 'Salvar';
                }
            }
        });
    };

    //Captura o clique em qualquer lugar do card e abre a modal de edição
    editarColecao() {
        const gridSalvo = document.getElementById("saved-grid");
        if (!gridSalvo) return;

        gridSalvo.addEventListener("click", async (e) => {
            // Procura se o clique aconteceu dentro de um elemento que possui o atributo 'data-id'
            const cardAlvo = e.target.closest("[data-id]");
            if (!cardAlvo) return;

            const idTitulo = cardAlvo.dataset.id;
            // Dispara o mesmo método de edição que a tabela usa
            await this.abrirModalEditarCatalogo(idTitulo);
        });
    }
}
