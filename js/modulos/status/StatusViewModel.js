import api from "../../servicos/metodoApi.js";
import Status from "../status/statusModel.js";
import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

export class StatusViewModel {
  constructor(endpoint = "status") {
    this.endpoint = endpoint;
    this.status = [];
  }

  async obterStatus(tipo) {
    const statusData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(statusData)) {
      this.status = [];
      return this.status;
    }

    this.status = statusData
      .filter((estado) => !tipo || estado.tipo === tipo)
      .map((estado) => new Status(
        estado.id,
        estado.descricao,
        estado.tipo,
        estado.cor ?? estado.Cor ?? COR_PADRAO,
        estado.icone ?? estado.Icone ?? ICONE_PADRAO
      ));

    return this.status;
  }

  async obterStatusPorID(statusID) {
    const status = await api.buscarDadosPorId(statusID, this.endpoint);
    if (!status || !status.id) return null;

    return new Status(
      status.id,
      status.descricao,
      status.tipo,
      status.cor ?? status.Cor ?? COR_PADRAO,
      status.icone ?? status.Icone ?? ICONE_PADRAO
    );
  }

  async salvarStatus(status) {
    const tipo = status.Tipo ?? status.tipo ?? "Geral";
    const payload = {
      id: status.id || undefined,
      descricao: String(status.descricao ?? status.Descricao ?? "").trim(),
      tipo,
      cor: normalizarCor(status.cor ?? status.Cor ?? COR_PADRAO),
      icone: normalizarIcone(status.icone ?? status.Icone ?? ICONE_PADRAO)
    };

    if (status.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterStatus(tipo);
  }

  async excluirStatus(id, tipo) {
    await api.excluirDados(id, this.endpoint);
    return this.obterStatus(tipo);
  }
}