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


    constructor (id,titulo,status,categoria,tipo,data,recorrente, periodicidade, capa = null) {
        this.id = id
        this.Titulo = titulo           
        this.Status = status  
        this.Categoria = categoria
        this.Tipo = tipo
        this.Data = data        
        this.Recorrente = recorrente ? recorrente : false
        this.Periodicidade = periodicidade ? periodicidade : null
        this.Capa = capa ?? null
    }
}