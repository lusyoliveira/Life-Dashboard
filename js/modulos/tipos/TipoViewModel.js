import api from "../../servicos/metodoApi.js";
import Tipo from "../tipos/tipoModel.js";

export class TipoViewModel {
  constructor(endpoint = "tipos") {
    this.endpoint = endpoint;
    this.tipos = [];
  }

  async obterTipos(tipo) {
    const tipoData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(tipoData)) {
      this.tipos = [];
      return this.tipos;
    }

    this.tipos = tipoData
      .filter((umtipo) => !tipo || umtipo.tipo === tipo)
      .map((umtipo) => new Tipo(
        umtipo.id,
        umtipo.descricao,
        umtipo.tipo
      ));

    return this.tipos;
  }

  async obterTipoPorID(tipoID) {
    const tipo = await api.buscarDadosPorId(tipoID, this.endpoint);
    if (!tipo || !tipo.id) return null;

    return new Tipo(
      tipo.id,
      tipo.descricao,
      tipo.tipo
    );
  }

  async salvarTipo(tipo) {
    const tipoGrupo = tipo.Tipo ?? tipo.tipo ?? "Agenda";
    const payload = {
      id: tipo.id || undefined,
      descricao: String(tipo.descricao ?? tipo.Descricao ?? "").trim(),
      tipo: tipoGrupo
    };

    if (tipo.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterTipos(tipoGrupo);
  }

  async excluirTipo(id, tipo) {
    await api.excluirDados(id, this.endpoint);
    return this.obterTipos(tipo);
  }
}