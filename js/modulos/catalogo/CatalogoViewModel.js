import api from "../../servicos/metodoApi.js";
import apiTMDB from "../../integracoes/TMDB.js";
import utils from "../../Utils/utils.js"
import Catalogo from "./catalogoModel.js";
import { TemporadaViewModel } from './TemporadasViewModel.js';

export class CatalogoViewModel {
  constructor(endpoint = "catalogo") {
    this.temporadaVM = new TemporadaViewModel();
    this.endpoint = endpoint;
    this.catalogo = [];
  }

  async obterCatalogo() {
    const catalogoData = await api.buscarDados(this.endpoint);

    this.catalogo = catalogoData.map((titulo) => {
      const titulos = new Catalogo(
        titulo.id,
        titulo.titulo,
        titulo.capa,
        {
          id: titulo.tipoId,
          descricao: titulo.Tipo.descricao
        },
        {
          id: titulo.statusId,
          descricao: titulo.Status.descricao
        },
        {
          id: titulo.plataformaId,
          descricao: titulo.Plataforma.descricao
        },
        titulo.inicio,
        titulo.fim,
        titulo.episodios,
        titulo.assistidos,
        titulo.temporadas,
        titulo.score,
        titulo.vezes,
        titulo.adicao,
        titulo.id_tmdb,
        titulo.original_name,
        titulo.overview,
        titulo.poster_path,
        titulo.popularity,
        titulo.first_air_date,
        titulo.year,
        titulo.vote_average
      );
      return titulos;
    });
    return this.catalogo;
  };

  async obterTituloPorID(idTitulo) {
    const titulo = await api.buscarDadosPorId(idTitulo, this.endpoint);
    if (!titulo) return null;

    const catalogo = new Catalogo(
      titulo.id,
      titulo.titulo,
      titulo.capa,
      {
        id: titulo.tipoId,
        descricao: titulo.Tipo.descricao
      },
      {
        id: titulo.statusId,
        descricao: titulo.Status.descricao
      },
      {
        id: titulo.plataformaId,
        descricao: titulo.Plataforma.descricao
      },
      titulo.inicio,
      titulo.fim,
      titulo.episodios,
      titulo.assistidos,
      titulo.temporadas,
      titulo.score,
      titulo.vezes,
      titulo.adicao,
      titulo.id_tmdb,
      titulo.original_name,
      titulo.overview,
      titulo.poster_path,
      titulo.popularity,
      titulo.first_air_date,
      titulo.year,
      titulo.vote_average,
      titulo.listaTemporadas || []
    );

    return catalogo;
  };

  async obterCatalogoPorDescricao(descricao, limite = 4, pagina = 1) {
    const resposta = await api.buscarDadosPorDescricao(descricao, this.endpoint, limite, pagina);
    
    // Extrai os registros envelopados ou assume um array vazio
    const listaDados = resposta?.dados || [];

    const titulosMapeados = listaDados.map((titulo) => {
      return new Catalogo(
        titulo.id,
        titulo.titulo,
        titulo.capa,      
        { id: titulo.tipoId, descricao: titulo.Tipo?.descricao || '' },
        { id: titulo.statusId, descricao: titulo.Status?.descricao || '' },
        { id: titulo.plataformaId, descricao: titulo.Plataforma?.descricao || '' },
        titulo.inicio,
        titulo.fim,
        titulo.episodios,
        titulo.assistidos,
        titulo.temporadas,
        titulo.score,
        titulo.vezes,
        titulo.adicao,
        titulo.id_tmdb,
        titulo.original_name,
        titulo.overview,
        titulo.poster_path,
        titulo.popularity,
        titulo.first_air_date,
        titulo.year,
        titulo.vote_average
      );
    });

    // Retorna os dados envelopados junto com as informações de paginação vindas do Back
    return {
      dados: titulosMapeados,
      totalPaginas: resposta?.totalPaginas || 1,
      paginaAtual: resposta?.paginaAtual || 1
    };
  };

