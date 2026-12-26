import utils from "../../Utils/utils.js";
import { calcularIdadeNoAno, ehAniversarioNoDia, obterNomeCompleto } from "../contatos/contatosUI.js";

export class NesteDiaViewModel {
  constructor({ agenda = [], catalogo = [], cursos = [], contatos = [] } = {}) {
    this.agenda = agenda;
    this.catalogo = catalogo;
    this.cursos = cursos;
    this.contatos = contatos;
  }

  extrairDataLocal(valor) {
    if (!valor) return null;

    if (typeof valor === "string") {
      const matchISO = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (matchISO) {
        return new Date(Number(matchISO[1]), Number(matchISO[2]) - 1, Number(matchISO[3]));
      }

      const matchBR = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
      if (matchBR) {
        return new Date(Number(matchBR[3]), Number(matchBR[2]) - 1, Number(matchBR[1]));
      }
    }

    const data = valor instanceof Date ? valor : new Date(valor);
    if (isNaN(data.getTime())) return null;

    return new Date(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate());
  }

  ehDiaEquivalente(dataItem, dataReferencia = new Date()) {
    if (!dataItem) return false;

    const hoje = new Date(
      dataReferencia.getFullYear(),
      dataReferencia.getMonth(),
      dataReferencia.getDate()
    );

    if (dataItem.getTime() >= hoje.getTime()) return false;

    return dataItem.getDate() === hoje.getDate();
  }

  formatarTempoDecorrido(dataItem, dataReferencia = new Date()) {
    const hoje = new Date(
      dataReferencia.getFullYear(),
      dataReferencia.getMonth(),
      dataReferencia.getDate()
    );
    const diffDias = Math.floor((hoje - dataItem) / (1000 * 60 * 60 * 24));

    if (diffDias <= 0) {
      return "Hoje";
    }

    // Reaproveita a nomenclatura padrão do projeto ("Há X dias", "Há X meses", "Há X anos")
    const anos = Math.floor(diffDias / 365);
    const meses = Math.floor((diffDias % 365) / 30);

    if (anos >= 1) {
      return `Há ${anos} ${anos === 1 ? "ano" : "anos"}`;
    }
    if (meses >= 1) {
      return `Há ${meses} ${meses === 1 ? "mês" : "meses"}`;
    }
    return `Há ${diffDias} ${diffDias === 1 ? "dia" : "dias"}`;
  }

  obterLembrancas(dataReferencia = new Date()) {
    const hoje = new Date(
      dataReferencia.getFullYear(),
      dataReferencia.getMonth(),
      dataReferencia.getDate()
    );
    const lembrancas = [];

    // Agenda (referência: campo Data)
    this.agenda.forEach((item) => {
      const dataItem = this.extrairDataLocal(item.Data);
      if (!this.ehDiaEquivalente(dataItem, hoje)) return;

      lembrancas.push({
        modulo: "Agenda",
        icone: "bi-calendar-event",
        titulo: item.Titulo || "Compromisso",
        imagem: utils.renderMiniatura(item.Capa) || "",
        status: null,
        plataforma: null,
        data: dataItem,
        mesmoMes: dataItem.getMonth() === hoje.getMonth(),
        tempoDecorrido: this.formatarTempoDecorrido(dataItem, hoje)
      });
    });

    // Exibe itens do catálogo assistido na data
    this.catalogo.forEach((item) => {
      const dataItem = this.extrairDataLocal(item.Inicio);
      if (!this.ehDiaEquivalente(dataItem, hoje)) return;

      const imagem =
        utils.renderMiniatura(item.Poster_Path) || utils.renderMiniatura(item.Capa) || "";

      lembrancas.push({
        modulo: "Catálogo",
        icone: "bi-tv",
        titulo: item.Titulo || "Título",
        imagem,
        status: item.Status?.descricao || "",
        plataforma: item.Plataforma?.descricao || "",
        data: dataItem,
        mesmoMes: dataItem.getMonth() === hoje.getMonth(),
        tempoDecorrido: this.formatarTempoDecorrido(dataItem, hoje)
      });
    });

    // Estudo / Cursos (referência: campo Comprado)
    this.cursos.forEach((item) => {
      const dataItem = this.extrairDataLocal(item.Comprado);
      if (!this.ehDiaEquivalente(dataItem, hoje)) return;

      lembrancas.push({
        modulo: "Estudo",
        icone: "bi-backpack2",
        titulo: item.Descricao || "Curso",
        imagem: utils.renderMiniatura(item.Capa) || "",
        status: item.Status?.descricao || "",
        plataforma: null,
        data: dataItem,
        mesmoMes: dataItem.getMonth() === hoje.getMonth(),
        tempoDecorrido: this.formatarTempoDecorrido(dataItem, hoje)
      });
    });

    // Aniversários de contatos (recorrentes todo ano)
    this.contatos.forEach((contato) => {
      if (!contato.dataNascimento) return;
      if (!ehAniversarioNoDia(contato.dataNascimento, hoje.getDate(), hoje.getMonth(), hoje.getFullYear())) {
        return;
      }

      const idade = calcularIdadeNoAno(contato.dataNascimento, hoje.getFullYear());
      const dataItem = this.extrairDataLocal(contato.dataNascimento);

      lembrancas.push({
        modulo: "Aniversário",
        icone: "bi-cake2-fill",
        titulo: obterNomeCompleto(contato),
        imagem: utils.renderMiniatura(contato.foto) || "",
        status: idade !== null ? `${idade} anos hoje` : "Hoje",
        plataforma: contato.grupo || null,
        data: dataItem || hoje,
        mesmoMes: true,
        tempoDecorrido: idade !== null ? `${idade} ${idade === 1 ? "ano" : "anos"}` : "Hoje"
      });
    });

    // Prioriza aniversários (mesmo dia e mês em anos anteriores), depois mais recentes
    return lembrancas.sort((a, b) => {
      if (a.modulo === "Aniversário" && b.modulo !== "Aniversário") return -1;
      if (b.modulo === "Aniversário" && a.modulo !== "Aniversário") return 1;
      if (a.mesmoMes !== b.mesmoMes) return a.mesmoMes ? -1 : 1;
      return b.data.getTime() - a.data.getTime();
    });
  }
}