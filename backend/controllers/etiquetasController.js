import Controller from "./Controller.js";
import EtiquetasServices from "../servicos/etiquetasService.js";
import NaoEncontrado from "../erros/NaoEncontrado.js";

const etiquetasServices = new EtiquetasServices();

class EtiquetasController extends Controller {
    constructor() {
        super(etiquetasServices);
        this.populate = [];
    }

    listarEtiquetasporFiltro = async (req, res, next) => {
        try {
            const where = await this.entidadeservice.buscarporFiltro(req.query);
            const resultado = await this.entidadeservice.model.findAll({
                where,
                order: [["nome", "ASC"]]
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

export default new EtiquetasController();
