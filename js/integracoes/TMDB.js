import { ConfiguracaoViewModel } from '../modulos/configuracoes/ConfiguracaoViewModel.js';

const urlBase = 'https://api.themoviedb.org/3';
const cfvm = new ConfiguracaoViewModel();

function normalizarMediaType(tipo) {
    const valor = String(tipo || '').trim().toLowerCase();
    return (valor === 'movie' || valor === 'filme' || valor === '6') ? 'movie' : 'tv';
}

async function obterChaveTMDB() {
    const lista = await cfvm.obterConfiguracoes();
    const dadosConfig = Array.isArray(lista) ? lista[0] : lista;
    const apiKey = String(dadosConfig?.chaveTMDB || '').trim();

    if (!apiKey) {
        throw new Error('Chave da API do TMDB não configurada. Informe e salve sua chave em Configurações.');
    }

    return apiKey;
}

const apiTMDB = { 

    async obterPrograma(termoBusca) {
        const apiKey = await obterChaveTMDB();
        const urlProgramas = `${urlBase}/search/multi?api_key=${apiKey}&query=${encodeURIComponent(termoBusca)}&language=pt-BR`;   

        try {
            const response = await fetch(urlProgramas);
            if (!response.ok) {
                throw new Error(`Falha na resposta da API do TMDB (HTTP ${response.status})`);
            }
            const data = await response.json();
            return (data.results || [])
                .filter(item => item.media_type === 'movie' || item.media_type === 'tv') 
                .map(item => {
                    return {
                        id_tmdb: item.id,
                        media_type: item.media_type,
                        type: item.media_type === 'movie' ? 'Filme' : 'Série',
                        title: item.title || item.name,
                        originalTitle: item.original_title || item.original_name,
                        synopsis: item.overview,
                        image: item.poster_path ? "https://image.tmdb.org/t/p/w500" + item.poster_path : null,
                        year: (item.release_date || item.first_air_date) ? 
                            new Date(item.release_date || item.first_air_date).getFullYear() : 'N/A',
                        releaseDate: item.release_date || item.first_air_date,
                        score: item.vote_average ? item.vote_average.toFixed(1) : 'N/A',
                        popularity: item.popularity || 'N/A'
                    };
                });
        } catch (error) {
            console.error('Erro ao buscar programas na API do TMDB:', error);
            throw error;
        }
    },

    async obterProgramaPorID(id, tipo, incluirTemporadas = true) {
        const apiKey = await obterChaveTMDB();
        const mediaId = id;
        const mediaType = normalizarMediaType(tipo);
        const url = `${urlBase}/${mediaType}/${mediaId}?api_key=${apiKey}&language=pt-BR`;     

        const respostaBusca = await fetch(url);
        if (!respostaBusca.ok) {
            throw new Error(`Erro ao buscar detalhes no TMDB (HTTP ${respostaBusca.status})`);
        }

        const dadosTMDB = await respostaBusca.json();
        const dataLancamento = dadosTMDB.first_air_date || dadosTMDB.release_date || null;
        const temporadasRaw = (incluirTemporadas && mediaType === 'tv' && Array.isArray(dadosTMDB.seasons))
            ? dadosTMDB.seasons
            : [];

        const temporadas = await Promise.all(
            temporadasRaw.map(async (temporada) => {
                let dadosEpisodios = {
                    id_tmdb_temporada: temporada.id,
                    numero_temporada: temporada.season_number || 0,
                    episodios: []
                };

                try {
                    dadosEpisodios = await apiTMDB.obterEpisodios(
                        dadosTMDB.id,
                        temporada.season_number
                    );
                } catch (erroTemp) {
                    console.warn(
                        `Não foi possível carregar episódios da temporada ${temporada.season_number} (TMDB ${dadosTMDB.id}):`,
                        erroTemp?.message || erroTemp
                    );
                }

                return {
                    exibicao_temporada: temporada.air_date || 'N/A',
                    total_episodios_temporada: temporada.episode_count || 0,
                    id_tmdb_temporada: temporada.id,
                    titulo_temporada: temporada.name,
                    sinopse_temporada: temporada.overview,
                    poster_temporada: temporada.poster_path
                        ? "https://image.tmdb.org/t/p/w500" + temporada.poster_path
                        : null,
                    numero_temporada: temporada.season_number || 0,
                    media_votos_temporada: temporada.vote_average,
                    episodios: dadosEpisodios
                };
            })
        );
        
        return {
            id_tmdb: dadosTMDB.id,
            media_type: mediaType,
            titulo: dadosTMDB.title || dadosTMDB.name,
            nome_original: dadosTMDB.original_title || dadosTMDB.original_name,
            tempo_episodio: dadosTMDB.episode_run_time,
            exibicao: dataLancamento || 'N/A',
            ultima_exibicao: dadosTMDB.last_air_date || 'N/A',
            total_episodios: dadosTMDB.number_of_episodes ?? (mediaType === 'movie' ? 1 : 0),
            total_temporadas: dadosTMDB.number_of_seasons ?? (mediaType === 'movie' ? 0 : temporadas.length),
            sinopse: dadosTMDB.overview,
            poster: dadosTMDB.poster_path
                ? "https://image.tmdb.org/t/p/w500" + dadosTMDB.poster_path
                : null,
            ano: dataLancamento
                ? new Date(dataLancamento).getFullYear()
                : 'N/A',
            media_votos: dadosTMDB.vote_average || 0,
            popularidade: dadosTMDB.popularity || 0,
            status: dadosTMDB.status,
            temporadas
        };                            
    },
   
    async obterProgramaPorDescricao(descricao, tipo) {
        try {
            const apiKey = await obterChaveTMDB();
            const mediaType = normalizarMediaType(tipo);

            const url = `${urlBase}/search/${mediaType}?api_key=${apiKey}&language=pt-BR&query=${encodeURIComponent(descricao)}`;
            const respostaBusca = await fetch(url);

            if (!respostaBusca.ok) {
                throw new Error(`HTTP ${respostaBusca.status}`);
            }

            const resultado = await respostaBusca.json();

            if (!resultado.results || resultado.results.length === 0) {
                return null;
            }
            const dadosTMDB = resultado.results[0];

            return {
                id_tmdb: dadosTMDB.id
            };

        } catch (error) {
            console.error(
                'Erro ao buscar programa por descrição na API:',
                error
            );

            throw error;
        }
    },

    // Busca os episódios de uma temporada específica via TMDB
    async obterEpisodios(idTMDBSerie, numeroTemporada) {
        const apiKey = await obterChaveTMDB();
        const url = `${urlBase}/tv/${idTMDBSerie}/season/${numeroTemporada}?api_key=${apiKey}&language=pt-BR`;

        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error("Erro ao buscar episódios no TMDB");
            
            const data = await response.json();
            
            // data.episodes contém a lista completa de episódios daquela temporada
            return {
                id_tmdb_temporada: data.id,
                numero_temporada: data.season_number,
                episodios: data.episodes.map(ep => ({
                    id_tmdb_episodio: ep.id,
                    numero_episodio: ep.episode_number,
                    titulo_episodio: ep.name,
                    sinopse_episodio: ep.overview,
                    media_votos_episodio: ep.vote_average,
                    exibicao_episodios: ep.air_date,
                    duracao_episodio: ep.runtime || null
                }))
            };
        } catch (error) {
            console.error("Erro ao obter episódios do TMDB:", error);
            throw error;
        }
    }

};

export default apiTMDB;