export default class Agenda {
    id;
    Titulo;
    Status;
    Categoria;
    Tipo;
    Grupo;
    Data;
    Recorrente;
    Periodicidade;
    Capa;
    Contatos;
    ContatosIds;
    Local;
    Descricao;

    constructor(
        id,
        titulo,
        status,
        categoria,
        tipo,
        data,
        recorrente,
        periodicidade,
        capa = null,
        contatos = [],
        contatosIds = [],
        local = "",
        descricao = "",
        grupo = null
    ) {
        this.id = id;
        this.Titulo = titulo ?? "";
        this.Status = status ?? { id: null, descricao: "Desconhecido", cor: "#1d52a8", icone: "bi-folder2" };
        this.Categoria = categoria ?? { id: null, descricao: "Desconhecida", cor: "#1d52a8", icone: "bi-folder2" };
        this.Tipo = tipo ?? { id: null, descricao: "Desconhecido", cor: "#1d52a8", icone: "bi-folder2" };
        this.Grupo = grupo ?? null;
        this.Data = data;
        this.Recorrente = Boolean(recorrente);
        this.Periodicidade = this.Recorrente && periodicidade ? periodicidade : null;
        this.Capa = capa ?? null;
        this.Local = typeof local === "string" ? local : "";
        this.Descricao = typeof descricao === "string" ? descricao : "";

        if (Array.isArray(contatos)) {
            this.Contatos = contatos;
        } else if (contatos && typeof contatos === "object") {
            this.Contatos = [contatos];
        } else {
            this.Contatos = [];
        }

        if (Array.isArray(contatosIds)) {
            this.ContatosIds = contatosIds;
        } else if (contatosIds !== null && contatosIds !== undefined && contatosIds !== "") {
            this.ContatosIds = [contatosIds];
        } else {
            this.ContatosIds = this.Contatos
                .map((c) => c.id)
                .filter((cid) => cid !== undefined && cid !== null);
        }
    }
}