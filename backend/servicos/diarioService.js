import Service from "./Services.js";
import { Diario, Etiquetas } from "../models/associacoes.js";
import { Op, fn, col } from "sequelize";

function gerarSlug(texto = "") {
    return String(texto)
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function gerarResumo(conteudo = "", limite = 220) {
    const limpo = String(conteudo || "").replace(/\s+/g, " ").trim();
    if (limpo.length <= limite) return limpo;
    return `${limpo.slice(0, limite).trimEnd()}...`;
}

function extrairEtiquetas(data = {}) {
    const bruto =
        data.etiquetas !== undefined
            ? data.etiquetas
            : data.Etiquetas !== undefined
            ? data.Etiquetas
            : data.etiquetasIds !== undefined
            ? data.etiquetasIds
            : data.EtiquetasIds;

    if (bruto === undefined) {
        return { enviado: false, ids: [], itens: [] };
    }

    if (!Array.isArray(bruto)) {
        return { enviado: true, ids: [], itens: [] };
    }

    const ids = [];
    const itens = [];
    const idsVistos = new Set();
    const slugsVistos = new Set();

    for (const item of bruto) {
        if (typeof item === "number" || (typeof item === "string" && /^\d+$/.test(item.trim()))) {
            const idNum = Number(item);
            if (Number.isInteger(idNum) && idNum > 0 && !idsVistos.has(idNum)) {
                idsVistos.add(idNum);
                ids.push(idNum);
            }
            continue;
        }

        if (typeof item === "object" && item !== null) {
            if (item.id && Number.isInteger(Number(item.id)) && Number(item.id) > 0 && !item.nome) {
                const idNum = Number(item.id);
                if (!idsVistos.has(idNum)) {
                    idsVistos.add(idNum);
                    ids.push(idNum);
                }
                continue;
            }

            const nome = String(item.nome ?? item.name ?? item.label ?? "").trim();
            const slug = item.slug ? gerarSlug(item.slug) : gerarSlug(nome);
            if (nome && slug && !slugsVistos.has(slug)) {
                slugsVistos.add(slug);
                itens.push({
                    nome,
                    slug,
                    tipo: item.tipo ? String(item.tipo).trim() : "Diario"
                });
            }
            continue;
        }

        const nome = String(item || "").trim();
        const slug = gerarSlug(nome);
        if (nome && slug && !slugsVistos.has(slug)) {
            slugsVistos.add(slug);
            itens.push({
                nome,
                slug,
                tipo: "Diario"
            });
        }
    }

    return { enviado: true, ids, itens };
}

function separarCamposDiario(data = {}) {
    const {
        etiquetas,
        Etiquetas,
        etiquetasIds,
        EtiquetasIds,
        data_ocorrido,
        data_criacao,
        data_atualizacao,
        ...resto
    } = data;

    const dadosDiario = { ...resto };

    if (dadosDiario.dataOcorrido === undefined && data_ocorrido !== undefined) {
        dadosDiario.dataOcorrido = data_ocorrido;
    }

    if (dadosDiario.dataOcorrido !== undefined) {
        dadosDiario.dataOcorrido = String(dadosDiario.dataOcorrido || "").slice(0, 10);
    }

    if (dadosDiario.titulo !== undefined) {
        dadosDiario.titulo = String(dadosDiario.titulo || "").trim();
    }

    if (dadosDiario.conteudo !== undefined) {
        dadosDiario.conteudo = String(dadosDiario.conteudo || "").trim();
        if (!dadosDiario.resumo || !String(dadosDiario.resumo).trim()) {
            dadosDiario.resumo = gerarResumo(dadosDiario.conteudo);
        }
    }

    if (dadosDiario.dataCriacao === undefined && data_criacao !== undefined) {
        dadosDiario.dataCriacao = data_criacao;
    }

    if (dadosDiario.dataAtualizacao === undefined && data_atualizacao !== undefined) {
        dadosDiario.dataAtualizacao = data_atualizacao;
    }

    return {
        dadosDiario,
        etiquetas: extrairEtiquetas(data)
    };
}

class DiarioServices extends Service {
    constructor() {
        super(Diario);
    }

    async buscarporFiltro(parametros = {}) {
        const { titulo, busca, etiqueta, ano, mes } = parametros;

        let where = {};
        let includeEtiquetaWhere = null;

        // Busca por texto no título ou conteúdo
        const termo = String(busca || titulo || "").trim();
        if (termo) {
            where[Op.or] = [
                { titulo: { [Op.like]: `%${termo}%` } },
                { conteudo: { [Op.like]: `%${termo}%` } }
            ];
        }

        // Filtro por arquivo (mês e ano de data_ocorrido)
        if (ano && mes) {
            const anoNum = Number(ano);
            const mesNum = Number(mes);
            if (Number.isInteger(anoNum) && Number.isInteger(mesNum) && mesNum >= 1 && mesNum <= 12) {
                const inicio = `${anoNum}-${String(mesNum).padStart(2, "0")}-01`;
                const proximoMes = mesNum === 12 ? 1 : mesNum + 1;
                const proximoAno = mesNum === 12 ? anoNum + 1 : anoNum;
                const fim = `${proximoAno}-${String(proximoMes).padStart(2, "0")}-01`;
                where.dataOcorrido = { [Op.gte]: inicio, [Op.lt]: fim };
            }
        }

        // Filtro por etiqueta (slug ou nome)
        if (etiqueta) {
            const slug = gerarSlug(etiqueta);
            const etiquetaEncontrada = await Etiquetas.findOne({
                where: {
                    [Op.or]: [
                        { slug },
                        { nome: etiqueta }
                    ]
                }
            });

            if (!etiquetaEncontrada) return null;

            includeEtiquetaWhere = { id: etiquetaEncontrada.id };
        }

        return { where, includeEtiquetaWhere };
    }

    async resolverEtiquetasIds(etiquetas = { ids: [], itens: [] }) {
        const idsFinais = new Set();

        if (etiquetas.ids.length > 0) {
            const existentes = await Etiquetas.findAll({
                where: { id: etiquetas.ids },
                attributes: ["id"]
            });
            existentes.forEach((tag) => idsFinais.add(tag.id));
        }

        for (const item of etiquetas.itens) {
            const [tag] = await Etiquetas.findOrCreate({
                where: { slug: item.slug },
                defaults: {
                    nome: item.nome,
                    slug: item.slug,
                    tipo: item.tipo || "Diario"
                }
            });
            idsFinais.add(tag.id);
        }

        return Array.from(idsFinais);
    }

    async listarEtiquetasComContagem(tipo = "Diario") {
        const whereEtiqueta = tipo ? { tipo } : {};

        const etiquetas = await Etiquetas.findAll({
            where: whereEtiqueta,
            attributes: [
                "id",
                "nome",
                "slug",
                "tipo",
                [fn("COUNT", col("diario.id")), "quantidade"]
            ],
            include: [
                {
                    model: Diario,
                    as: "diario",
                    attributes: [],
                    through: { attributes: [] },
                    required: false
                }
            ],
            group: ["Etiqueta.id"],
            order: [
                [fn("COUNT", col("diario.id")), "DESC"],
                ["nome", "ASC"]
            ]
        });

        return etiquetas
            .map((item) => ({
                id: Number(item.id),
                nome: item.nome,
                slug: item.slug,
                tipo: item.tipo,
                quantidade: Number(item.get("quantidade")) || 0
            }))
            .filter((item) => item.quantidade > 0);
    }

    async listarArquivoPorMesAno() {
        const entradas = await this.model.findAll({
            attributes: ["dataOcorrido"],
            order: [["dataOcorrido", "DESC"]]
        });

        const mapa = new Map();
        entradas.forEach((item) => {
            const match = String(item.dataOcorrido || "").match(/^(\d{4})-(\d{2})/);
            if (!match) return;
            const ano = Number(match[1]);
            const mes = Number(match[2]);
            const chave = `${ano}-${String(mes).padStart(2, "0")}`;
            if (!mapa.has(chave)) {
                mapa.set(chave, { ano, mes, quantidade: 0 });
            }
            mapa.get(chave).quantidade++;
        });

        return Array.from(mapa.values()).sort((a, b) => {
            if (b.ano !== a.ano) return b.ano - a.ano;
            return b.mes - a.mes;
        });
    }

    async criar(data, include = []) {
        const { dadosDiario, etiquetas } = separarCamposDiario(data);
        const agora = new Date();

        const novoRegistro = await this.model.create({
            ...dadosDiario,
            dataCriacao: dadosDiario.dataCriacao || agora,
            dataAtualizacao: agora
        });

        if (etiquetas.enviado) {
            const idsValidos = await this.resolverEtiquetasIds(etiquetas);
            await novoRegistro.setEtiquetas(idsValidos);
        }

        return await this.buscarPorId(novoRegistro.id, include);
    }

    async atualizar(id, data, include = []) {
        const registro = await this.model.findByPk(id);
        if (!registro) {
            return null;
        }

        const { dadosDiario, etiquetas } = separarCamposDiario(data);
        // Preserva a data de criação original ao editar
        delete dadosDiario.dataCriacao;
        dadosDiario.dataAtualizacao = new Date();

        await registro.update(dadosDiario);

        if (etiquetas.enviado) {
            const idsValidos = await this.resolverEtiquetasIds(etiquetas);
            await registro.setEtiquetas(idsValidos);
        }

        return await this.buscarPorId(id, include);
    }
}

export default DiarioServices;
