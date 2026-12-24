import { extrairPartesDataNascimento } from "./contatosUI.js";

const CAMPOS_CSV = [
    "nome",
    "sobrenome",
    "apelido",
    "telefone",
    "telefoneSecundario",
    "email",
    "dataNascimento",
    "empresa",
    "cargo",
    "grupo",
    "endereco",
    "cidade",
    "redeSocial",
    "favorito",
    "notas"
];

function normalizarObjetoContato(bruto = {}) {
    const str = (v) => (v === null || v === undefined ? "" : String(v).trim());
    const pegar = (...chaves) => {
        for (const c of chaves) {
            if (bruto[c] !== undefined && bruto[c] !== null && String(bruto[c]).trim() !== "") {
                return bruto[c];
            }
        }
        return "";
    };

    const dataRaw = str(pegar("dataNascimento", "DataNascimento", "birthday", "bday", "BDAY", "data_nascimento"));
    let dataNormalizada = dataRaw;
    if (dataRaw) {
        const partes = extrairPartesDataNascimento(dataRaw);
        if (partes && partes.ano) {
            dataNormalizada = `${String(partes.ano).padStart(4, "0")}-${String(partes.mes).padStart(2, "0")}-${String(partes.dia).padStart(2, "0")}`;
        }
    }

    const favRaw = pegar("favorito", "Favorito", "favorite");
    const favorito =
        favRaw === true ||
        String(favRaw).toLowerCase() === "true" ||
        String(favRaw).toLowerCase() === "sim" ||
        String(favRaw) === "1";

    return {
        nome: str(pegar("nome", "Nome", "firstName", "first_name", "givenName")),
        sobrenome: str(pegar("sobrenome", "Sobrenome", "lastName", "last_name", "familyName")),
        apelido: str(pegar("apelido", "Apelido", "nickname", "NICKNAME")),
        telefone: str(pegar("telefone", "Telefone", "phone", "celular", "tel")),
        telefoneSecundario: str(pegar("telefoneSecundario", "TelefoneSecundario", "secondaryPhone", "telefone2", "whatsapp", "telefone_secundario")),
        email: str(pegar("email", "Email", "e-mail", "EMAIL")),
        dataNascimento: dataNormalizada,
        foto: str(pegar("foto", "Foto", "photo", "avatar")),
        empresa: str(pegar("empresa", "Empresa", "company", "org", "organizacao", "organização")),
        cargo: str(pegar("cargo", "Cargo", "role", "title", "titulo", "título")),
        grupo: str(pegar("grupo", "Grupo", "group", "categoria", "relacao", "relação")) || "Pessoal",
        endereco: str(pegar("endereco", "Endereco", "endereço", "address")),
        cidade: str(pegar("cidade", "Cidade", "city")),
        redeSocial: str(pegar("redeSocial", "RedeSocial", "website", "url", "site", "rede_social")),
        favorito,
        notas: str(pegar("notas", "Notas", "notes", "observacoes", "observações", "note"))
    };
}

