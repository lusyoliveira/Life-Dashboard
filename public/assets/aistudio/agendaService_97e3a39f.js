import Service from './Services.js';
// import Categoria from "../models/Categoria.js";
// import Status from "../models/Status.js";
// import Tipo from "../models/Tipo.js";
// import Agenda from "../models/Agenda.js";

import { Agenda, Contatos,Categoria,Status,Tipo } from "../models/associacoes.js";
import { Op } from "sequelize";

function extrairContatosIds(data = {}) {
    const bruto =
        data.contatosIds !== undefined
            ? data.contatosIds
            : data.ContatosIds !== undefined
            ? data.ContatosIds
            : data.Contatos;

    if (bruto === undefined) {
        return { enviado: false, ids: [] };
    }

    if (!Array.isArray(bruto)) {
        return { enviado: true, ids: [] };
    }

    const ids = [
        ...new Set(
            bruto
                .map((item) => (typeof item === "object" && item !== null ? item.id : item))
                .map((id) => Number(id))
                .filter((id) => Number.isInteger(id) && id > 0)
        )
    ];

    return { enviado: true, ids };
}

function separarCamposAgenda(data = {}) {
    const {
        contatosIds,
        ContatosIds,
        Contatos,
        Categoria,
        Status,
        Tipo,
        ...dadosAgenda
    } = data;

    return {
        dadosAgenda,
        contatos: extrairContatosIds(data)
    };
}

class AgendaServices extends Service {
    constructor() {
        super(Agenda);
    }

    async buscarporFiltro(parametros) {
        const { titulo, categoria, status, tipo } = parametros;

        let where = {};

        // 🔍 LIKE (substitui regex)
        if (titulo) {
            where.Titulo = {
                [Op.like]: `%${titulo}%`
            };
        }

        // 🔗 Categoria
        if (categoria) {
            const categoriaEncontrada = await Categoria.findOne({
                where: { descricao: categoria }
            });

            if (!categoriaEncontrada) return null;

            where.CategoriaId = categoriaEncontrada.id;
        }

        // 🔗 Status
        if (status) {
            const statusEncontrado = await Status.findOne({
                where: { descricao: status }
            });

            if (!statusEncontrado) return null;

            where.StatusId = statusEncontrado.id;
        }

        // 🔗 Tipo
        if (tipo) {
            const tipoEncontrado = await Tipo.findOne({
                where: { descricao: tipo }
            });

            if (!tipoEncontrado) return null;

            where.TipoId = tipoEncontrado.id;
        }

        return where;
    }
    async validarContatosExistentes(ids = []) {
        if (ids.length === 0) return [];
        const encontrados = await Contatos.findAll({
            where: { id: ids },
            attributes: ["id"]
        });
        return encontrados.map((c) => c.id);
    }

    async criar(data, include = []) {
        const { dadosAgenda, contatos } = separarCamposAgenda(data);
        const novoRegistro = await this.model.create(dadosAgenda);

        if (contatos.enviado && contatos.ids.length > 0) {
            const idsValidos = await this.validarContatosExistentes(contatos.ids);
            await novoRegistro.setContatos(idsValidos);
        }

        return await this.buscarPorId(novoRegistro.id, include);
    }

    async atualizar(id, data, include = []) {
        const registro = await this.model.findByPk(id);
        if (!registro) {
            return null;
        }

        const { dadosAgenda, contatos } = separarCamposAgenda(data);

        // Atualiza os campos do compromisso mesmo se apenas os contatos mudarem
        await registro.update(dadosAgenda);

        if (contatos.enviado) {
            const idsValidos = await this.validarContatosExistentes(contatos.ids);
            await registro.setContatos(idsValidos);
        }

        return await this.buscarPorId(id, include);
    }
}

export default AgendaServices;