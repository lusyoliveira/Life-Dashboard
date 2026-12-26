export default class Estudo {
    id;
    Capa;
    Plataforma;
    Aulas;
    Assistido;
    Horas;
    Descricao;
    Professor;
    Area;
    Comprado;
    Valor;
    Status;
    Certificado;
    Link;
    Anotacoes;

    constructor(
        _id,
        capa = "",
        plataforma = null,
        aulas = 0,
        assistido = 0,
        horas = 0,
        descricao = "",
        professor = "",
        area = null,
        comprado = null,
        valor = 0,
        status = null,
        certificado = false,
        link = "",
        anotacoes = ""
    ) {
        this.id = _id;
        this.Capa = typeof capa === "string" ? capa : "";
        this.Plataforma = plataforma ?? { id: null, descricao: "Desconhecida" };
        this.Aulas = Math.max(0, Number(aulas) || 0);
        this.Assistido = Math.max(0, Number(assistido) || 0);
        this.Horas = Math.max(0, Number(horas) || 0);
        this.Descricao = descricao ?? "";
        this.Professor = professor ?? "";
        this.Area = area ?? { id: null, descricao: "Desconhecida" };
        this.Comprado = comprado ?? null;
        this.Valor = Math.max(0, Number(valor) || 0);
        this.Status = status ?? { id: null, descricao: "Desconhecido" };
        this.Certificado = Boolean(certificado);
        this.Link = typeof link === "string" ? link : "";
        this.Anotacoes = typeof anotacoes === "string" ? anotacoes : "";
    }

    get Progresso() {
        if (this.Aulas <= 0) return 0;
        const pct = Math.round((this.Assistido / this.Aulas) * 100);
        return Math.min(100, Math.max(0, pct));
    }

    get HorasConcluidas() {
        return Number(((this.Horas * this.Progresso) / 100).toFixed(1));
    }

    get HorasRestantes() {
        return Number(Math.max(0, this.Horas - this.HorasConcluidas).toFixed(1));
    }
}