  async salvarTitulo(titulo) {
     const payload = {
      id: titulo.id,
      titulo: titulo.Titulo,
      capa: titulo.Capa,
      tipoId: titulo.Tipo,
      statusId: titulo.Status,
      plataformaId: titulo.Plataforma,
      inicio: titulo.Inicio,
      fim: titulo.Fim,
      episodios: titulo.Episodios,
      assistidos: titulo.Assistidos,
      temporadas: titulo.Temporadas,
      score: titulo.Score,
      vezes: titulo.Vezes,
      adicao: titulo.Adicao,
      dias: titulo.Dias,
      progresso: titulo.Progresso,
      id_tmdb: titulo.IdTMDB,
      original_name: titulo.Original_Name,
      overview: titulo.Overview,
      poster_path: titulo.Poster_Path,
      popularity: titulo.Popularity,
      first_air_date: titulo.First_Air_Date,
      year: titulo.Year,
      vote_average: titulo.Vote_Average,
      listaTemporadas: titulo.listaTemporadas || []
    };

    let tituloSalvo;
    if (titulo.id) {
      tituloSalvo = await api.atualizarDados(payload, this.endpoint);
    } else {
      tituloSalvo = await api.salvarDados(payload, this.endpoint);
    }

    return tituloSalvo?.registro || tituloSalvo?.dados || tituloSalvo;
  };

  async excluirTitulo(id) {
    await api.excluirDados(id, this.endpoint);
    return this.obterCatalogo();
  };

  // Método para buscar dados no TMDB e preencher os campos do formulário
  async obterDadosTMDB(nome, elementoId) {
    const elementoDestino = document.getElementById(elementoId);

    elementoDestino.innerHTML = '<p>Buscando no catálogo do TMDB...</p>';
    try {
      const catalogoTMDB = await apiTMDB.obterPrograma(nome);

      return catalogoTMDB
    } catch (error) {
      elementoDestino.innerHTML = '<p>Erro na conexão com o servidor.</p>';
    }
  };

  // Método para buscar dados no TMDB especificamento por título e tipo
  async obterDadosTMDBPorDescricao(nome, tipo) {
    try {
      const catalogoTMDB = await apiTMDB.obterProgramaPorDescricao(nome,tipo);
      const tituloCompleto = await apiTMDB.obterProgramaPorID(catalogoTMDB.id_tmdb, tipo);

      return tituloCompleto
    } catch (error) {
      alert('Erro ao buscar título por descrição na API!')
      throw error
    }
  };

  async obterDadosTMDBPorId(idTMDB, tipo, incluirTemporadas = true) {
    try {
      const tituloTMDB = await apiTMDB.obterProgramaPorID(idTMDB, tipo, incluirTemporadas);
      return tituloTMDB;
    } catch (error) {
      console.error('Erro ao buscar título por ID na API:', error);
      throw error;
    }
  }

  async normalizarTemporadasTMDB(temporadasTMDB = []) {
    if (!Array.isArray(temporadasTMDB) || temporadasTMDB.length === 0) {
      return [];
    }

    return await Promise.all(
      temporadasTMDB.map(async (temp) => {
        const resultadoEpisodios = await temp.episodios;
        const episodiosBrutos = Array.isArray(resultadoEpisodios)
          ? resultadoEpisodios
          : (Array.isArray(resultadoEpisodios?.episodios)
            ? resultadoEpisodios.episodios
            : (Array.isArray(temp.listaEpisodios) ? temp.listaEpisodios : []));

        const listaEpisodios = episodiosBrutos.map((ep) => ({
          id: ep.id ?? null,
          temporadaId: ep.temporadaId ?? null,
          id_tmdb_episodio: ep.id_tmdb_episodio ?? null,
          numero_episodio: Number(ep.numero_episodio) || 0,
          assistido: Boolean(ep.assistido),
          titulo_episodio: ep.titulo_episodio || `Episódio ${ep.numero_episodio ?? 0}`,
          sinopse: ep.sinopse_episodio ?? ep.sinopse ?? '',
          duracao: Number(ep.duracao_episodio ?? ep.duracao) || 0,
          estreia: (ep.exibicao_episodios && ep.exibicao_episodios !== 'N/A')
            ? utils.formatarParaISO(ep.exibicao_episodios)
            : (ep.estreia ? utils.formatarParaISO(ep.estreia) : null),
          votos: Number(ep.media_votos_episodio ?? ep.votos) || 0
        }));

        const estreiaTemp = temp.exibicao_temporada ?? temp.estreia ?? null;

        return {
          id: temp.id ?? null,
          tituloId: temp.tituloId ?? null,
          id_tmdb_temporada: temp.id_tmdb_temporada ?? null,
          numero_temporada: Number(temp.numero_temporada) || 0,
          nome_temporada: temp.titulo_temporada || temp.nome_temporada || `Temporada ${temp.numero_temporada ?? 0}`,
          sinopse: temp.sinopse_temporada ?? temp.sinopse ?? '',
          estreia: (estreiaTemp && estreiaTemp !== 'N/A') ? utils.formatarParaISO(estreiaTemp) : null,
          poster: temp.poster_temporada ?? temp.poster ?? '',
          votos: Number(temp.media_votos_temporada ?? temp.votos) || 0,
          quantidade_episodios: listaEpisodios.length,
          listaEpisodios
        };
      })
    );
  }

