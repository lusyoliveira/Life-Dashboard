import Temporada from "./temporadaModel.js";

function parseDataSegura(valor) {
    if (!valor) return null;
    if (valor instanceof Date) {
        return Number.isNaN(valor.getTime()) ? null : valor;
    }
    const texto = String(valor).trim();
    if (!texto || texto.toLowerCase() === "n/a") return null;
    const matchISO = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (matchISO) {
        return new Date(Number(matchISO[1]), Number(matchISO[2]) - 1, Number(matchISO[3]), 12, 0, 0);
    }
    const data = new Date(texto);
    return Number.isNaN(data.getTime()) ? null : data;
}

export default class Catalogo {
    id;
    Titulo;
    Capa;
    Tipo;
    Status;
    Plataforma;
    Inicio;
    Fim;
    Episodios;
    Assistidos;
    Temporadas;
    Score;
    Vezes;
    Adicao;
    IdTMDB;
    IdMAL;
    Original_Name;
    Overview;
    Poster_Path;
    Popularity;
    First_Air_Date;
    Year;
    Vote_Average;
    listaTemporadas;

    constructor(
        id,
        Titulo = "",
        Capa = "",
        Tipo = null,
        Status = null,
        Plataforma = null,
        Inicio = null,
        Fim = null,
        Episodios = 0,
        Assistidos = 0,
        Temporadas = 0,
        Score = 0,
        Vezes = 0,
        Adicao = new Date(),
        IdTMDB = "",
        Original_Name = "",
        Overview = "",
        Poster_Path = "",
        Popularity = 0,
        First_Air_Date = null,
        Year = null,
        Vote_Average = 0,
        listaTemporadas = [],
        IdMAL = ""
    ) {
        this.id = id;
        this.Titulo = String(Titulo || "").trim();
        this.Capa = typeof Capa === "string" ? Capa.trim() : "";
        this.Tipo = Tipo && typeof Tipo === "object"
            ? { id: Tipo.id ?? null, descricao: Tipo.descricao ?? "Desconhecido" }
            : (Tipo ?? { id: null, descricao: "Desconhecido" });
        this.Status = Status && typeof Status === "object"
            ? { id: Status.id ?? null, descricao: Status.descricao ?? "Desconhecido" }
            : (Status ?? { id: null, descricao: "Desconhecido" });
        this.Plataforma = Plataforma && typeof Plataforma === "object"
            ? { id: Plataforma.id ?? null, descricao: Plataforma.descricao ?? "Desconhecida" }
            : (Plataforma ?? { id: null, descricao: "Desconhecida" });
        this.Inicio = parseDataSegura(Inicio);
        this.Fim = parseDataSegura(Fim);
        this.Episodios = Math.max(0, Math.round(Number(Episodios) || 0));
        this.Assistidos = Math.max(0, Math.round(Number(Assistidos) || 0));
        this.Temporadas = Math.max(0, Math.round(Number(Temporadas) || 0));
        this.Score = Math.min(10, Math.max(0, Number(Score) || 0));
        this.Vezes = Math.max(0, Math.round(Number(Vezes) || 0));
        this.Adicao = parseDataSegura(Adicao) || new Date();
        this.IdTMDB = IdTMDB !== null && IdTMDB !== undefined ? String(IdTMDB).trim() : "";
        const idMalStr = IdMAL !== null && IdMAL !== undefined ? String(IdMAL).trim() : "";
        this.IdMAL = /^\d+$/.test(idMalStr) ? idMalStr : "";
        this.Original_Name = String(Original_Name || "").trim();
        this.Overview = String(Overview || "").trim();
        this.Poster_Path = typeof Poster_Path === "string" && Poster_Path.trim()
            ? Poster_Path.trim()
            : this.Capa;
        this.Popularity = Math.max(0, Number(Popularity) || 0);
        this.First_Air_Date = First_Air_Date || null;
        const anoNum = Number(Year);
        this.Year = Number.isFinite(anoNum) && anoNum >= 1880 && anoNum <= 2100 ? Math.round(anoNum) : null;
        this.Vote_Average = Math.min(10, Math.max(0, Number(Vote_Average) || 0));
        this.listaTemporadas = (Array.isArray(listaTemporadas) ? listaTemporadas : []).map(
            (temp) =>
                new Temporada(
                    temp.id,
                    temp.tituloId,
                    temp.id_tmdb_temporada,
                    temp.numero_temporada,
                    temp.nome_temporada,
                    temp.sinopse,
                    temp.estreia,
                    temp.poster,
                    temp.votos,
                    temp.quantidade_episodios,
                    temp.listaEpisodios
                )
        );
    }

    get Dias() {
        if (!this.Inicio || Number.isNaN(this.Inicio.getTime())) {
            return 0;
        }

        const dataFimBruta = this.Fim && !Number.isNaN(this.Fim.getTime())
            ? this.Fim
            : new Date();

        const inicio = new Date(this.Inicio.getFullYear(), this.Inicio.getMonth(), this.Inicio.getDate());
        const fim = new Date(dataFimBruta.getFullYear(), dataFimBruta.getMonth(), dataFimBruta.getDate());

        const diffMs = fim - inicio;
        if (diffMs < 0) return 0;
        if (diffMs === 0) return 1;

        return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
    }

    get Progresso() {
        if (this.Episodios <= 0) return 0;
        const pct = Math.round((this.Assistidos / this.Episodios) * 100);
        return Math.min(100, Math.max(0, pct));
    }

    get ehLeitura() {
        const tipoTexto = String(this.Tipo?.descricao || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        return (
            tipoTexto.includes("manga") ||
            tipoTexto.includes("livro") ||
            tipoTexto.includes("novel") ||
            tipoTexto.includes("book")
        );
    }

    get MinutosEstimadosAssistidos() {
        const tipoTexto = String(this.Tipo?.descricao || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        const multVezes = Math.max(1, this.Vezes || 1);
        if (this.ehLeitura) {
            // Estimativa leve: ~8 min por capítulo de mangá/livro
            return this.Assistidos * 8 * multVezes;
        }
        if (tipoTexto.includes("filme")) {
            const qtd = this.Assistidos > 0 ? 1 : 0;
            return qtd * 110 * multVezes;
        }
        const duracaoEp = tipoTexto.includes("anime") ? 24 : tipoTexto.includes("document") ? 50 : 42;
        return this.Assistidos * duracaoEp * multVezes;
    }
}