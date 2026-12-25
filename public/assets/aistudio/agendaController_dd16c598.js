import Controller from "./Controller.js";
import AgendaServices from "../servicos/agendaService.js";
import NaoEncontrado from "../erros/NaoEncontrado.js";
import { Categoria, Status, Tipo, Contatos } from "../models/associacoes.js";

const agendaServices = new AgendaServices();

class AgendaController extends Controller {
    constructor() {
        super(agendaServices);

           this.populate = [
            { model: Categoria, as: "Categoria" },
            { model: Status, as: "Status" },
            { model: Tipo, as: "Tipo" },
            {
                model: Contatos,
                as: "Contatos",
                through: { attributes: [] }
            }
        ];
    }

    listarAgendaporFiltro = async (req, res, next) => {
        try {
            const where = await this.entidadeservice.buscarporFiltro(req.query);

            if (where === null) {
                return res.status(200).json([]);
            }

            const resultado = await this.entidadeservice.model.findAll({
                where,
                include: this.populate
            });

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

export default new AgendaController();