import api from "../../servicos/metodoApi.js";
import Plataforma from "../plataformas/plataformasModel.js";
import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

export class PlataformaViewModel {
  constructor(endpoint = "plataformas") {
    this.endpoint = endpoint;
    this.plataformas = [];
  }

  async obterPlataforma(tipo) {
    const plataformaData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(plataformaData)) {
      this.plataformas = [];
      return this.plataformas;
    }

    this.plataformas = plataformaData
      .filter((plataforma) => !tipo || plataforma.tipo === tipo)
      .map((plataforma) => new Plataforma(
        plataforma.id,
        plataforma.descricao,
        plataforma.tipo,
        plataforma.cor ?? plataforma.Cor ?? COR_PADRAO,
        plataforma.icone ?? plataforma.Icone ?? ICONE_PADRAO
      ));

    return this.plataformas;
  }

  async obterPlataformaPorID(plataformaID) {
    const plataforma = await api.buscarDadosPorId(plataformaID, this.endpoint);
    if (!plataforma || !plataforma.id) return null;
    return new Plataforma(
      plataforma.id,
      plataforma.descricao,
      plataforma.tipo,
      plataforma.cor ?? plataforma.Cor ?? COR_PADRAO,
      plataforma.icone ?? plataforma.Icone ?? ICONE_PADRAO
    );
  }

  async salvarPlataforma(plataforma) {
    const tipo = plataforma.Tipo ?? plataforma.tipo ?? "Cursos";
    const payload = {
      id: plataforma.id || undefined,
      descricao: String(plataforma.descricao ?? plataforma.Descricao ?? "").trim(),
      tipo,
      cor: normalizarCor(plataforma.cor ?? plataforma.Cor ?? COR_PADRAO),
      icone: normalizarIcone(plataforma.icone ?? plataforma.Icone ?? ICONE_PADRAO)
    };

    if (plataforma.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterPlataforma(tipo);
  }

  async excluirPlataforma(id, tipo) {
    await api.excluirDados(id, this.endpoint);
    return this.obterPlataforma(tipo);
  }
}