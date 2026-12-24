import api from "../../servicos/metodoApi.js";
import utils from "../../Utils/utils.js"
import Agenda from "../agenda/agendaModel.js";
import { CategoriaViewModel } from "../categorias/CategoriasViewModel.js";
 
export class AgendaViewModel {
  constructor(endpoint = "agenda") {
    this.endpoint = endpoint;
    this.agenda = [];    
  }

  async obterAgenda() {
    const agendaData = await api.buscarDados(this.endpoint);
   
    this.agenda = agendaData.map((compromisso) => {
      
        const compromissos = new Agenda(
          compromisso.id,
          compromisso.titulo,
          {
            id: compromisso.statusId,
            descricao: compromisso.Status.descricao
          },
          {
            id: compromisso.categoriaId,
            descricao: compromisso.Categoria.descricao
          },
          {
            id: compromisso.tipoId,
            descricao: compromisso.Tipo.descricao
          },
          compromisso.data,
          compromisso.recorrente,
          compromisso.periodicidade,
          compromisso.capa ?? compromisso.Capa ?? null,
          compromisso.Contatos ?? [],
          compromisso.contatosIds ?? []
        );             
        return compromissos;        
    })     
    return this.agenda;
  };

  async obterAgendaPorID(agendaID) {
      const compromisso = await api.buscarDadosPorId(agendaID,this.endpoint);
    if (!compromisso) return null;

    const agenda = new Agenda(
         compromisso.id,
          compromisso.titulo,
          {
            id: compromisso.statusId,
            descricao: compromisso.Status.descricao
          },
          {
            id: compromisso.categoriaId,
            descricao: compromisso.Categoria.descricao
          },
          {
            id: compromisso.tipoId,
            descricao: compromisso.Tipo.descricao
          },
          compromisso.data,
          compromisso.recorrente,
          compromisso.periodicidade,
          compromisso.capa ?? compromisso.Capa ?? null,
          compromisso.Contatos ?? [],
          compromisso.contatosIds ?? []
        );                   
      return agenda
  };

