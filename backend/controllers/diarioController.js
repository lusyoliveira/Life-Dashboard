import Controller from "./Controller.js";
import DiarioServices from "../servicos/diarioService.js";
import NaoEncontrado from "../erros/NaoEncontrado.js";
import { Etiquetas } from "../models/associacoes.js";

const diarioServices = new DiarioServices();

class DiarioController extends Controller {
    constructor() {
        super(diarioServices);

        this.populate = [
            {
                model: Etiquetas,
                as: "etiquetas",
                through: { attributes: [] }
            }
        ];
    }

    listarDiario = async (req, res, next) => {
        try {
            const filtro = await this.entidadeservice.buscarporFiltro(req.query);

            if (filtro === null) {
                return res.status(200).json([]);
            }

            const include = this.populate.map((item) => {
                if (item.as === "etiquetas" && filtro.includeEtiquetaWhere) {
                    return {
                        ...item,
                        where: filtro.includeEtiquetaWhere
                    };
                }
                return item;
            });

            const resultado = await this.entidadeservice.model.findAll({
                where: filtro.where,
                include,
                order: [
                    ["dataOcorrido", "DESC"],
                    ["dataCriacao", "DESC"],
                    ["id", "DESC"]
                ]
            });

            res.status(200).json(resultado);
        } catch (erro) {
            next(erro);
        }
    };

    listarDiarioporFiltro = async (req, res, next) => {
        return this.listarDiario(req, res, next);
    };

    listarEtiquetas = async (req, res, next) => {
        try {
            const tipo = req.query.tipo || "Diario";
            const resultado = await this.entidadeservice.listarEtiquetasComContagem(tipo);
            res.status(200).json(resultado);
        } catch (erro) {
            next(erro);
        }
    };

    listarArquivo = async (_req, res, next) => {
        try {
            const resultado = await this.entidadeservice.listarArquivoPorMesAno();
            res.status(200).json(resultado);
        } catch (erro) {
            next(erro);
        }
    };

    cadastrarRegistro = async (req, res, next) => {
        try {
            const novoRegistro = await this.entidadeservice.criar(req.body, this.populate);

            if (novoRegistro !== null) {
                res.status(201).json({
                    message: "Registro criado com sucesso",
                    registro: novoRegistro
                });
            } else {
                next(new NaoEncontrado("Erro ao criar registro"));
            }
        } catch (error) {
            console.error(error);
            next(error);
        }
    };

    atualizarRegistro = async (req, res, next) => {
        try {
            const id = req.params.id;
            const registroAtualizado = await this.entidadeservice.atualizar(
                id,
                req.body,
                this.populate
            );

            if (registroAtualizado) {
                res.status(200).json({
                    message: "Registro atualizado com sucesso!",
                    registro: registroAtualizado
                });
            } else {
                next(new NaoEncontrado("Id do registro não encontrado"));
            }
        } catch (error) {
            console.error(error);
            next(error);
        }
    };
}

export default new DiarioController();
