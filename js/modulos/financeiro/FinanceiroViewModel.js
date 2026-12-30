import api from "../../servicos/metodoApi.js";
import utils from "../../Utils/utils.js";
import Transacao from "../financeiro/transacaoModel.js";

function paraDataISO(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function avancarMesSeguro(dataBase, meses) {
    const anoAlvo = dataBase.getFullYear();
    const mesAlvo = dataBase.getMonth() + meses;
    const diaOriginal = dataBase.getDate();
    const primeiroDia = new Date(anoAlvo, mesAlvo, 1);
    const ultimoDiaMes = new Date(primeiroDia.getFullYear(), primeiroDia.getMonth() + 1, 0).getDate();
    return new Date(primeiroDia.getFullYear(), primeiroDia.getMonth(), Math.min(diaOriginal, ultimoDiaMes));
}

function mapearTransacao(t) {
    return new Transacao(
        t.id,
        t.descricao || "",
        t.data ? String(t.data).slice(0, 10) : "",
        t.Categoria
            ? {
                id: t.categoriaId ?? t.Categoria.id,
                descricao: t.Categoria.descricao || "Sem categoria",
                cor: t.Categoria.cor ?? t.Categoria.Cor ?? null,
                icone: t.Categoria.icone ?? t.Categoria.Icone ?? null
            }
            : null,
        t.ContaDestino
            ? {
                id: t.contaDestinoId ?? t.ContaDestino.id,
                descricao: t.ContaDestino.descricao || "Conta"
            }
            : null,
        t.ContaOrigem
            ? {
                id: t.contaOrigemId ?? t.ContaOrigem.id,
                descricao: t.ContaOrigem.descricao || "Conta"
            }
            : null,
        Number(t.valor) || 0,
        t.parcelaInicio ?? null,
        Boolean(t.parcelamento),
        t.tipo || "D",
        Boolean(t.recorrente),
        t.periodicidade || null,
        t.recorrenciaInicio || null,
        t.recorrenciaFim || null,
        t.ultimaGeracao || t.UltimaGeracao || null,
        t.recorrenciaId ?? t.RecorrenciaId ?? null,
        t.pago !== false
    );
}

export class FinanceiroViewModel {
    constructor(endpoint = "transacoes") {
        this.endpoint = endpoint;
        this.transacoes = [];
    }

    async obterTransacoes() {
        const transacoesData = await api.buscarDados(this.endpoint);
        if (!Array.isArray(transacoesData)) {
            this.transacoes = [];
            return this.transacoes;
        }
        this.transacoes = transacoesData.map(mapearTransacao);
        return this.transacoes;
    }

    async obterTransacaoPorID(id) {
        const transacao = await api.buscarDadosPorId(id, this.endpoint);
        if (!transacao || !transacao.id) return null;
        return mapearTransacao(transacao);
    }

    montarPayload(dados) {
        const extrairId = (ref) => {
            if (ref === null || ref === undefined || ref === "") return null;
            return typeof ref === "object" ? (ref.id ?? null) : ref;
        };

        const tipo = String(dados.Tipo || dados.tipo || "D").toUpperCase();
        const valorAbs = Math.abs(utils.parseValorMonetario(dados.Valor ?? dados.valor ?? 0));
        let valorFinal = valorAbs;
        if (tipo === "D") valorFinal = -valorAbs;
        if (tipo === "R" || tipo === "T") valorFinal = valorAbs;

        const dataStr = String(dados.Data ?? dados.data ?? paraDataISO(new Date())).slice(0, 10);

        return {
            id: dados.id || undefined,
            descricao: String(dados.Descricao ?? dados.descricao ?? "").trim(),
            data: dataStr,
            categoriaId: tipo === "T" ? null : extrairId(dados.Categoria ?? dados.categoriaId),
            contaOrigemId: extrairId(dados.ContaOrigem ?? dados.contaOrigemId),
            contaDestinoId: tipo === "T" ? extrairId(dados.ContaDestino ?? dados.contaDestinoId) : null,
            valor: Number(valorFinal.toFixed(2)),
            parcelaInicio: dados.Parcelamento ? (Number(dados.ParcelaInicio) || null) : null,
            parcelamento: Boolean(dados.Parcelamento) && tipo !== "T",
            tipo,
            recorrente: Boolean(dados.Recorrente) && !dados.Parcelamento && tipo !== "T",
            periodicidade: dados.Recorrente && !dados.Parcelamento ? (dados.Periodicidade || "Mensal") : null,
            recorrenciaInicio: dados.RecorrenciaInicio ? String(dados.RecorrenciaInicio).slice(0, 10) : null,
            recorrenciaFim: dados.RecorrenciaFim ? String(dados.RecorrenciaFim).slice(0, 10) : null,
            ultimaGeracao: dados.UltimaGeracao ? String(dados.UltimaGeracao).slice(0, 10) : null,
            recorrenciaId: dados.RecorrenciaId ?? null,
            pago: dados.Pago !== false
        };
    }

    async salvarTransacao(transacao) {
        const payload = this.montarPayload(transacao);

        if (!["R", "D", "T"].includes(payload.tipo)) {
            throw new Error("Tipo de transação inválido.");
        }

        if (payload.tipo === "T" && (!payload.contaDestinoId || String(payload.contaOrigemId) === String(payload.contaDestinoId))) {
            throw new Error("Selecione uma conta de destino diferente da conta de origem.");
        }

        if (payload.id) {
            if (payload.recorrente && !payload.recorrenciaInicio) {
                payload.recorrenciaInicio = payload.data;
                payload.ultimaGeracao = payload.data;
            }
            await api.atualizarDados(payload, this.endpoint);
            return this.obterTransacoes();
        }

        delete payload.id;

        // Parcelamento (apenas na criação de Receita ou Despesa)
        if (payload.parcelamento && payload.parcelaInicio && payload.parcelaInicio > 1) {
            const totalParcelas = payload.parcelaInicio;
            const totalCentavos = Math.round(Math.abs(payload.valor) * 100);
            const parcelaBaseCentavos = Math.floor(totalCentavos / totalParcelas);
            const restoCentavos = totalCentavos - parcelaBaseCentavos * totalParcelas;
            const dataBase = utils.parseDataLocal(payload.data) || new Date();
            const sinal = payload.tipo === "D" ? -1 : 1;

            for (let i = 0; i < totalParcelas; i++) {
                const dataParcela = avancarMesSeguro(dataBase, i);
                const centavos = parcelaBaseCentavos + (i === 0 ? restoCentavos : 0);
                const valorParcela = Number(((sinal * centavos) / 100).toFixed(2));
                const descricaoParcela = `${payload.descricao} (${i + 1}/${totalParcelas})`;

                await api.salvarDados({
                    ...payload,
                    descricao: descricaoParcela,
                    data: paraDataISO(dataParcela),
                    valor: valorParcela,
                    recorrente: false,
                    periodicidade: null,
                    recorrenciaInicio: null,
                    ultimaGeracao: null,
                    pago: i === 0 ? payload.pago : false
                }, this.endpoint);
            }
            return this.obterTransacoes();
        }

        // Recorrência (suporta Receita e Despesa)
        if (payload.recorrente) {
            payload.recorrenciaInicio = payload.data;
            payload.ultimaGeracao = payload.data;
        }

        await api.salvarDados(payload, this.endpoint);
        return this.obterTransacoes();
    }

    async alternarStatusPago(id, pago) {
        const atual = await this.obterTransacaoPorID(id);
        if (!atual) return null;
        await api.atualizarDados({ id: atual.id, pago: Boolean(pago) }, this.endpoint);
        return this.obterTransacoes();
    }

    async excluirTransacoes(id) {
        await api.excluirDados(id, this.endpoint);
        return this.obterTransacoes();
    }

    async gerarRecorrencias() {
        const transacoes = await this.obterTransacoes();
        const recorrentes = transacoes.filter((t) => t.Recorrente && t.Periodicidade);
        if (recorrentes.length === 0) return transacoes;

        const hoje = new Date();
        const fimMesAtual = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
        let houveAlteracao = false;

        for (const t of recorrentes) {
            const baseStr = t.UltimaGeracao || t.RecorrenciaInicio || t.Data;
            const ultimaData = utils.parseDataLocal(baseStr);
            if (!ultimaData) continue;

            const inicio = utils.parseDataLocal(t.RecorrenciaInicio || t.Data);
            if (inicio && hoje < inicio) continue;

            const fim = t.RecorrenciaFim ? utils.parseDataLocal(t.RecorrenciaFim) : null;
            let proxima = utils.calcularProximaData(ultimaData, t.Periodicidade);
            let ultimaAtualizada = null;
            let iteracoes = 0;

            while (proxima <= fimMesAtual && iteracoes < 12) {
                iteracoes++;
                if (fim && proxima > fim) break;

                const dataISO = paraDataISO(proxima);
                const jaExiste = transacoes.some(
                    (x) => String(x.RecorrenciaId) === String(t.id) && x.Data === dataISO
                );

                if (!jaExiste) {
                    const nova = {
                        descricao: t.Descricao,
                        data: dataISO,
                        categoriaId: t.Categoria?.id ?? null,
                        contaOrigemId: t.ContaOrigem?.id ?? null,
                        contaDestinoId: null,
                        valor: t.Valor,
                        tipo: t.Tipo,
                        recorrente: false,
                        periodicidade: null,
                        recorrenciaInicio: null,
                        recorrenciaFim: null,
                        ultimaGeracao: null,
                        recorrenciaId: t.id,
                        pago: proxima <= new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
                    };
                    await api.salvarDados(nova, this.endpoint);
                    transacoes.push(mapearTransacao({ ...nova, id: -iteracoes }));
                    houveAlteracao = true;
                }

                ultimaAtualizada = dataISO;
                const proximaIteracao = utils.calcularProximaData(proxima, t.Periodicidade);
                if (proximaIteracao.getTime() === proxima.getTime()) break;
                proxima = proximaIteracao;
            }

            if (ultimaAtualizada) {
                await api.atualizarDados({ id: t.id, ultimaGeracao: ultimaAtualizada }, this.endpoint);
                houveAlteracao = true;
            }
        }

        return houveAlteracao ? this.obterTransacoes() : transacoes;
    }

    filtrarTransacoesMes(mes, ano, lista = this.transacoes) {
        return (lista || []).filter((transacao) => {
            const data = utils.parseDataLocal(transacao.Data);
            if (!data) return false;
            return data.getMonth() === mes && data.getFullYear() === ano;
        });
    }

    async filtrarTransacoesAVencer(qtd = 6, listaPreCarregada = null) {
        const transacoes = Array.isArray(listaPreCarregada)
            ? listaPreCarregada
            : await this.obterTransacoes();

        const hoje = new Date();
        const hojeZero = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());

        return transacoes
            .filter((t) => t.Tipo === "D" && t.Pago === false)
            .filter((t) => {
                const data = utils.parseDataLocal(t.Data);
                return data && data >= hojeZero;
            })
            .sort((a, b) => a.Data.localeCompare(b.Data))
            .slice(0, qtd);
    }

    calcularTotaisLista(lista = []) {
        let receitas = 0;
        let despesas = 0;
        let transferencias = 0;
        let pendentes = 0;
        let qtdPendentes = 0;

        for (const t of lista) {
            const valorAbs = Math.abs(Number(t.Valor) || 0);
            if (t.Tipo === "R") {
                receitas += valorAbs;
            } else if (t.Tipo === "D") {
                despesas += valorAbs;
                if (t.Pago === false) {
                    pendentes += valorAbs;
                    qtdPendentes++;
                }
            } else if (t.Tipo === "T") {
                transferencias += valorAbs;
            }
        }

        const resultado = receitas - despesas;
        const taxaEconomia = receitas > 0 ? ((resultado / receitas) * 100) : 0;

        return {
            receitas,
            despesas,
            transferencias,
            resultado,
            taxaEconomia,
            pendentes,
            qtdPendentes,
            totalTransacoes: lista.length
        };
    }

    calcularResumoPeriodo(mes, ano, lista = this.transacoes) {
        const atual = this.calcularTotaisLista(this.filtrarTransacoesMes(mes, ano, lista));
        const mesAnt = mes === 0 ? 11 : mes - 1;
        const anoAnt = mes === 0 ? ano - 1 : ano;
        const anterior = this.calcularTotaisLista(this.filtrarTransacoesMes(mesAnt, anoAnt, lista));

        const calcVariacao = (valorAtual, valorAnterior) => {
            if (valorAnterior <= 0) return null;
            return ((valorAtual - valorAnterior) / valorAnterior) * 100;
        };

        return {
            ...atual,
            variacaoReceitas: calcVariacao(atual.receitas, anterior.receitas),
            variacaoDespesas: calcVariacao(atual.despesas, anterior.despesas),
            anterior
        };
    }

    obterEvolucaoMensal(qtdMeses = 6, refMes = new Date().getMonth(), refAno = new Date().getFullYear(), lista = this.transacoes) {
        const labels = [];
        const receitas = [];
        const despesas = [];
        const saldo = [];

        for (let offset = qtdMeses - 1; offset >= 0; offset--) {
            const data = new Date(refAno, refMes - offset, 1);
            const mes = data.getMonth();
            const ano = data.getFullYear();
            const rotuloMes = data.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
            const rotulo = `${rotuloMes.charAt(0).toUpperCase() + rotuloMes.slice(1)}/${String(ano).slice(-2)}`;

            const totais = this.calcularTotaisLista(this.filtrarTransacoesMes(mes, ano, lista));
            labels.push(rotulo);
            receitas.push(Number(totais.receitas.toFixed(2)));
            despesas.push(Number(totais.despesas.toFixed(2)));
            saldo.push(Number(totais.resultado.toFixed(2)));
        }

        return { labels, receitas, despesas, saldo };
    }

    obterDadosPorCategoria(mes, ano, tipo = "D", lista = this.transacoes) {
        const filtradas = this.filtrarTransacoesMes(mes, ano, lista)
            .filter((t) => t.Tipo === tipo);

        const mapa = new Map();
        for (const t of filtradas) {
            const nome = t.Categoria?.descricao || "Sem categoria";
            const valorAbs = Math.abs(Number(t.Valor) || 0);
            const atual = mapa.get(nome) || {
                valor: 0,
                cor: t.Categoria?.cor ?? null,
                icone: t.Categoria?.icone ?? null
            };
            atual.valor += valorAbs;
            mapa.set(nome, atual);
        }

        const ordenados = Array.from(mapa.entries())
            .map(([descricao, info]) => ({
                descricao,
                valor: Number(info.valor.toFixed(2)),
                cor: info.cor,
                icone: info.icone
            }))
            .filter((item) => item.valor > 0)
            .sort((a, b) => b.valor - a.valor);

        const total = ordenados.reduce((acc, item) => acc + item.valor, 0);
        const itens = ordenados.map((item) => ({
            ...item,
            percentual: total > 0 ? (item.valor / total) * 100 : 0
        }));

        return {
            labels: itens.map((i) => i.descricao),
            data: itens.map((i) => i.valor),
            total,
            itens
        };
    }

    obterFluxoDiarioMes(mes, ano, lista = this.transacoes) {
        const ultimoDia = new Date(ano, mes + 1, 0).getDate();
        const saldoPorDia = new Array(ultimoDia).fill(0);
        const doMes = this.filtrarTransacoesMes(mes, ano, lista);

        for (const t of doMes) {
            if (t.Tipo === "T") continue;
            const d = utils.parseDataLocal(t.Data);
            if (!d) continue;
            const idx = d.getDate() - 1;
            if (idx < 0 || idx >= ultimoDia) continue;
            const val = Math.abs(Number(t.Valor) || 0);
            saldoPorDia[idx] += t.Tipo === "R" ? val : -val;
        }

        const labels = [];
        const acumulado = [];
        let soma = 0;

        for (let dia = 1; dia <= ultimoDia; dia++) {
            soma += saldoPorDia[dia - 1];
            labels.push(String(dia).padStart(2, "0"));
            acumulado.push(Number(soma.toFixed(2)));
        }

        return { labels, acumulado, saldoFinal: Number(soma.toFixed(2)) };
    }

    async transacoesporCategoria(mes = null, ano = null) {
        await this.obterTransacoes();
        const hoje = new Date();
        const m = mes ?? hoje.getMonth();
        const a = ano ?? hoje.getFullYear();
        return this.obterDadosPorCategoria(m, a, "D", this.transacoes);
    }

    gerarCSVTransacoes(lista = []) {
        const cabecalho = ["Data", "Descrição", "Tipo", "Categoria", "Conta Origem", "Conta Destino", "Status", "Valor"];
        const tipoNome = { R: "Receita", D: "Despesa", T: "Transferência" };
        const linhas = [cabecalho.join(";")];

        for (const t of lista) {
            const d = utils.parseDataLocal(t.Data);
            const dataBR = d ? d.toLocaleDateString("pt-BR") : "";
            const desc = `"${String(t.Descricao || "").replace(/"/g, '""')}"`;
            const cat = `"${String(t.Categoria?.descricao || "Sem categoria").replace(/"/g, '""')}"`;
            const origem = `"${String(t.ContaOrigem?.descricao || "-").replace(/"/g, '""')}"`;
            const destino = `"${String(t.ContaDestino?.descricao || "-").replace(/"/g, '""')}"`;
            const status = t.Pago === false ? "Pendente" : "Efetivada";
            const valor = (Number(t.Valor) || 0).toFixed(2).replace(".", ",");
            linhas.push([dataBR, desc, tipoNome[t.Tipo] || t.Tipo, cat, origem, destino, status, valor].join(";"));
        }

        return "\uFEFF" + linhas.join("\n");
    }
}