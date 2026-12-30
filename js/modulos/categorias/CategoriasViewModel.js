import api from "../../servicos/metodoApi.js";
import Categoria from "../categorias/categoriasModel.js";
import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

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
        categoria.tipo,
        categoria.cor ?? categoria.Cor ?? COR_PADRAO,
        categoria.icone ?? categoria.Icone ?? ICONE_PADRAO
      ));

    return this.categorias;
  }

  async obterCategoriaPorID(categoriaID) {
    const categoria = await api.buscarDadosPorId(categoriaID, this.endpoint);
    if (!categoria || !categoria.id) return null;

    return new Categoria(
      categoria.id,
      categoria.descricao,
      categoria.tipo,
      categoria.cor ?? categoria.Cor ?? COR_PADRAO,
      categoria.icone ?? categoria.Icone ?? ICONE_PADRAO
    );
  }

  async salvarCategoria(categoria) {
    const tipo = categoria.Tipo ?? categoria.tipo;
    const payload = {
      id: categoria.id || undefined,
      descricao: String(categoria.descricao ?? categoria.Descricao ?? "").trim(),
      tipo,
      cor: normalizarCor(categoria.cor ?? categoria.Cor ?? COR_PADRAO),
      icone: normalizarIcone(categoria.icone ?? categoria.Icone ?? ICONE_PADRAO)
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