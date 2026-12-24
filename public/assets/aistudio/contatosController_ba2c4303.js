import Controller from "./Controller.js";
import ContatosServices  from "../servicos/ContatosService.js";

const Contatos = new ContatosServices();

class ContatosController extends Controller {
    constructor() {
        super(Contatos);
    }
};

export default new ContatosController();