function escaparCSV(valor) {
    const texto = valor === null || valor === undefined ? "" : String(valor);
    if (/[",\n\r;]/.test(texto)) {
        return `"${texto.replace(/"/g, '""')}"`;
    }
    return texto;
}

function escaparVCard(valor) {
    return String(valor || "")
        .replace(/\\/g, "\\\\")
        .replace(/\r\n|\r|\n/g, "\\n")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,");
}

function desescaparVCard(valor) {
    return String(valor || "")
        .replace(/\\n/gi, "\n")
        .replace(/\\,/g, ",")
        .replace(/\\;/g, ";")
        .replace(/\\\\/g, "\\")
        .trim();
}

export function exportarParaJSON(contatos, { incluirFoto = true } = {}) {
    const dados = contatos.map((c) => {
        const obj = {
            nome: c.nome || "",
            sobrenome: c.sobrenome || "",
            apelido: c.apelido || "",
            telefone: c.telefone || "",
            telefoneSecundario: c.telefoneSecundario || "",
            email: c.email || "",
            dataNascimento: c.dataNascimento || "",
            empresa: c.empresa || "",
            cargo: c.cargo || "",
            grupo: c.grupo || "Pessoal",
            endereco: c.endereco || "",
            cidade: c.cidade || "",
            redeSocial: c.redeSocial || "",
            favorito: Boolean(c.favorito),
            notas: c.notas || ""
        };
        if (incluirFoto) {
            obj.foto = c.foto || "";
        }
        return obj;
    });

    return JSON.stringify(dados, null, 2);
}

export function exportarParaCSV(contatos) {
    const linhas = [CAMPOS_CSV.join(",")];

    contatos.forEach((c) => {
        const valores = CAMPOS_CSV.map((campo) => {
            if (campo === "favorito") {
                return escaparCSV(c.favorito ? "sim" : "nao");
            }
            return escaparCSV(c[campo] || "");
        });
        linhas.push(valores.join(","));
    });

    // BOM UTF-8 para abrir corretamente com acentuação no Excel
    return "\uFEFF" + linhas.join("\r\n");
}

export function exportarParaVCard(contatos, { incluirFoto = true } = {}) {
    const cartoes = contatos.map((c) => {
        const linhas = ["BEGIN:VCARD", "VERSION:3.0"];
        const nome = String(c.nome || "").trim();
        const sobrenome = String(c.sobrenome || "").trim();
        const fn = [nome, sobrenome].filter(Boolean).join(" ").trim() || c.apelido || c.email || "Sem nome";

        linhas.push(`N:${escaparVCard(sobrenome)};${escaparVCard(nome)};;;`);
        linhas.push(`FN:${escaparVCard(fn)}`);

        if (c.apelido) linhas.push(`NICKNAME:${escaparVCard(c.apelido)}`);
        if (c.telefone) linhas.push(`TEL;TYPE=CELL:${escaparVCard(c.telefone)}`);
        if (c.telefoneSecundario) linhas.push(`TEL;TYPE=WORK:${escaparVCard(c.telefoneSecundario)}`);
        if (c.email) linhas.push(`EMAIL;TYPE=INTERNET:${escaparVCard(c.email)}`);
        if (c.dataNascimento) linhas.push(`BDAY:${String(c.dataNascimento).trim()}`);
        if (c.empresa) linhas.push(`ORG:${escaparVCard(c.empresa)}`);
        if (c.cargo) linhas.push(`TITLE:${escaparVCard(c.cargo)}`);
        if (c.grupo) linhas.push(`CATEGORIES:${escaparVCard(c.grupo)}`);
        if (c.endereco || c.cidade) {
            linhas.push(`ADR;TYPE=HOME:;;${escaparVCard(c.endereco)};${escaparVCard(c.cidade)};;;`);
        }
        if (c.redeSocial) linhas.push(`URL:${escaparVCard(c.redeSocial)}`);
        if (c.notas) linhas.push(`NOTE:${escaparVCard(c.notas)}`);

        if (incluirFoto && typeof c.foto === "string" && c.foto.startsWith("data:image/")) {
            const match = c.foto.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
            if (match) {
                const tipo = match[1].toUpperCase() === "JPG" ? "JPEG" : match[1].toUpperCase();
                linhas.push(`PHOTO;ENCODING=b;TYPE=${tipo}:${match[2]}`);
            }
        }

        linhas.push("END:VCARD");
        return linhas.join("\r\n");
    });

    return cartoes.join("\r\n");
}

export function baixarArquivoContatos(conteudo, nomeArquivo, mimeType) {
    const blob = new Blob([conteudo], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportarContatos(contatos, formato, { nomeBase = "contatos", incluirFoto = true } = {}) {
    const dataStr = new Date().toISOString().slice(0, 10);
    const fmt = String(formato || "json").toLowerCase();

    if (fmt === "csv") {
        const csv = exportarParaCSV(contatos);
        baixarArquivoContatos(csv, `${nomeBase}-${dataStr}.csv`, "text/csv;charset=utf-8;");
        return;
    }

    if (fmt === "vcf" || fmt === "vcard") {
        const vcf = exportarParaVCard(contatos, { incluirFoto });
        baixarArquivoContatos(vcf, `${nomeBase}-${dataStr}.vcf`, "text/vcard;charset=utf-8;");
        return;
    }

    const json = exportarParaJSON(contatos, { incluirFoto });
    baixarArquivoContatos(json, `${nomeBase}-${dataStr}.json`, "application/json;charset=utf-8;");
}

function parseLinhaCSV(texto, delimitador) {
    const linhas = [];
    let linhaAtual = [];
    let campo = "";
    let emAspas = false;

    for (let i = 0; i < texto.length; i++) {
        const ch = texto[i];
        const prox = texto[i + 1];

        if (emAspas) {
            if (ch === '"' && prox === '"') {
                campo += '"';
                i++;
            } else if (ch === '"') {
                emAspas = false;
            } else {
                campo += ch;
            }
            continue;
        }

        if (ch === '"') {
            emAspas = true;
        } else if (ch === delimitador) {
            linhaAtual.push(campo);
            campo = "";
        } else if (ch === "\n") {
            linhaAtual.push(campo);
            linhas.push(linhaAtual);
            linhaAtual = [];
            campo = "";
        } else if (ch === "\r") {
            if (prox === "\n") i++;
            linhaAtual.push(campo);
            linhas.push(linhaAtual);
            linhaAtual = [];
            campo = "";
        } else {
            campo += ch;
        }
    }

    if (campo.length > 0 || linhaAtual.length > 0) {
        linhaAtual.push(campo);
        linhas.push(linhaAtual);
    }

    return linhas.filter((l) => l.some((cel) => String(cel).trim() !== ""));
}

function normalizarChaveCabecalho(chave) {
    const limpa = String(chave || "")
        .replace(/^\uFEFF/, "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    const mapa = {
        nome: "nome",
        "first name": "nome",
        firstname: "nome",
        primeiro_nome: "nome",
        "primeiro nome": "nome",
        sobrenome: "sobrenome",
        "last name": "sobrenome",
        lastname: "sobrenome",
        apelido: "apelido",
        nickname: "apelido",
        telefone: "telefone",
        phone: "telefone",
        celular: "telefone",
        tel: "telefone",
        telefonesecundario: "telefoneSecundario",
        "telefone secundario": "telefoneSecundario",
        telefone_secundario: "telefoneSecundario",
        whatsapp: "telefoneSecundario",
        telefone2: "telefoneSecundario",
        email: "email",
        "e-mail": "email",
        datanascimento: "dataNascimento",
        "data de nascimento": "dataNascimento",
        "data nascimento": "dataNascimento",
        data_nascimento: "dataNascimento",
        nascimento: "dataNascimento",
        aniversario: "dataNascimento",
        birthday: "dataNascimento",
        bday: "dataNascimento",
        foto: "foto",
        photo: "foto",
        avatar: "foto",
        empresa: "empresa",
        company: "empresa",
        organizacao: "empresa",
        org: "empresa",
        cargo: "cargo",
        role: "cargo",
        title: "cargo",
        titulo: "cargo",
        grupo: "grupo",
        group: "grupo",
        categoria: "grupo",
        relacao: "grupo",
        endereco: "endereco",
        address: "endereco",
        cidade: "cidade",
        city: "cidade",
        redesocial: "redeSocial",
        "rede social": "redeSocial",
        rede_social: "redeSocial",
        website: "redeSocial",
        site: "redeSocial",
        url: "redeSocial",
        favorito: "favorito",
        favorite: "favorito",
        notas: "notas",
        notes: "notas",
        observacoes: "notas",
        note: "notas"
    };

    return mapa[limpa] || limpa;
}

export function importarDeJSON(texto) {
    const parsed = JSON.parse(texto);
    let lista = [];

    if (Array.isArray(parsed)) {
        lista = parsed;
    } else if (parsed && Array.isArray(parsed.contatos)) {
        lista = parsed.contatos;
    } else if (parsed && Array.isArray(parsed.dados)) {
        lista = parsed.dados;
    } else if (parsed && typeof parsed === "object") {
        lista = [parsed];
    } else {
        throw new Error("O arquivo JSON não contém uma lista válida de contatos.");
    }

    return lista
        .map(normalizarObjetoContato)
        .filter((c) => c.nome || c.sobrenome || c.email || c.telefone);
}

export function importarDeCSV(texto) {
    const semBom = String(texto || "").replace(/^\uFEFF/, "");
    const primeiraLinha = semBom.split(/\r?\n/)[0] || "";
    const qtdPontoVirgula = (primeiraLinha.match(/;/g) || []).length;
    const qtdVirgula = (primeiraLinha.match(/,/g) || []).length;
    const delimitador = qtdPontoVirgula > qtdVirgula ? ";" : ",";

    const linhas = parseLinhaCSV(semBom, delimitador);
    if (linhas.length < 2) {
        throw new Error("O arquivo CSV precisa conter um cabeçalho e ao menos um contato.");
    }

    const cabecalhos = linhas[0].map(normalizarChaveCabecalho);
    const contatos = [];

    for (let i = 1; i < linhas.length; i++) {
        const row = linhas[i];
        const obj = {};
        cabecalhos.forEach((chave, idx) => {
            if (chave) {
                obj[chave] = row[idx] ?? "";
            }
        });

        const contato = normalizarObjetoContato(obj);
        if (contato.nome || contato.sobrenome || contato.email || contato.telefone) {
            contatos.push(contato);
        }
    }

    return contatos;
}

export function importarDeVCard(texto) {
    // Desdobra linhas quebradas segundo RFC 2426 / 6350
    const desdobrado = String(texto || "")
        .replace(/^\uFEFF/, "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\n[ \t]/g, "");

    const blocos = desdobrado.match(/BEGIN:VCARD[\s\S]*?END:VCARD/gi);
    if (!blocos || blocos.length === 0) {
        throw new Error("Nenhum cartão vCard válido foi encontrado no arquivo.");
    }

    const contatos = [];

    for (const bloco of blocos) {
        const linhas = bloco.split("\n");
        const dados = {
            nome: "",
            sobrenome: "",
            apelido: "",
            telefone: "",
            telefoneSecundario: "",
            email: "",
            dataNascimento: "",
            foto: "",
            empresa: "",
            cargo: "",
            grupo: "Pessoal",
            endereco: "",
            cidade: "",
            redeSocial: "",
            favorito: false,
            notas: ""
        };

        let nomeCompletoFN = "";

        for (const linha of linhas) {
            const posDoisPontos = linha.indexOf(":");
            if (posDoisPontos === -1) continue;

            const cabecalho = linha.slice(0, posDoisPontos).trim();
            const valorBruto = linha.slice(posDoisPontos + 1).trim();
            const partesCabecalho = cabecalho.split(";");
            const prop = partesCabecalho[0].replace(/^[^.]+\./, "").toUpperCase();
            const params = partesCabecalho.slice(1).join(";").toUpperCase();

            switch (prop) {
                case "N": {
                    const partesN = valorBruto.split(";");
                    dados.sobrenome = desescaparVCard(partesN[0] || "");
                    dados.nome = desescaparVCard(partesN[1] || "");
                    break;
                }
                case "FN":
                    nomeCompletoFN = desescaparVCard(valorBruto);
                    break;
                case "NICKNAME":
                    dados.apelido = desescaparVCard(valorBruto.split(",")[0]);
                    break;
                case "TEL": {
                    const tel = desescaparVCard(valorBruto);
                    if (!dados.telefone) {
                        dados.telefone = tel;
                    } else if (!dados.telefoneSecundario && tel !== dados.telefone) {
                        dados.telefoneSecundario = tel;
                    }
                    break;
                }
                case "EMAIL":
                    if (!dados.email) dados.email = desescaparVCard(valorBruto);
                    break;
                case "BDAY": {
                    const partes = extrairPartesDataNascimento(valorBruto);
                    if (partes && partes.ano) {
                        dados.dataNascimento = `${String(partes.ano).padStart(4, "0")}-${String(partes.mes).padStart(2, "0")}-${String(partes.dia).padStart(2, "0")}`;
                    }
                    break;
                }
                case "ORG":
                    dados.empresa = desescaparVCard(valorBruto.split(";")[0]);
                    break;
                case "TITLE":
                    dados.cargo = desescaparVCard(valorBruto);
                    break;
                case "CATEGORIES":
                    dados.grupo = desescaparVCard(valorBruto.split(",")[0]) || "Pessoal";
                    break;
                case "ADR": {
                    const partesAdr = valorBruto.split(";");
                    const rua = desescaparVCard(partesAdr[2] || "");
                    const cidade = desescaparVCard(partesAdr[3] || "");
                    const estado = desescaparVCard(partesAdr[4] || "");
                    if (rua) dados.endereco = rua;
                    if (cidade || estado) {
                        dados.cidade = [cidade, estado].filter(Boolean).join(" - ");
                    }
                    break;
                }
                case "URL":
                    if (!dados.redeSocial) dados.redeSocial = desescaparVCard(valorBruto);
                    break;
                case "NOTE":
                    dados.notas = desescaparVCard(valorBruto);
                    break;
                case "PHOTO": {
                    if (valorBruto.startsWith("data:image/")) {
                        dados.foto = valorBruto;
                    } else if (valorBruto.startsWith("http://") || valorBruto.startsWith("https://")) {
                        dados.foto = valorBruto;
                    } else if (params.includes("ENCODING=B") || params.includes("BASE64")) {
                        const tipoMatch = params.match(/TYPE=(?:IMAGE\/)?(JPEG|JPG|PNG|WEBP|GIF)/);
                        const ext = tipoMatch ? tipoMatch[1].toLowerCase().replace("jpg", "jpeg") : "jpeg";
                        dados.foto = `data:image/${ext};base64,${valorBruto.replace(/\s+/g, "")}`;
                    }
                    break;
                }
                default:
                    break;
            }
        }

        if (!dados.nome && nomeCompletoFN) {
            const pedacos = nomeCompletoFN.split(/\s+/).filter(Boolean);
            dados.nome = pedacos.shift() || "";
            if (!dados.sobrenome && pedacos.length > 0) {
                dados.sobrenome = pedacos.join(" ");
            }
        }

        if (dados.nome || dados.sobrenome || dados.email || dados.telefone) {
            contatos.push(dados);
        }
    }

    return contatos;
}

export function detectarFormatoArquivo(nomeArquivo = "", conteudo = "") {
    const lower = String(nomeArquivo).toLowerCase();
    if (lower.endsWith(".json")) return "json";
    if (lower.endsWith(".csv")) return "csv";
    if (lower.endsWith(".vcf") || lower.endsWith(".vcard")) return "vcf";

    const inicio = String(conteudo).replace(/^\uFEFF/, "").trimStart();
    if (inicio.startsWith("BEGIN:VCARD")) return "vcf";
    if (inicio.startsWith("[") || inicio.startsWith("{")) return "json";
    return "csv";
}

export function parsearContatosArquivo(conteudo, formato = "auto", nomeArquivo = "") {
    const formatoFinal =
        formato === "auto" ? detectarFormatoArquivo(nomeArquivo, conteudo) : String(formato).toLowerCase();

    if (formatoFinal === "json") {
        return { formato: "json", contatos: importarDeJSON(conteudo) };
    }
    if (formatoFinal === "vcf" || formatoFinal === "vcard") {
        return { formato: "vcf", contatos: importarDeVCard(conteudo) };
    }
    return { formato: "csv", contatos: importarDeCSV(conteudo) };
}