  async salvarAgenda(compromisso) {
    const payload = {
      ...compromisso
    };

    if (compromisso.id) {      
      await api.atualizarDados(payload, this.endpoint);
    } else {
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterAgenda();
  }

  async excluirAgenda(id) {
    await api.excluirDados(id, this.endpoint);
    return this.obterAgenda();
  }

  filtrarAgenda (){
    return [...this.agenda]
      .filter(compromisso => {
      const dataCompromisso = new Date(compromisso.Data);
      return dataCompromisso > new Date(); 
    })   
  } 

  filtrarProximosCompromissos(qtd = 13) {
    return [...this.agenda]
      .filter(compromisso => {
        const dataCompromisso = new Date(compromisso.Data);
        return dataCompromisso > new Date(); 
      })
      .sort((a, b) => new Date(a.Data) - new Date(b.Data))
      .slice(0, qtd);
  };

  async compromissosporCategoria() {
      const categoriaVM = new CategoriaViewModel();
      const categorias = await categoriaVM.obterCategoria('Agenda');
      const categoriasArray = categorias.map(c => c.Descricao);
      await this.obterAgenda();
      
      const valores = categoriasArray.map(categoria =>
          this.agenda
              .filter(t => t.Categoria.descricao === categoria).length
      );

      return {
          labels: categoriasArray,
          data: valores
      };
  };
  
  obterCompetenciaLocal(data = new Date()) {
    const ano = data.getFullYear();
    const mes = data.getMonth(); // 0..11
    const chave = `${ano}-${String(mes + 1).padStart(2, '0')}`;
    return { ano, mes, chave };
  }

  extrairPartesData(valor) {
    if (!valor) return null;

    if (typeof valor === 'string') {
      const match = valor.match(
        /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/
      );
      if (match) {
        return {
          ano: Number(match[1]),
          mes: Number(match[2]) - 1, // 0..11
          dia: Number(match[3]),
          hora: Number(match[4] ?? 0),
          minuto: Number(match[5] ?? 0),
          segundo: Number(match[6] ?? 0)
        };
      }
    }

    const data = new Date(valor);
    if (isNaN(data.getTime())) return null;

    return {
      ano: data.getUTCFullYear(),
      mes: data.getUTCMonth(),
      dia: data.getUTCDate(),
      hora: data.getUTCHours(),
      minuto: data.getUTCMinutes(),
      segundo: data.getUTCSeconds()
    };
  }

  ultimoDiaDoMes(ano, mes) {
    return new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  }

  montarDataISO({ ano, mes, dia, hora = 0, minuto = 0, segundo = 0 }) {
    const p = (n) => String(n).padStart(2, '0');
    return `${ano}-${p(mes + 1)}-${p(dia)}T${p(hora)}:${p(minuto)}:${p(segundo)}.000Z`;
  }

  calcularDataRecorrencia(dataOriginal, periodicidade, dataReferencia = new Date()) {
    const partes = this.extrairPartesData(dataOriginal);
    if (!partes) return null;

    const tipoRecorrencia = String(periodicidade || '').trim().toLowerCase();
    const { ano: anoAtual, mes: mesAtual } = this.obterCompetenciaLocal(dataReferencia);

    if (tipoRecorrencia === 'mensal') {
      const estaAnteriorAoMesAtual =
        partes.ano < anoAtual || (partes.ano === anoAtual && partes.mes < mesAtual);

      if (!estaAnteriorAoMesAtual) return null;

      // Mantém o dia original (com limite apenas se o mês alvo tiver menos dias, ex.: 31 -> 28/29 em fevereiro)
      const diaAjustado = Math.min(partes.dia, this.ultimoDiaDoMes(anoAtual, mesAtual));
      return this.montarDataISO({
        ...partes,
        ano: anoAtual,
        mes: mesAtual,
        dia: diaAjustado
      });
    }

    if (tipoRecorrencia === 'anual') {
      if (partes.ano >= anoAtual) return null;

      // Mantém mês e dia originais, atualizando apenas o ano (com limite para 29/02 em anos não bissextos)
      const diaAjustado = Math.min(partes.dia, this.ultimoDiaDoMes(anoAtual, partes.mes));
      return this.montarDataISO({
        ...partes,
        ano: anoAtual,
        dia: diaAjustado
      });
    }

    if (tipoRecorrencia === 'semanal') {
      const estaAnteriorAoMesAtual =
        partes.ano < anoAtual || (partes.ano === anoAtual && partes.mes < mesAtual);

      if (!estaAnteriorAoMesAtual) return null;

      // Avança em ciclos de 7 dias até entrar na competência atual, preservando o dia da semana e o horário
      const cursor = new Date(
        Date.UTC(partes.ano, partes.mes, partes.dia, partes.hora, partes.minuto, partes.segundo)
      );

      while (
        cursor.getUTCFullYear() < anoAtual ||
        (cursor.getUTCFullYear() === anoAtual && cursor.getUTCMonth() < mesAtual)
      ) {
        cursor.setUTCDate(cursor.getUTCDate() + 7);
      }

      return this.montarDataISO({
        ano: cursor.getUTCFullYear(),
        mes: cursor.getUTCMonth(),
        dia: cursor.getUTCDate(),
        hora: cursor.getUTCHours(),
        minuto: cursor.getUTCMinutes(),
        segundo: cursor.getUTCSeconds()
      });
    }

    return null;
  }

  async gerarRecorrenciasAgenda(dataReferencia = new Date(), { forcar = false } = {}) {
    const CHAVE_ULTIMA_EXECUCAO = 'agenda_recorrencia_ultima_execucao';
    const competenciaAtual = this.obterCompetenciaLocal(dataReferencia);

    if (!forcar) {
      const ultimaExecucao = localStorage.getItem(CHAVE_ULTIMA_EXECUCAO);
      if (ultimaExecucao === competenciaAtual.chave) {
        return { executada: false, competencia: competenciaAtual.chave, atualizados: 0 };
      }
    }

    const compromissos = await this.obterAgenda();
    const recorrentes = compromissos.filter((item) => Boolean(item.Recorrente));
    let atualizados = 0;

    for (const compromisso of recorrentes) {
      const novaDataISO = this.calcularDataRecorrencia(
        compromisso.Data,
        compromisso.Periodicidade,
        dataReferencia
      );

      if (!novaDataISO) continue;

      const novaDataDia = novaDataISO.slice(0, 10);
      const jaExisteMesmoCompromisso = compromissos.some((outro) => {
        if (String(outro.id) === String(compromisso.id)) return false;
        const outroPartes = this.extrairPartesData(outro.Data);
        if (!outroPartes) return false;
        const outroDia = this.montarDataISO(outroPartes).slice(0, 10);
        return (
          outroDia === novaDataDia &&
          String(outro.Titulo || '').trim().toLowerCase() ===
            String(compromisso.Titulo || '').trim().toLowerCase()
        );
      });

      if (jaExisteMesmoCompromisso) continue;

      const payload = {
        id: compromisso.id,
        titulo: compromisso.Titulo,
        data: novaDataISO,
        statusId: compromisso.Status?.id ?? compromisso.Status,
        categoriaId: compromisso.Categoria?.id ?? compromisso.Categoria,
        tipoId: compromisso.Tipo?.id ?? compromisso.Tipo,
        recorrente: true,
        periodicidade: compromisso.Periodicidade,
        contatosIds: compromisso.ContatosIds ?? []
      };

      await api.atualizarDados(payload, this.endpoint);
      compromisso.Data = novaDataISO;
      atualizados++;
    }

    localStorage.setItem(CHAVE_ULTIMA_EXECUCAO, competenciaAtual.chave);

    if (atualizados > 0) {
      await this.obterAgenda();
    }

    return { executada: true, competencia: competenciaAtual.chave, atualizados };
  };
}