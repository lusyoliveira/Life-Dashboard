import api from "../../servicos/metodoApi.js";
import Area from "../areas/areasModel.js";

export class AreaViewModel {
  constructor(endpoint = "areas") {
    this.endpoint = endpoint;
    this.areas = [];
  }

  async obterArea() {
    const areaData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(areaData)) {
      this.areas = [];
      return this.areas;
    }

    this.areas = areaData.map((area) => new Area(area.id, area.descricao));
    return this.areas;
  }

  async obterAreaPorID(areaID) {
    const area = await api.buscarDadosPorId(areaID, this.endpoint);
    if (!area || !area.id) return null;
    return new Area(area.id, area.descricao);
  }

  async salvarArea(area) {
    const payload = {
      id: area.id || undefined,
      descricao: String(area.descricao ?? area.Descricao ?? "").trim()
    };

    if (area.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterArea();
  }

  async excluirArea(id) {
    await api.excluirDados(id, this.endpoint);
    return this.obterArea();
  }
}