  limparTituloParaBuscaTMDB(titulo) {
    if (!titulo) return "";

    const tituloLimpo = String(titulo)
      .replace(/\d+ª\s*(?:a|á|e)\s*\d+ª\s*temporada/gi, "")
      .replace(/\d+ª\s*temporada/gi, "")
      .replace(/temporada\s*\d+/gi, "")
      .replace(/season\s*\d+/gi, "")
      .replace(/\bs\d+\b/gi, "")
      .replace(/\d+ª\s*temp/gi, "")
      .replace(/parte\s*\d+/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();

    return tituloLimpo || String(titulo).trim();
  }

  // Método dedicado para preencher metadados de itens pendentes via TMDB
  async atualizarCatalogoEmLote(progressoCallback = null, { atualizarTodos = false } = {}) {
    try {
      // 1. Busca TODOS os itens cadastrados no banco de dados
      const dadosCatalogo = await this.obterCatalogo();
      const todosOsItens = dadosCatalogo
        ? (Array.isArray(dadosCatalogo) ? dadosCatalogo : [dadosCatalogo])
        : [];

      if (todosOsItens.length === 0) {
        if (progressoCallback) progressoCallback("Nenhum título encontrado no catálogo.");
        return { processados: 0, naoEncontrados: 0, erros: 0 };
      }

      // Filtra itens sem ID_TMDB vinculado (ou processa todos se atualizarTodos = true)
      const itensAlvo = atualizarTodos
        ? todosOsItens
        : todosOsItens.filter(
            (item) =>
              !item.IdTMDB ||
              String(item.IdTMDB).trim() === "" ||
              String(item.IdTMDB).trim().toLowerCase() === "null"
          );

      if (itensAlvo.length === 0) {
        if (progressoCallback) progressoCallback("Todos os títulos já possuem ID do TMDB vinculado!");
        return { processados: 0, naoEncontrados: 0, erros: 0 };
      }

      let processadosContador = 0;
      let naoEncontradosContador = 0;
      let errosContador = 0;

      // Divide em lotes menores para respeitar o limite de requisições da API do TMDB
      const tamanhoDoLote = 5;
      const lotes = [];
      for (let i = 0; i < itensAlvo.length; i += tamanhoDoLote) {
        lotes.push(itensAlvo.slice(i, i + tamanhoDoLote));
      }

      for (const [index, lote] of lotes.entries()) {
        if (progressoCallback) {
          progressoCallback(
            `Atualizando lote ${index + 1} de ${lotes.length} (${itensAlvo.length} título(s))...`
          );
        }

        const promessasLote = lote.map(async (item) => {
          if (!item.Titulo) return;

          const tituloLimpo = this.limparTituloParaBuscaTMDB(item.Titulo);
          const stringTipo = typeof item.Tipo === "object" ? item.Tipo?.descricao : item.Tipo;
          const deparaTipo =
            stringTipo === "Filme" || String(stringTipo) === "6" || item.Media_Type === "movie"
              ? "movie"
              : "tv";

          try {
            let idTMDB =
              item.IdTMDB &&
              String(item.IdTMDB).trim() !== "" &&
              String(item.IdTMDB).trim().toLowerCase() !== "null"
                ? String(item.IdTMDB).trim()
                : null;

            if (!idTMDB) {
              const busca = await apiTMDB.obterProgramaPorDescricao(tituloLimpo, deparaTipo);
              if (!busca || !busca.id_tmdb) {
                console.warn(
                  `Nenhuma correspondência encontrada no TMDB para: "${item.Titulo}" (Buscado como: "${tituloLimpo}")`
                );
                naoEncontradosContador++;
                return;
              }
              idTMDB = String(busca.id_tmdb);
            }

            // Busca os metadados completos sem carregar episódios de todas as temporadas
            const detalhes = await apiTMDB.obterProgramaPorID(idTMDB, deparaTipo, false);
            if (!detalhes || !detalhes.id_tmdb) {
              naoEncontradosContador++;
              return;
            }

            const firstAirDate =
              detalhes.exibicao && detalhes.exibicao !== "N/A"
                ? detalhes.exibicao
                : item.First_Air_Date;
            const anoCalculado =
              detalhes.ano && detalhes.ano !== "N/A" && !Number.isNaN(detalhes.ano)
                ? detalhes.ano
                : firstAirDate
                  ? new Date(firstAirDate).getFullYear()
                  : item.Year;

            const payloadItem = new Catalogo(
              item.id,
              item.Titulo,
              item.Capa,
              item.Tipo?.id ?? item.Tipo,
              item.Status?.id ?? item.Status,
              item.Plataforma?.id ?? item.Plataforma,
              item.Inicio,
              item.Fim,
              item.Episodios ?? detalhes.total_episodios,
              item.Assistidos,
              item.Temporadas ?? detalhes.total_temporadas,
              item.Score,
              item.Vezes,
              item.Adicao,
              String(detalhes.id_tmdb),
              detalhes.nome_original || item.Original_Name,
              detalhes.sinopse || item.Overview,
              detalhes.poster || item.Poster_Path,
              detalhes.popularidade ?? item.Popularity,
              firstAirDate,
              anoCalculado,
              detalhes.media_votos ?? item.Vote_Average
            );

            await this.salvarTitulo(payloadItem);
            processadosContador++;
          } catch (erro) {
            console.error(`Falha ao atualizar o título "${item.Titulo}":`, erro.message);
            errosContador++;
          }
        });

        await Promise.all(promessasLote);
        if (index < lotes.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }

      return {
        processados: processadosContador,
        naoEncontrados: naoEncontradosContador,
        erros: errosContador
      };
    } catch (error) {
      console.error("Erro geral durante o processamento em lote:", error);
      throw error;
    }
  };

  filtrarPorStatus(status) {
    return this.catalogo.filter((t) => t.Status.descricao === status);
  };

  filtrarPorTipo(tipo) {
    return this.catalogo.filter((t) => t.Tipo.descricao === tipo);
  };

  topPorScore(tipo, qtd = 4) {
    return [...this.catalogo]
      .filter((t) => t.Tipo.descricao === tipo)
      .sort((a, b) => b.Score - a.Score)
      .slice(0, qtd);
  };

  topGeral(qtd = 4) {
    return [...this.catalogo].sort((a, b) => b.Score - a.Score).slice(0, qtd);
  };

  recentesPorStatus(status, qtd = 4) {
    return this.catalogo
      .filter((t) => t.Status.descricao === status)
      .sort((a, b) => {
        const ta = a?.Adicao instanceof Date && !isNaN(a.Adicao) ? a.Adicao.getTime() : 0;
        const tb = b?.Adicao instanceof Date && !isNaN(b.Adicao) ? b.Adicao.getTime() : 0;
        return tb - ta;
      })
      .slice(0, qtd);
  };

  assistindo(status, qtd = 4) {
    return this.catalogo
      .filter(titulo => status.includes(titulo.Status.descricao))
      .slice(0, qtd);
  };

  recentes(qtd = 4) {
    return [...this.catalogo]
      .sort((a, b) => {
        const ta = a?.Adicao instanceof Date && !isNaN(a.Adicao) ? a.Adicao.getTime() : 0;
        const tb = b?.Adicao instanceof Date && !isNaN(b.Adicao) ? b.Adicao.getTime() : 0;
        return tb - ta;
      })
      .slice(0, qtd);
  };

  estatisticasPorTipo(tipo) {
    const lista = this.filtrarPorTipo(tipo);

    return {
      total: lista.length,
      dias: lista.reduce((acc, t) => acc + (t.Dias || 0), 0),
      totalEpisodios: lista.reduce((acc, t) => acc + Number(t.Episodios || 0), 0),
      reassistidos: lista.reduce((acc, t) => acc + (t.Vezes || 0), 0),
      assistindo: lista.filter((t) => t.Status.descricao === "Assistindo").length,
      completado: lista.filter((t) => t.Status.descricao === "Completado").length,
      dropped: lista.filter((t) => t.Status.descricao === "Dropped").length,
      planejado: lista.filter((t) => t.Status.descricao === "Planejado").length,
      emEspera: lista.filter((t) => t.Status.descricao === "Em Espera").length,
      mediaPontuacao: lista.length
        ? (
          lista.reduce((acc, t) => acc + (t.Score || 0), 0) / lista.length
        ).toFixed(1)
        : 0,
    };
  };

  resumoGeral() {
    const totalDias = this.catalogo.reduce((acc, t) => acc + Number(t.Dias || 0), 0);
    const Horas = totalDias * 24;
    const totalHoras = utils.formatarHorasParaHMS(Horas);
    const totalEpisodios = this.catalogo.reduce((acc, t) => acc + Number(t.Episodios || 0), 0);
    const totalAssistidos = this.catalogo.reduce((acc, t) => acc + Number(t.Assistidos || 0), 0);
    const somaPontuacoes = this.catalogo.reduce((acc, t) => acc + Number(t.Score || 0), 0);

    return {
      Total: this.catalogo.length,
      totalDias,
      totalHoras,
      totalEpisodios,
      totalAssistidos,
      reassistidos: this.catalogo.reduce((acc, t) => acc + Number(t.Vezes || 0), 0),
      assistindo: this.catalogo.filter((t) => t.Status.descricao === "Assistindo").length,
      completado: this.catalogo.filter((t) => t.Status.descricao === "Completado").length,
      dropped: this.catalogo.filter((t) => t.Status.descricao === "Dropped").length,
      planejado: this.catalogo.filter((t) => t.Status.descricao === "Planejado").length,
      emEspera: this.catalogo.filter((t) => t.Status.descricao === "Em Espera").length,
      serie: this.catalogo.filter((t) => t.Tipo.descricao === "Serie").length,
      filme: this.catalogo.filter((t) => t.Tipo.descricao === "Filme").length,
      show: this.catalogo.filter((t) => t.Tipo.descricao === "Show").length,
      desenho: this.catalogo.filter((t) => t.Tipo.descricao === "Desenho").length,
      documentario: this.catalogo.filter((t) => t.Tipo.descricao === "Documentário").length,
      reality: this.catalogo.filter((t) => t.Tipo.descricao === "Reality").length,
      mediaPontuacao: this.catalogo.length
        ? Number((somaPontuacoes / this.catalogo.length).toFixed(1))
        : 0,
    };
  };

  fequentes(tipo, qtd = 4) {
    return [...this.catalogo]
      .filter((t) => t.Tipo.descricao === tipo && t.Vezes > 1)
      .sort((a, b) => b.Vezes - a.Vezes)
      .slice(0, qtd);
  };

  dadosGraficoTipo() {
    const tipos = [
      "Serie",
      "Filme",
      "Documentário",
      "Reality",
      "Desenho",
      "Show",
      "Anime",
    ];
    const valores = tipos.map((tipo) => this.filtrarPorTipo(tipo).length);
    return { labels: tipos, data: valores };
  }

  dadosGraficoStatus() {
    const status = [
      "Assistindo",
      "Completado",
      "Dropped",
      "Planejado",
      "Em Espera",
    ];
    const valores = status.map((s) => this.filtrarPorStatus(s).length);
    return { labels: status, data: valores };
  }

  dadosGraficoPlataforma() {
    const plataformas = [
      "Netflix",
      "Amazon Prime",
      "Crunchroll",
      "YouTube",
      "HBO Max",
      "Download",
      "TV",
      "Pluto TV",
      "Download",
      "Cinema",
      "Paramount",
    ];
    const valores = plataformas.map(
      (p) => this.catalogo.filter((t) => t.Plataforma.descricao === p).length
    );
    return { labels: plataformas, data: valores };
  };


}


