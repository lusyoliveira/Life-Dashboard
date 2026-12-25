import Service from "./Services.js";
import { Etiquetas } from "../models/associacoes.js";
import { Op } from "sequelize";

function gerarSlug(texto = "") {
    return String(texto)
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

class EtiquetasServices extends Service {
    constructor() {
        super(Etiquetas);
    }

    async buscarporFiltro(parametros = {}) {
        const { nome, slug, tipo } = parametros;
        let where = {};

        if (nome) {
            where.nome = { [Op.like]: `%${nome}%` };
        }

        if (slug) {
            where.slug = gerarSlug(slug);
        }

        if (tipo) {
            where.tipo = tipo;
        }

        return where;
    }

    async criar(data, include = []) {
        const nome = String(data.nome || "").trim();
        const slug = data.slug ? gerarSlug(data.slug) : gerarSlug(nome);
        const tipo = data.tipo ? String(data.tipo).trim() : "Diario";

        const novoRegistro = await this.model.create({
            nome,
            slug,
            tipo,
            dataCriacao: new Date()
        });

        return await this.buscarPorId(novoRegistro.id, include);
    }

    async atualizar(id, data, include = []) {
        const registro = await this.model.findByPk(id);
        if (!registro) {
            return null;
        }

        const campos = {};
        if (data.nome !== undefined) {
            campos.nome = String(data.nome || "").trim();
            if (data.slug === undefined) {
                campos.slug = gerarSlug(campos.nome);
            }
        }
        if (data.slug !== undefined) {
            campos.slug = gerarSlug(data.slug);
        }
        if (data.tipo !== undefined) {
            campos.tipo = data.tipo ? String(data.tipo).trim() : null;
        }

        await registro.update(campos);

        return await this.buscarPorId(id, include);
    }
}

export default EtiquetasServices;
