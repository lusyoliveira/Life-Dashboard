import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

export default class Plataforma {
    id;
    Descricao;
    Tipo;
    Cor;
    Icone;

    constructor(_id, descricao, tipo, cor = COR_PADRAO, icone = ICONE_PADRAO) {
        this.id = _id;
        this.Descricao = descricao;
        this.Tipo = tipo;
        this.Cor = normalizarCor(cor, COR_PADRAO);
        this.Icone = normalizarIcone(icone, ICONE_PADRAO);
    }

    get cor() {
        return this.Cor;
    }

    get icone() {
        return this.Icone;
    }
}