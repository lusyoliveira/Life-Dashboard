export default class Unidade {
    id;
    Sigla;
    Descricao;
    PermiteFracionado;
    Ativo;

    constructor(id, sigla, descricao, permiteFracionado = true, ativo = true) {
        this.id = id;
        this.Sigla = String(sigla ?? "").trim().slice(0, 3);
        this.Descricao = String(descricao ?? "").trim().slice(0, 60);
        this.PermiteFracionado = Boolean(permiteFracionado);
        this.Ativo = ativo !== false;
    }

    get sigla() {
        return this.Sigla;
    }

    get descricao() {
        return this.Descricao;
    }

    get permiteFracionado() {
        return this.PermiteFracionado;
    }

    get ativo() {
        return this.Ativo;
    }

    get label() {
        return this.Sigla ? `${this.Descricao} (${this.Sigla})` : this.Descricao;
    }
}
