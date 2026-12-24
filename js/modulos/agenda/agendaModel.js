export default class Agenda {
    id
    Titulo
    Status
    Categoria
    Tipo
    Data
    Recorrente
    Periodicidade
    Capa
    Contatos
    ContatosIds


    constructor (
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
        contatosIds = []
    ) {
        this.id = id
        this.Titulo = titulo           
        this.Status = status  
        this.Categoria = categoria
        this.Tipo = tipo
        this.Data = data        
        this.Recorrente = recorrente ? recorrente : false
        this.Periodicidade = periodicidade ? periodicidade : null
        this.Capa = capa ?? null
        if (Array.isArray(contatos)) {
            this.Contatos = contatos
        } else if (contatos && typeof contatos === "object") {
            this.Contatos = [contatos]
        } else {
            this.Contatos = []
        }

        if (Array.isArray(contatosIds)) {
            this.ContatosIds = contatosIds
        } else if (contatosIds !== null && contatosIds !== undefined && contatosIds !== "") {
            this.ContatosIds = [contatosIds]
        } else {
            this.ContatosIds = this.Contatos.map((c) => c.id).filter((cid) => cid !== undefined && cid !== null)
        }
    }
}