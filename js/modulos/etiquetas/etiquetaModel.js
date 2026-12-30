import { COR_PADRAO, ICONE_PADRAO, normalizarCor, normalizarIcone } from "../../Utils/aparencia.js";

export default class Etiqueta {
    id;
    Nome;
    Slug;
    Tipo;
    Cor;
    Icone;

    constructor(id, nome, slug = "", tipo = "Diario", cor = COR_PADRAO, icone = ICONE_PADRAO) {
        this.id = id;
        this.Nome = String(nome ?? "").trim();
        this.Slug = String(slug ?? "").trim();
        this.Tipo = String(tipo ?? "Diario").trim() || "Diario";
        this.Cor = normalizarCor(cor, COR_PADRAO);
        this.Icone = normalizarIcone(icone, "bi-tag");
    }

    get nome() {
        return this.Nome;
    }

    get slug() {
        return this.Slug;
    }

    get tipo() {
        return this.Tipo;
    }

    get cor() {
        return this.Cor;
    }

    get icone() {
        return this.Icone;
    }
}
