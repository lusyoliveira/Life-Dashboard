import api from "../../servicos/metodoApi.js";
import { fetchAutenticado } from "../../servicos/authService.js";
import apiTMDB from "../../integracoes/TMDB.js";
import apiMAL from "../../integracoes/MyAnimeList.js";
import utils from "../../Utils/utils.js";
import Catalogo from "./catalogoModel.js";
import { TemporadaViewModel } from "./TemporadasViewModel.js";

export class CatalogoViewModel {
  constructor(endpoint = "catalogo") {
    this.temporadaVM = new TemporadaViewModel();
    this.endpoint = endpoint;
    this.catalogo = [];
  }

  normalizarTexto(texto = "") {
    return String(texto ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  obterDateLocal(valor) {
    if (!valor) return null;
    if (valor instanceof Date) {
      return Number.isNaN(valor.getTime())
        ? null
        : new Date(valor.getFullYear(), valor.getMonth(), valor.getDate());
    }
    return utils.parseDataLocal(valor);
  }

  formatarDataBR(valor) {
    const d = this.obterDateLocal(valor);
    if (!d) return "—";
    return d.toLocaleDateString("pt-BR");
  }

  ehConcluido(item) {
    const s = this.normalizarTexto(item?.Status?.descricao);
    return s.includes("complet") || s.includes("conclu");
  }

  ehLeitura(itemOuTipo) {
    const raw =
      typeof itemOuTipo === "string"
        ? itemOuTipo
        : itemOuTipo?.Tipo?.descricao ?? itemOuTipo?.descricao ?? itemOuTipo?.tipo ?? "";
    const t = this.normalizarTexto(raw);
    return t.includes("manga") || t.includes("livro") || t.includes("novel") || t.includes("book");
  }

  obterLabelStatus(item) {
    const desc = item?.Status?.descricao || "Sem status";
    if (!this.ehLeitura(item)) return desc;
    const norm = this.normalizarTexto(desc);
    if (norm === "re-assistindo" || norm === "reassistindo") return "Relendo";
    if (norm === "assistindo") return "Lendo";
    return desc;
  }

  ehAssistindo(item) {
    const s = this.normalizarTexto(item?.Status?.descricao);
    return (
      s.includes("assistindo") ||
      s.includes("re-assist") ||
      s.includes("reassist") ||
      s.includes("lendo") ||
      s.includes("relendo")
    );
  }

  ehPlanejado(item) {
    const s = this.normalizarTexto(item?.Status?.descricao);
    return s.includes("planej") || s.includes("quero ver") || s.includes("lista");
  }

  ehPausado(item) {
    const s = this.normalizarTexto(item?.Status?.descricao);
    return s.includes("pausad") || s.includes("espera");
  }

  ehDropado(item) {
    const s = this.normalizarTexto(item?.Status?.descricao);
    return s.includes("drop") || s.includes("cancel") || s.includes("abandon");
  }

  mapearRegistro(titulo) {
    if (!titulo || typeof titulo !== "object") return null;
    return new Catalogo(
      titulo.id,
      titulo.titulo,
      titulo.capa,
      {
        id: titulo.tipoId ?? titulo.Tipo?.id ?? null,
        descricao: titulo.Tipo?.descricao || "Sem tipo",
        cor: titulo.Tipo?.cor ?? titulo.Tipo?.Cor ?? null,
        icone: titulo.Tipo?.icone ?? titulo.Tipo?.Icone ?? null
      },
      {
        id: titulo.statusId ?? titulo.Status?.id ?? null,
        descricao: titulo.Status?.descricao || "Sem status",
        cor: titulo.Status?.cor ?? titulo.Status?.Cor ?? null,
        icone: titulo.Status?.icone ?? titulo.Status?.Icone ?? null
      },
      {
        id: titulo.plataformaId ?? titulo.Plataforma?.id ?? null,
        descricao: titulo.Plataforma?.descricao || "Sem plataforma",
        cor: titulo.Plataforma?.cor ?? titulo.Plataforma?.Cor ?? null,
        icone: titulo.Plataforma?.icone ?? titulo.Plataforma?.Icone ?? null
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
      titulo.listaTemporadas || [],
      titulo.IdMAL || titulo.id_mal || titulo.idMAL || titulo.mal_id || ""
    );
  }

  async obterCatalogo() {
    const catalogoData = await api.buscarDados(this.endpoint);
    const lista = Array.isArray(catalogoData) ? catalogoData : [];
    this.catalogo = lista.map((t) => this.mapearRegistro(t)).filter(Boolean);
    return this.catalogo;
  }

  async obterTituloPorID(idTitulo) {
    const titulo = await api.buscarDadosPorId(idTitulo, this.endpoint);
    if (!titulo || typeof titulo !== "object" || titulo.error) return null;
    return this.mapearRegistro(titulo);
  }

  async obterCatalogoPorDescricao(descricao, limite = 12, pagina = 1) {
    const resposta = await api.buscarDadosPorDescricao(descricao, this.endpoint, limite, pagina);
    const listaDados = Array.isArray(resposta?.dados) ? resposta.dados : [];

    return {
      dados: listaDados.map((t) => this.mapearRegistro(t)).filter(Boolean),
      totalPaginas: resposta?.totalPaginas || 1,
      paginaAtual: resposta?.paginaAtual || 1
    };
  }

  async salvarTitulo(titulo) {
    const idMalStr = String(titulo.IdMAL || "").trim();
    const idMalInt = /^\d+$/.test(idMalStr) ? Number.parseInt(idMalStr, 10) : null;

    const payload = {
      id: titulo.id || undefined,
      titulo: titulo.Titulo,
      capa: titulo.Capa || "",
      tipoId: typeof titulo.Tipo === "object" ? titulo.Tipo?.id : titulo.Tipo,
      statusId: typeof titulo.Status === "object" ? titulo.Status?.id : titulo.Status,
      plataformaId: typeof titulo.Plataforma === "object" ? titulo.Plataforma?.id : titulo.Plataforma,
      inicio: titulo.Inicio instanceof Date ? titulo.Inicio.toISOString().slice(0, 10) : (titulo.Inicio || null),
      fim: titulo.Fim instanceof Date ? titulo.Fim.toISOString().slice(0, 10) : (titulo.Fim || null),
      episodios: Math.max(0, Math.round(Number(titulo.Episodios) || 0)),
      assistidos: Math.max(0, Math.round(Number(titulo.Assistidos) || 0)),
      temporadas: Math.max(0, Math.round(Number(titulo.Temporadas) || 0)),
      score: Math.min(10, Math.max(0, Number(titulo.Score) || 0)),
      vezes: Math.max(0, Math.round(Number(titulo.Vezes) || 0)),
      adicao: titulo.Adicao instanceof Date ? titulo.Adicao.toISOString() : (titulo.Adicao || new Date().toISOString()),
      id_tmdb: titulo.IdTMDB || "",
      IdMAL: idMalInt,
      id_mal: idMalInt !== null ? String(idMalInt) : "",
      original_name: titulo.Original_Name || "",
      overview: titulo.Overview || "",
      poster_path: titulo.Poster_Path || titulo.Capa || "",
      popularity: Number(titulo.Popularity) || 0,
      first_air_date: titulo.First_Air_Date || null,
      year: titulo.Year || null,
      vote_average: Number(titulo.Vote_Average) || 0,
      listaTemporadas: Array.isArray(titulo.listaTemporadas) ? titulo.listaTemporadas : []
    };

    const salvo = titulo.id
      ? await api.atualizarDados(payload, this.endpoint)
      : await api.salvarDados(payload, this.endpoint);

    const registro = salvo?.registro || salvo?.dados || salvo;
    let malSync = salvo?.malSync || null;
    const idMAL = titulo.IdMAL || registro?.IdMAL || registro?.id_mal || "";
    if (!malSync && titulo.id && idMAL) {
      try {
        malSync = await apiMAL.atualizarItemNoMAL({
          ...registro,
          IdMAL: /^\d+$/.test(String(idMAL).trim()) ? Number.parseInt(String(idMAL).trim(), 10) : null,
          id_mal: String(idMAL).trim(),
          tipoId: payload.tipoId,
          statusId: payload.statusId,
          Tipo: titulo.Tipo,
          Status: titulo.Status,
          score: payload.score,
          assistidos: payload.assistidos,
          temporadas: payload.temporadas,
          vezes: payload.vezes,
          inicio: payload.inicio,
          fim: payload.fim
        });
      } catch (erro) {
        malSync = {
          ok: false,
          reason: "erro_api",
          mensagem: erro?.message || "Erro ao atualizar item no MyAnimeList."
        };
      }
    }
    if (malSync && registro && typeof registro === "object") {
      return { ...registro, malSync };
    }
    return registro;
  }

  async excluirTitulo(id) {
    const itemAntes =
      this.catalogo.find((item) => String(item.id) === String(id)) ||
      (await this.obterTituloPorID(id).catch(() => null));

    const resp = await fetchAutenticado(`/api/${this.endpoint}/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    if (!resp.ok) {
      throw new Error("Não foi possível excluir o título.");
    }
    let malSync = null;
    try {
      const data = await resp.json();
      malSync = data?.malSync || null;
    } catch {
      malSync = null;
    }
    const idMALRemovido = itemAntes?.IdMAL || itemAntes?.id_mal || itemAntes?.idMAL || "";
    if (!malSync && idMALRemovido) {
      try {
        malSync = await apiMAL.removerItemNoMAL({
          ...itemAntes,
          IdMAL: /^\d+$/.test(String(idMALRemovido).trim()) ? Number.parseInt(String(idMALRemovido).trim(), 10) : null,
          id_mal: String(idMALRemovido).trim(),
          tipoId: itemAntes?.Tipo?.id ?? itemAntes?.tipoId ?? itemAntes?.Tipo
        });
      } catch (erro) {
        malSync = {
          ok: false,
          reason: "erro_api",
          mensagem: erro?.message || "Erro ao remover item do MyAnimeList."
        };
      }
    }
    const catalogo = await this.obterCatalogo();
    return { catalogo, malSync };
  }

  async incrementarEpisodio(id, delta = 1) {
    const item = await this.obterTituloPorID(id);
    if (!item) return null;

    const novoAssistido = Math.max(0, item.Assistidos + delta);
    item.Assistidos = item.Episodios > 0 ? Math.min(item.Episodios, novoAssistido) : novoAssistido;

    if (!item.Inicio && item.Assistidos > 0) {
      item.Inicio = new Date();
    }

    const salvo = await this.salvarTitulo(item);
    await this.obterCatalogo();
    return salvo;
  }

  async alterarStatusTitulo(id, statusId, { marcarConcluido = false, reabrir = false } = {}) {
    const item = await this.obterTituloPorID(id);
    if (!item) return null;

    if (statusId !== null && statusId !== undefined && statusId !== "") {
      const mesmoStatus = String(statusId) === String(item.Status?.id ?? "");
      item.Status = { id: statusId, descricao: mesmoStatus ? (item.Status?.descricao || "") : "" };
    }

    if (marcarConcluido) {
      if (item.Episodios > 0) item.Assistidos = item.Episodios;
      if (!item.Inicio) item.Inicio = new Date();
      item.Fim = new Date();
      if (item.Vezes < 1) item.Vezes = 1;
    } else if (reabrir) {
      item.Fim = null;
      if (item.Episodios > 0 && item.Assistidos >= item.Episodios) {
        item.Assistidos = Math.max(0, item.Episodios - 1);
      }
    }

    const salvo = await this.salvarTitulo(item);
    await this.obterCatalogo();
    return salvo;
  }

  async registrarRewatch(id) {
    const item = await this.obterTituloPorID(id);
    if (!item) return null;
    item.Vezes = (item.Vezes || 0) + 1;
    const salvo = await this.salvarTitulo(item);
    await this.obterCatalogo();
    return salvo;
  }

  // ===== TMDB =====
  async obterDadosTMDB(nome) {
    return await apiTMDB.obterPrograma(nome);
  }

  async obterDadosTMDBPorDescricao(nome, tipo) {
    const busca = await apiTMDB.obterProgramaPorDescricao(nome, tipo);
    if (!busca?.id_tmdb) {
      throw new Error(`Nenhum título encontrado no TMDB para "${nome}".`);
    }
    return await apiTMDB.obterProgramaPorID(busca.id_tmdb, tipo);
  }

  async obterDadosTMDBPorId(idTMDB, tipo, incluirTemporadas = true) {
    return await apiTMDB.obterProgramaPorID(idTMDB, tipo, incluirTemporadas);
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
          : Array.isArray(resultadoEpisodios?.episodios)
          ? resultadoEpisodios.episodios
          : Array.isArray(temp.listaEpisodios)
          ? temp.listaEpisodios
          : [];

        const listaEpisodios = episodiosBrutos.map((ep) => ({
          id: ep.id ?? null,
          temporadaId: ep.temporadaId ?? null,
          id_tmdb_episodio: ep.id_tmdb_episodio ?? null,
          numero_episodio: Number(ep.numero_episodio) || 0,
          assistido: Boolean(ep.assistido),
          titulo_episodio: ep.titulo_episodio || `Episódio ${ep.numero_episodio ?? 0}`,
          sinopse: ep.sinopse_episodio ?? ep.sinopse ?? "",
          duracao: Number(ep.duracao_episodio ?? ep.duracao) || 0,
          estreia:
            ep.exibicao_episodios && ep.exibicao_episodios !== "N/A"
              ? utils.formatarParaISO(ep.exibicao_episodios)
              : ep.estreia
              ? utils.formatarParaISO(ep.estreia)
              : null,
          votos: Number(ep.media_votos_episodio ?? ep.votos) || 0
        }));

        const estreiaTemp = temp.exibicao_temporada ?? temp.estreia ?? null;

        return {
          id: temp.id ?? null,
          tituloId: temp.tituloId ?? null,
          id_tmdb_temporada: temp.id_tmdb_temporada ?? null,
          numero_temporada: Number(temp.numero_temporada) || 0,
          nome_temporada:
            temp.titulo_temporada || temp.nome_temporada || `Temporada ${temp.numero_temporada ?? 0}`,
          sinopse: temp.sinopse_temporada ?? temp.sinopse ?? "",
          estreia: estreiaTemp && estreiaTemp !== "N/A" ? utils.formatarParaISO(estreiaTemp) : null,
          poster: temp.poster_temporada ?? temp.poster ?? "",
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

  async atualizarCatalogoEmLote(progressoCallback = null, { atualizarTodos = false } = {}) {
    const todosOsItens = await this.obterCatalogo();
    if (todosOsItens.length === 0) {
      if (progressoCallback) progressoCallback("Nenhum título encontrado no catálogo.");
      return { processados: 0, naoEncontrados: 0, erros: 0 };
    }

    const itensElegiveisTMDB = todosOsItens.filter((item) => !this.ehLeitura(item));
    const itensAlvo = atualizarTodos
      ? itensElegiveisTMDB
      : itensElegiveisTMDB.filter(
          (item) =>
            !item.IdTMDB ||
            String(item.IdTMDB).trim() === "" ||
            String(item.IdTMDB).trim().toLowerCase() === "null"
        );

    if (itensAlvo.length === 0) {
      if (progressoCallback) progressoCallback("Todos os títulos já possuem ID do TMDB vinculado!");
      return { processados: 0, naoEncontrados: 0, erros: 0 };
    }

    let processados = 0;
    let naoEncontrados = 0;
    let erros = 0;
    const tamanhoDoLote = 5;

    for (let i = 0; i < itensAlvo.length; i += tamanhoDoLote) {
      const lote = itensAlvo.slice(i, i + tamanhoDoLote);
      const numeroLote = Math.floor(i / tamanhoDoLote) + 1;
      const totalLotes = Math.ceil(itensAlvo.length / tamanhoDoLote);
      if (progressoCallback) {
        progressoCallback(`Atualizando lote ${numeroLote} de ${totalLotes} (${itensAlvo.length} título(s))...`);
      }

      await Promise.all(
        lote.map(async (item) => {
          if (!item.Titulo) return;
          const tituloLimpo = this.limparTituloParaBuscaTMDB(item.Titulo);
          const tipoNorm = this.normalizarTexto(item.Tipo?.descricao);
          const deparaTipo = tipoNorm.includes("filme") || String(item.Tipo?.id) === "6" ? "movie" : "tv";

          try {
            let idTMDB = item.IdTMDB && item.IdTMDB.toLowerCase() !== "null" ? item.IdTMDB : null;
            if (!idTMDB) {
              const busca = await apiTMDB.obterProgramaPorDescricao(tituloLimpo, deparaTipo);
              if (!busca?.id_tmdb) {
                naoEncontrados++;
                return;
              }
              idTMDB = String(busca.id_tmdb);
            }

            const detalhes = await apiTMDB.obterProgramaPorID(idTMDB, deparaTipo, false);
            if (!detalhes?.id_tmdb) {
              naoEncontrados++;
              return;
            }

            const firstAirDate = detalhes.exibicao && detalhes.exibicao !== "N/A" ? detalhes.exibicao : item.First_Air_Date;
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
              item.Episodios || detalhes.total_episodios,
              item.Assistidos,
              item.Temporadas || detalhes.total_temporadas,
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
              detalhes.media_votos ?? item.Vote_Average,
              item.listaTemporadas || [],
              item.IdMAL || ""
            );

            await this.salvarTitulo(payloadItem);
            processados++;
          } catch (erro) {
            console.error(`Falha ao atualizar "${item.Titulo}":`, erro.message);
            erros++;
          }
        })
      );
    }

    return { processados, naoEncontrados, erros };
  }

  // ===== Filtros e ordenação =====
  filtrarCatalogo({
    busca = "",
    tipoId = "",
    statusId = "",
    plataformaId = "",
    apenasComNota = false,
    apenasReassistidos = false,
    ordenacao = "recentes"
  } = {}) {
    const termo = this.normalizarTexto(busca);

    const filtrados = this.catalogo.filter((item) => {
      if (tipoId && String(item.Tipo?.id ?? "") !== String(tipoId)) return false;
      if (statusId && String(item.Status?.id ?? "") !== String(statusId)) return false;
      if (plataformaId && String(item.Plataforma?.id ?? "") !== String(plataformaId)) return false;
      if (apenasComNota && item.Score <= 0) return false;
      if (apenasReassistidos && item.Vezes <= 1) return false;
      if (termo) {
        const alvo = this.normalizarTexto(
          `${item.Titulo} ${item.Original_Name} ${item.Tipo?.descricao} ${item.Plataforma?.descricao} ${item.Status?.descricao} ${item.Year || ""}`
        );
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });

    const copia = [...filtrados];
    switch (ordenacao) {
      case "nota":
        copia.sort((a, b) => b.Score - a.Score || b.Vote_Average - a.Vote_Average);
        break;
      case "tmdb":
        copia.sort((a, b) => b.Vote_Average - a.Vote_Average || b.Score - a.Score);
        break;
      case "progresso":
        copia.sort((a, b) => b.Progresso - a.Progresso || b.Assistidos - a.Assistidos);
        break;
      case "titulo":
        copia.sort((a, b) => a.Titulo.localeCompare(b.Titulo, "pt-BR"));
        break;
      case "ano":
        copia.sort((a, b) => (b.Year || 0) - (a.Year || 0));
        break;
      case "vezes":
        copia.sort((a, b) => b.Vezes - a.Vezes || b.Score - a.Score);
        break;
      case "recentes":
      default:
        copia.sort((a, b) => {
          const ta = a?.Adicao instanceof Date && !Number.isNaN(a.Adicao.getTime()) ? a.Adicao.getTime() : 0;
          const tb = b?.Adicao instanceof Date && !Number.isNaN(b.Adicao.getTime()) ? b.Adicao.getTime() : 0;
          return tb - ta;
        });
        break;
    }
    return copia;
  }

  // ===== Consultas de compatibilidade =====
  filtrarPorStatus(status) {
    const alvo = this.normalizarTexto(status);
    return this.catalogo.filter((t) => this.normalizarTexto(t.Status?.descricao) === alvo);
  }

  filtrarPorTipo(tipo) {
    const alvo = this.normalizarTexto(tipo);
    return this.catalogo.filter((t) => this.normalizarTexto(t.Tipo?.descricao) === alvo);
  }

  assistindo(statusFiltro = ["Assistindo", "Re-Assistindo"], qtd = 4) {
    const listaNorm = (Array.isArray(statusFiltro) ? statusFiltro : [statusFiltro]).map((s) =>
      this.normalizarTexto(s)
    );
    return this.catalogo
      .filter((t) => listaNorm.includes(this.normalizarTexto(t.Status?.descricao)) || this.ehAssistindo(t))
      .sort((a, b) => b.Progresso - a.Progresso)
      .slice(0, qtd);
  }

  recentes(qtd = 4) {
    return [...this.catalogo]
      .sort((a, b) => {
        const ta = a?.Adicao instanceof Date && !Number.isNaN(a.Adicao.getTime()) ? a.Adicao.getTime() : 0;
        const tb = b?.Adicao instanceof Date && !Number.isNaN(b.Adicao.getTime()) ? b.Adicao.getTime() : 0;
        return tb - ta;
      })
      .slice(0, qtd);
  }

  topGeral(qtd = 5) {
    return [...this.catalogo]
      .filter((t) => t.Score > 0)
      .sort((a, b) => b.Score - a.Score || b.Vote_Average - a.Vote_Average)
      .slice(0, qtd);
  }

  topPorScore(tipo, qtd = 4) {
    const alvo = this.normalizarTexto(tipo);
    return [...this.catalogo]
      .filter((t) => this.normalizarTexto(t.Tipo?.descricao) === alvo && t.Score > 0)
      .sort((a, b) => b.Score - a.Score || b.Vote_Average - a.Vote_Average)
      .slice(0, qtd);
  }

  recentesPorStatus(status, qtd = 4) {
    const alvo = this.normalizarTexto(status);
    return [...this.catalogo]
      .filter((t) => this.normalizarTexto(t.Status?.descricao) === alvo)
      .sort((a, b) => {
        const ta = a?.Adicao instanceof Date && !Number.isNaN(a.Adicao.getTime()) ? a.Adicao.getTime() : 0;
        const tb = b?.Adicao instanceof Date && !Number.isNaN(b.Adicao.getTime()) ? b.Adicao.getTime() : 0;
        return tb - ta;
      })
      .slice(0, qtd);
  }

  frequentes(qtd = 4) {
    return [...this.catalogo]
      .filter((t) => t.Vezes > 1)
      .sort((a, b) => b.Vezes - a.Vezes || b.Score - a.Score)
      .slice(0, qtd);
  }

  frequentesPorTipo(tipo, qtd = 4) {
    const alvo = this.normalizarTexto(tipo);
    return [...this.catalogo]
      .filter((t) => this.normalizarTexto(t.Tipo?.descricao) === alvo && t.Vezes > 1)
      .sort((a, b) => b.Vezes - a.Vezes || b.Score - a.Score)
      .slice(0, qtd);
  }

  extrairAnoLancamento(item) {
    if (item?.Year && Number.isFinite(Number(item.Year))) {
      const y = Math.round(Number(item.Year));
      if (y >= 1880 && y <= 2100) return y;
    }
    const d = this.obterDateLocal(item?.First_Air_Date);
    if (d) {
      const y = d.getFullYear();
      if (y >= 1880 && y <= 2100) return y;
    }
    return null;
  }

  extrairAnoAssistido(item) {
    const dFim = this.obterDateLocal(item?.Fim);
    if (dFim) return dFim.getFullYear();
    const dInicio = this.obterDateLocal(item?.Inicio);
    if (dInicio) return dInicio.getFullYear();
    const dAdicao = this.obterDateLocal(item?.Adicao);
    return dAdicao ? dAdicao.getFullYear() : null;
  }

  // ===== Estatísticas completas =====
  agruparPor(lista, seletorLabel) {
    const mapa = new Map();
    lista.forEach((item) => {
      const label = seletorLabel(item) || "Sem definição";
      if (!mapa.has(label)) {
        mapa.set(label, {
          qtd: 0,
          episodios: 0,
          assistidos: 0,
          minutos: 0,
          concluidos: 0,
          assistindo: 0,
          planejados: 0,
          pausados: 0,
          dropados: 0,
          somaScore: 0,
          qtdScore: 0,
          somaTMDB: 0,
          qtdTMDB: 0,
          reassistidos: 0
        });
      }
      const acc = mapa.get(label);
      acc.qtd += 1;
      acc.episodios += item.Episodios;
      acc.assistidos += Math.min(item.Assistidos, item.Episodios || item.Assistidos);
      acc.minutos += item.MinutosEstimadosAssistidos;
      if (this.ehConcluido(item)) acc.concluidos += 1;
      else if (this.ehAssistindo(item)) acc.assistindo += 1;
      else if (this.ehPlanejado(item)) acc.planejados += 1;
      else if (this.ehPausado(item)) acc.pausados += 1;
      else if (this.ehDropado(item)) acc.dropados += 1;
      if (item.Score > 0) {
        acc.somaScore += item.Score;
        acc.qtdScore += 1;
      }
      if (item.Vote_Average > 0) {
        acc.somaTMDB += item.Vote_Average;
        acc.qtdTMDB += 1;
      }
      if (item.Vezes > 1) acc.reassistidos += 1;
    });

    const entradas = Array.from(mapa.entries()).sort((a, b) => b[1].qtd - a[1].qtd || b[1].assistidos - a[1].assistidos);
    return {
      labels: entradas.map(([l]) => l),
      data: entradas.map(([, v]) => v.qtd),
      episodios: entradas.map(([, v]) => v.episodios),
      assistidos: entradas.map(([, v]) => v.assistidos),
      horas: entradas.map(([, v]) => Number((v.minutos / 60).toFixed(1))),
      concluidos: entradas.map(([, v]) => v.concluidos),
      assistindo: entradas.map(([, v]) => v.assistindo),
      planejados: entradas.map(([, v]) => v.planejados),
      pausados: entradas.map(([, v]) => v.pausados),
      dropados: entradas.map(([, v]) => v.dropados),
      mediaScore: entradas.map(([, v]) => (v.qtdScore > 0 ? Number((v.somaScore / v.qtdScore).toFixed(1)) : 0)),
      mediaTMDB: entradas.map(([, v]) => (v.qtdTMDB > 0 ? Number((v.somaTMDB / v.qtdTMDB).toFixed(1)) : 0)),
      reassistidos: entradas.map(([, v]) => v.reassistidos),
      total: lista.length
    };
  }

  calcularEstatisticas({ tipos = [], status = [] } = {}) {
    const todos = this.catalogo;
    const totalTitulos = todos.length;
    const totalEpisodios = todos.reduce((acc, t) => acc + t.Episodios, 0);
    const totalAssistidos = todos.reduce((acc, t) => acc + Math.min(t.Assistidos, t.Episodios || t.Assistidos), 0);
    const progressoGeral = totalEpisodios > 0 ? Math.min(100, Math.round((totalAssistidos / totalEpisodios) * 100)) : 0;

    const totalMinutos = todos.reduce((acc, t) => acc + t.MinutosEstimadosAssistidos, 0);
    const horasAssistidas = Number((totalMinutos / 60).toFixed(1));
    const diasAssistidos = Number((totalMinutos / (60 * 24)).toFixed(1));

    const concluidosLista = todos.filter((t) => this.ehConcluido(t));
    const assistindoLista = todos.filter((t) => this.ehAssistindo(t));
    const planejadosLista = todos.filter((t) => this.ehPlanejado(t));
    const pausadosLista = todos.filter((t) => this.ehPausado(t));
    const dropadosLista = todos.filter((t) => this.ehDropado(t));

    const episodiosAtivosRestantes = assistindoLista.reduce(
      (acc, t) => acc + Math.max(0, t.Episodios - t.Assistidos),
      0
    );

    const baseConclusao = Math.max(0, totalTitulos - dropadosLista.length - planejadosLista.length);
    const taxaConclusao = baseConclusao > 0 ? Math.round((concluidosLista.length / baseConclusao) * 100) : 0;

    const avaliados = todos.filter((t) => t.Score > 0);
    const comTMDB = todos.filter((t) => t.Vote_Average > 0);
    const comparaveis = todos.filter((t) => t.Score > 0 && t.Vote_Average > 0);

    const mediaScore = avaliados.length > 0
      ? Number((avaliados.reduce((acc, t) => acc + t.Score, 0) / avaliados.length).toFixed(1))
      : 0;
    const mediaTMDB = comTMDB.length > 0
      ? Number((comTMDB.reduce((acc, t) => acc + t.Vote_Average, 0) / comTMDB.length).toFixed(1))
      : 0;
    const diferencaCritica = comparaveis.length > 0
      ? Number(
          (
            comparaveis.reduce((acc, t) => acc + (t.Score - t.Vote_Average), 0) / comparaveis.length
          ).toFixed(2)
        )
      : 0;

    const totalReassistidos = todos.filter((t) => t.Vezes > 1).length;
    const totalRevisitas = todos.reduce((acc, t) => acc + Math.max(0, (t.Vezes || 0) - 1), 0);

    const porTipo = this.agruparPor(todos, (t) => t.Tipo?.descricao || "Sem tipo");
    const porStatus = this.agruparPor(todos, (t) => t.Status?.descricao || "Sem status");
    const porPlataforma = this.agruparPor(todos, (t) => t.Plataforma?.descricao || "Sem plataforma");

    // Histograma de notas (1 a 10)
    const bucketsNotas = Array.from({ length: 10 }, (_, idx) => ({ nota: idx + 1, qtd: 0 }));
    avaliados.forEach((t) => {
      const notaInt = Math.min(10, Math.max(1, Math.round(t.Score)));
      bucketsNotas[notaInt - 1].qtd += 1;
    });
    const distribuicaoNotas = {
      labels: bucketsNotas.map((b) => `${b.nota}`),
      data: bucketsNotas.map((b) => b.qtd)
    };

    // Evolução nos últimos 6 meses (por data de adição)
    const agora = new Date();
    const mesesNomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    const evolucaoMeses = [];
    for (let i = 5; i >= 0; i--) {
      const ref = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
      const chave = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`;
      evolucaoMeses.push({
        chave,
        label: `${mesesNomes[ref.getMonth()]}/${String(ref.getFullYear()).slice(-2)}`,
        adicionados: 0,
        concluidos: 0
      });
    }
    const mapaMeses = new Map(evolucaoMeses.map((m) => [m.chave, m]));
    todos.forEach((t) => {
      const dAdd = this.obterDateLocal(t.Adicao);
      if (dAdd) {
        const chave = `${dAdd.getFullYear()}-${String(dAdd.getMonth() + 1).padStart(2, "0")}`;
        if (mapaMeses.has(chave)) mapaMeses.get(chave).adicionados += 1;
      }
      if (this.ehConcluido(t)) {
        const dFim = this.obterDateLocal(t.Fim);
        if (dFim) {
          const chaveFim = `${dFim.getFullYear()}-${String(dFim.getMonth() + 1).padStart(2, "0")}`;
          if (mapaMeses.has(chaveFim)) mapaMeses.get(chaveFim).concluidos += 1;
        }
      }
    });

    const evolucaoMensal = {
      labels: evolucaoMeses.map((m) => m.label),
      adicionados: evolucaoMeses.map((m) => m.adicionados),
      concluidos: evolucaoMeses.map((m) => m.concluidos)
    };

    // Comparativo por tipo (somente tipos que têm nota pessoal ou TMDB)
    const tiposComparativos = porTipo.labels
      .map((label, i) => ({
        label,
        score: porTipo.mediaScore[i],
        tmdb: porTipo.mediaTMDB[i]
      }))
      .filter((t) => t.score > 0 || t.tmdb > 0);
    const comparativoNotasPorTipo = {
      labels: tiposComparativos.map((t) => t.label),
      pessoal: tiposComparativos.map((t) => t.score),
      tmdb: tiposComparativos.map((t) => t.tmdb)
    };

    // Década favorita
    const decadasMapa = new Map();
    todos.forEach((t) => {
      if (!t.Year) return;
      const decada = `${Math.floor(t.Year / 10) * 10}s`;
      decadasMapa.set(decada, (decadasMapa.get(decada) || 0) + 1);
    });
    const decadaFavorita =
      Array.from(decadasMapa.entries()).sort((a, b) => b[1] - a[1])[0] || null;

    // Resumo detalhado por tipo (cards)
    const resumoPorTipo = porTipo.labels.map((label, i) => {
      const refItem = todos.find((t) => (t.Tipo?.descricao || "Sem tipo") === label);
      return {
        tipo: label,
        cor: refItem?.Tipo?.cor ?? null,
        icone: refItem?.Tipo?.icone ?? null,
        total: porTipo.data[i],
        episodios: porTipo.episodios[i],
        assistidos: porTipo.assistidos[i],
        horas: porTipo.horas[i],
        concluidos: porTipo.concluidos[i],
        assistindo: porTipo.assistindo[i],
        planejados: porTipo.planejados[i],
        pausados: porTipo.pausados[i],
        dropados: porTipo.dropados[i],
        mediaScore: porTipo.mediaScore[i],
        mediaTMDB: porTipo.mediaTMDB[i],
        reassistidos: porTipo.reassistidos[i]
      };
    });

    // Títulos assistidos por ano (concluídos vs em andamento/outros iniciados)
    const mapaAssistidosAno = new Map();
    todos.forEach((t) => {
      const foiAssistido = this.ehConcluido(t) || t.Assistidos > 0 || t.Vezes > 0;
      if (!foiAssistido) return;
      const ano = this.extrairAnoAssistido(t);
      if (!ano) return;
      if (!mapaAssistidosAno.has(ano)) {
        mapaAssistidosAno.set(ano, { concluidos: 0, outros: 0 });
      }
      const bucket = mapaAssistidosAno.get(ano);
      if (this.ehConcluido(t)) {
        bucket.concluidos += 1;
      } else {
        bucket.outros += 1;
      }
    });
    const anosAssistidosOrdenados = Array.from(mapaAssistidosAno.entries()).sort((a, b) => a[0] - b[0]);
    const assistidosPorAno = {
      labels: anosAssistidosOrdenados.map(([ano]) => String(ano)),
      concluidos: anosAssistidosOrdenados.map(([, v]) => v.concluidos),
      outros: anosAssistidosOrdenados.map(([, v]) => v.outros),
      total: anosAssistidosOrdenados.map(([, v]) => v.concluidos + v.outros)
    };

    // Quantidade de títulos por ano de lançamento/exibição
    const mapaLancamento = new Map();
    todos.forEach((t) => {
      const ano = this.extrairAnoLancamento(t);
      if (!ano) return;
      mapaLancamento.set(ano, (mapaLancamento.get(ano) || 0) + 1);
    });
    const anosLancamentoOrdenados = Array.from(mapaLancamento.entries()).sort((a, b) => a[0] - b[0]);
    const porAnoLancamento = {
      labels: anosLancamentoOrdenados.map(([ano]) => String(ano)),
      data: anosLancamentoOrdenados.map(([, qtd]) => qtd),
      total: anosLancamentoOrdenados.reduce((acc, [, qtd]) => acc + qtd, 0)
    };

    // Lista consolidada de status e tipos (cadastrados + encontrados nos itens)
    const coletarNomesUnicos = (cadastrados, seletor) => {
      const vistos = new Set();
      const resultado = [];
      const adicionar = (nome) => {
        const limpo = String(nome || "").trim();
        if (!limpo) return;
        const norm = this.normalizarTexto(limpo);
        if (vistos.has(norm)) return;
        vistos.add(norm);
        resultado.push(limpo);
      };
      (cadastrados || []).forEach((item) => adicionar(item?.Descricao ?? item?.descricao ?? item));
      todos.forEach((t) => adicionar(seletor(t)));
      return resultado;
    };

    const nomesStatus = coletarNomesUnicos(status, (t) => t.Status?.descricao);
    const ultimosPorStatus = nomesStatus.map((nome) => ({
      status: nome,
      total: this.filtrarPorStatus(nome).length,
      itens: this.recentesPorStatus(nome, 4)
    }));

    const nomesTipos = coletarNomesUnicos(tipos, (t) => t.Tipo?.descricao);
    const topPorTipo = nomesTipos.map((nome) => ({
      tipo: nome,
      itens: this.topPorScore(nome, 4)
    }));
    const frequentesPorTipo = nomesTipos.map((nome) => ({
      tipo: nome,
      itens: this.frequentesPorTipo(nome, 4)
    }));

    const melhorAvaliado = this.topGeral(1)[0] || null;

    return {
      totalTitulos,
      totalEpisodios,
      totalAssistidos,
      progressoGeral,
      horasAssistidas,
      diasAssistidos,
      concluidos: concluidosLista.length,
      assistindo: assistindoLista.length,
      planejados: planejadosLista.length,
      pausados: pausadosLista.length,
      dropados: dropadosLista.length,
      episodiosAtivosRestantes,
      baseConclusao,
      taxaConclusao,
      avaliados: avaliados.length,
      mediaScore,
      mediaTMDB,
      diferencaCritica,
      totalReassistidos,
      totalRevisitas,
      porTipo,
      porStatus,
      porPlataforma,
      distribuicaoNotas,
      evolucaoMensal,
      assistidosPorAno,
      porAnoLancamento,
      comparativoNotasPorTipo,
      resumoPorTipo,
      ultimosPorStatus,
      topAvaliados: this.topGeral(4),
      topPorTipo,
      emAndamentoLista: [...assistindoLista].sort((a, b) => b.Progresso - a.Progresso),
      frequentesLista: this.frequentes(4),
      frequentesPorTipo,
      insights: {
        tipoDominante: porTipo.labels[0] ? { nome: porTipo.labels[0], qtd: porTipo.data[0] } : null,
        plataformaLider: porPlataforma.labels[0]
          ? { nome: porPlataforma.labels[0], qtd: porPlataforma.data[0] }
          : null,
        melhorAvaliado,
        decadaFavorita: decadaFavorita ? { nome: decadaFavorita[0], qtd: decadaFavorita[1] } : null
      }
    };
  }
}