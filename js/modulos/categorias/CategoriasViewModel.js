import api from "../../servicos/metodoApi.js";
import Categoria from "../categorias/categoriasModel.js";

export class CategoriaViewModel {
  constructor(endpoint = "categorias") {
    this.endpoint = endpoint;
    this.categorias = [];
  }

  async obterCategoria(tipo) {
    const categoriaData = await api.buscarDados(this.endpoint);
    if (!Array.isArray(categoriaData)) {
      this.categorias = [];
      return this.categorias;
    }

    this.categorias = categoriaData
      .filter((categoria) => !tipo || categoria.tipo === tipo)
      .map((categoria) => new Categoria(
        categoria.id,
        categoria.descricao,
        categoria.tipo
      ));

    return this.categorias;
  }

  async obterCategoriaPorID(categoriaID) {
    const categoria = await api.buscarDadosPorId(categoriaID, this.endpoint);
    if (!categoria || !categoria.id) return null;

    return new Categoria(
      categoria.id,
      categoria.descricao,
      categoria.tipo
    );
  }

  async salvarCategoria(categoria) {
    const tipo = categoria.Tipo ?? categoria.tipo;
    const payload = {
      id: categoria.id || undefined,
      descricao: String(categoria.descricao ?? categoria.Descricao ?? "").trim(),
      tipo
    };

    if (categoria.id) {
      await api.atualizarDados(payload, this.endpoint);
    } else {
      delete payload.id;
      await api.salvarDados(payload, this.endpoint);
    }
    return this.obterCategoria(tipo);
  }

  async excluirCategoria(id, tipo) {
    await api.excluirDados(id, this.endpoint);
    return this.obterCategoria(tipo);
  }
}