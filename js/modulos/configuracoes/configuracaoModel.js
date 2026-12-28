export default class Configuracao {
    id
    ativaMAL 
    ativaOutlook
    chaveOutlook
    ativaGoogle 
    chaveGoogle
    cidade
    latitude
    longitude 
    ativaClima
    atualizaClima
    ultimaAtualizacaoClima
    dataContagem
    descricaoContagem
    ativaTMDB
    chaveTMDB
    salvarImagemCatalogo
    corSol
    corPlanetaHora
    corPlanetaMinuto
    corPlanetaSegundo
    chaveMAL
    usuarioMAL
    ultimaSincronizacaoMAL
    primeiraSincronizacaoMALConcluida
    usuarioId

    constructor(_id, ativMAL, ativaOutlook, chaveOutlook, ativaGoogle, chaveGoogle, cidade, latitude = 0, longitude = 0, ativaClima, atualizaClima = 0, dataContagem = new Date(), descricaoContagem, ativaTMDB, chaveTMDB, salvarImagemCatalogo, corSol = '#e0e025', corPlanetaHora = '#1d52a8', corPlanetaMinuto = '#f97316', corPlanetaSegundo = '#808080', ultimaAtualizacaoClima = null, chaveMAL = '', usuarioMAL = '', ultimaSincronizacaoMAL = null, primeiraSincronizacaoMALConcluida = false, usuarioId = null) {
        this.id = _id
        this.ativaMAL = ativMAL
        this.ativaOutlook = ativaOutlook
        this.chaveOutlook = chaveOutlook
        this.ativaGoogle = ativaGoogle
        this.chaveGoogle = chaveGoogle
        this.cidade = cidade
        this.latitude = latitude ?? 0
        this.longitude = longitude ?? 0
        this.ativaClima = ativaClima
        this.atualizaClima = atualizaClima ?? 0
        this.ultimaAtualizacaoClima = ultimaAtualizacaoClima || null
        this.dataContagem = dataContagem ? new Date(dataContagem) : new Date()
        this.descricaoContagem = descricaoContagem
        this.ativaTMDB = ativaTMDB
        this.chaveTMDB = chaveTMDB
        this.salvarImagemCatalogo = salvarImagemCatalogo
        this.corSol = corSol || '#e0e025'
        this.corPlanetaHora = corPlanetaHora || '#1d52a8'
        this.corPlanetaMinuto = corPlanetaMinuto || '#f97316'
        this.corPlanetaSegundo = corPlanetaSegundo || '#808080'
        this.chaveMAL = typeof chaveMAL === 'string' ? chaveMAL.trim() : ''
        this.usuarioMAL = typeof usuarioMAL === 'string' ? usuarioMAL.trim() : ''
        this.ultimaSincronizacaoMAL = ultimaSincronizacaoMAL || null
        this.primeiraSincronizacaoMALConcluida = Boolean(primeiraSincronizacaoMALConcluida)
        this.usuarioId = usuarioId ?? null
    }
}