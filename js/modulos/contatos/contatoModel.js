export default class Contato {
    constructor({
        id = null,
        nome = "",
        sobrenome = "",
        apelido = "",
        telefone = "",
        telefoneSecundario = "",
        email = "",
        dataNascimento = "",
        foto = "",
        empresa = "",
        cargo = "",
        grupo = "Pessoal",
        endereco = "",
        cidade = "",
        redeSocial = "",
        notas = "",
        favorito = false
    } = {}) {
        this.id = id;
        this.nome = nome;
        this.sobrenome = sobrenome;
        this.apelido = apelido;
        this.telefone = telefone;
        this.telefoneSecundario = telefoneSecundario;
        this.email = email;
        this.dataNascimento = dataNascimento;
        this.foto = foto;
        this.empresa = empresa;
        this.cargo = cargo;
        this.grupo = grupo || "Pessoal";
        this.endereco = endereco;
        this.cidade = cidade;
        this.redeSocial = redeSocial;
        this.notas = notas;
        this.favorito = Boolean(favorito);
    }

    get nomeCompleto() {
        return [this.nome, this.sobrenome].filter(Boolean).join(" ").trim()
            || this.apelido
            || this.email
            || this.telefone
            || "Sem nome";
    }

    toPayload() {
        const payload = {
            nome: String(this.nome || "").trim(),
            sobrenome: String(this.sobrenome || "").trim(),
            apelido: String(this.apelido || "").trim(),
            telefone: String(this.telefone || "").trim(),
            telefoneSecundario: String(this.telefoneSecundario || "").trim(),
            email: String(this.email || "").trim(),
            dataNascimento: String(this.dataNascimento || "").trim(),
            foto: typeof this.foto === "string" ? this.foto : "",
            empresa: String(this.empresa || "").trim(),
            cargo: String(this.cargo || "").trim(),
            grupo: String(this.grupo || "Pessoal").trim() || "Pessoal",
            endereco: String(this.endereco || "").trim(),
            cidade: String(this.cidade || "").trim(),
            redeSocial: String(this.redeSocial || "").trim(),
            notas: String(this.notas || "").trim(),
            favorito: Boolean(this.favorito)
        };

        if (this.id !== null && this.id !== undefined && this.id !== "") {
            payload.id = this.id;
        }

        return payload;
    }
}
