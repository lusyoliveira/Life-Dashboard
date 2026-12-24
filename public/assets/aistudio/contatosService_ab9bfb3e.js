import Service from './Services.js';
import Contatos from "../models/Contatos.js";

class ContatosServices extends Service {
    constructor() {
        super(Contatos);
    }

}

export default ContatosServices;