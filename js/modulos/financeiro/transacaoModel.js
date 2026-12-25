export default class Transacao {
    id
    Descricao
    Data
    Categoria
    ContaDestino
    ContaOrigem
    Valor
    ParcelaInicio
    Parcelamento
    Tipo
    Recorrente
    Periodicidade
    RecorrenciaInicio
    RecorrenciaFim
    UltimaGeracao
    RecorrenciaId
    Pago

    constructor(
        id,
        descricao,
        data,
        categoria,
        contaDestino,
        contaOrigem,
        valor,
        parcelaInicio,
        parcelamento = false,
        tipo,
        recorrente = false,
        periodicidade = null,
        recorrenciaInicio = null,
        recorrenciaFim = null,
        ultimaGeracao = null,
        recorrenciaId = null,
        pago = true
    ) {
        this.id = id;
        this.Descricao = descricao;
        this.Data = data;
        this.Categoria = categoria || null;
        this.ContaDestino = contaDestino || null;
        this.ContaOrigem = contaOrigem || null;
        this.Valor = Number(valor) || 0;
        this.ParcelaInicio = parcelaInicio ? Number(parcelaInicio) : null;
        this.Parcelamento = Boolean(parcelamento);
        this.Tipo = tipo;
        this.Recorrente = Boolean(recorrente);
        this.Periodicidade = periodicidade || null;
        this.RecorrenciaInicio = recorrenciaInicio || null;
        this.RecorrenciaFim = recorrenciaFim || null;
        this.UltimaGeracao = ultimaGeracao || null;
        this.RecorrenciaId = recorrenciaId ?? null;
        this.Pago = pago !== false;
    }
}