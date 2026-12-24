import utils from "../../Utils/utils.js";

function normalizarDataInput(valor) {
    if (!valor) return "";
    const texto = String(valor).trim();
    const matchISO = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matchISO) return `${matchISO[1]}-${matchISO[2]}-${matchISO[3]}`;
    return texto;
}

function normalizarFotoEntrada(foto) {
    if (!foto) return "";
    if (typeof foto === "string") return foto.trim();
    return utils.renderMiniatura(foto) || "";
}

function formatarDataParaBackend(valor) {
    const data = normalizarDataInput(valor);
    if (!data) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(data)) {
        return `${data}T00:00:00.000Z`;
    }
    return data;
}

export default class Contato {
    constructor(dados = {}) {
        const d = dados || {};
        this.id = d.id ?? null;
        this.nome = d.nome ?? d.Nome ?? "";
        this.sobrenome = d.sobrenome ?? d.Sobrenome ?? "";
        this.apelido = d.apelido ?? d.Apelido ?? "";
        this.telefone = d.telefone ?? d.Telefone ?? "";
        this.telefoneSecundario = d.telefoneSecundario ?? d.telefone_secundario ?? d.TelefoneSecundario ?? "";
        this.email = d.email ?? d.Email ?? "";
        this.dataNascimento = normalizarDataInput(
            d.dataNascimento ?? d.data_nascimento ?? d.DataNascimento ?? ""
        );
        this.foto = normalizarFotoEntrada(d.foto ?? d.Foto ?? "");
        this.empresa = d.empresa ?? d.Empresa ?? "";
        this.cargo = d.cargo ?? d.Cargo ?? "";
        this.grupo = d.grupo ?? d.Grupo ?? "Pessoal";
        this.endereco = d.endereco ?? d.Endereco ?? "";
        this.cidade = d.cidade ?? d.Cidade ?? "";
        this.redeSocial = d.redeSocial ?? d.rede_social ?? d.RedeSocial ?? "";
        this.notas = d.notas ?? d.Notas ?? "";
        this.favorito = Boolean(d.favorito ?? d.Favorito ?? false);
    }

    get nomeCompleto() {
        return [this.nome, this.sobrenome].filter(Boolean).join(" ").trim()
            || this.apelido
            || this.email
            || this.telefone
            || "Sem nome";
    }

    /**
     * Gera payload compatível com o model Contatos do backend API-Life-Dashboard (Sequelize):
     * - Envia dataNascimento no formato ISO UTC (DataTypes.DATE).
     * - Envia null (ou omite no POST) para campos opcionais vazios em vez de "".
     */
    toPayload() {
        const ehEdicao = this.id !== null && this.id !== undefined && this.id !== "";
        const limparOpcional = (val) => {
            const texto = typeof val === "string" ? val.trim() : "";
            return texto ? texto : null;
        };

        const campos = {
            nome: String(this.nome || "").trim(),
            sobrenome: limparOpcional(this.sobrenome),
            apelido: limparOpcional(this.apelido),
            telefone: limparOpcional(this.telefone),
            telefoneSecundario: limparOpcional(this.telefoneSecundario),
            email: limparOpcional(this.email),
            dataNascimento: formatarDataParaBackend(this.dataNascimento),
            foto: limparOpcional(typeof this.foto === "string" ? this.foto : ""),
            empresa: limparOpcional(this.empresa),
            cargo: limparOpcional(this.cargo),
            grupo: String(this.grupo || "Pessoal").trim() || "Pessoal",
            endereco: limparOpcional(this.endereco),
            cidade: limparOpcional(this.cidade),
            redeSocial: limparOpcional(this.redeSocial),
            notas: limparOpcional(this.notas),
            favorito: Boolean(this.favorito)
        };

        if (ehEdicao) {
            return { id: this.id, ...campos };
        }

        const payloadPost = { nome: campos.nome };
        for (const [chave, valor] of Object.entries(campos)) {
            if (chave === "nome") continue;
            if (valor !== null && valor !== undefined) {
                payloadPost[chave] = valor;
            }
        }
        return payloadPost;
    }
}
