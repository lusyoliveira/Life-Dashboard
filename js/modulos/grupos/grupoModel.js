import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

export default class Grupo {
    id;
    Nome;
    Cor;
    Icone;
    Tipo;

    constructor(id, nome, tipo = "Tarefas", cor = COR_PADRAO, icone = ICONE_PADRAO) {
        this.id = id;
        this.Nome = String(nome ?? "").trim();
        this.Tipo = String(tipo ?? "Tarefas").trim();
        this.Cor = normalizarCor(cor, COR_PADRAO);
        this.Icone = normalizarIcone(icone, ICONE_PADRAO);
    }

    get Descricao() {
        return this.Nome;
    }

    get descricao() {
        return this.Nome;
    }

    get nome() {
        return this.Nome;
    }

    get cor() {
        return this.Cor;
    }

    get icone() {
        return this.Icone;
    }

    get tipo() {
        return this.Tipo;
    }
}
