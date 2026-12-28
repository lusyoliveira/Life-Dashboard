export const GRUPOS_CONTATO = [
    "Pessoal",
    "Família",
    "Amigos",
    "Loja",
    "Trabalho",
    "Saúde",
    "Serviços",
    "Outros"
];

const PALETA_AVATARES = [
    "#1d52a8",
    "#0f766e",
    "#7c3aed",
    "#be123c",
    "#b45309",
    "#0369a1",
    "#4f46e5",
    "#15803d",
    "#9333ea",
    "#c2410c"
];

export function escaparHTML(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function obterNomeCompleto(contato) {
    if (!contato) return "Sem nome";
    const completo = [contato.nome, contato.sobrenome].filter(Boolean).join(" ").trim();
    return completo || contato.apelido || contato.email || contato.telefone || "Sem nome";
}

export function obterIniciais(contato) {
    if (!contato) return "?";
    const nome = String(contato.nome || "").trim();
    const sobrenome = String(contato.sobrenome || "").trim();

    if (nome && sobrenome) {
        return (nome[0] + sobrenome[0]).toUpperCase();
    }

    const base = nome || sobrenome || String(contato.apelido || "").trim() || String(contato.email || "").trim();
    if (!base) return "?";

    const partes = base.split(/[\s._-]+/).filter(Boolean);
    if (partes.length >= 2) {
        return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
    }

    return base.slice(0, 2).toUpperCase();
}

export function obterCorAvatar(contato) {
    const semente = obterNomeCompleto(contato);
    let hash = 0;
    for (let i = 0; i < semente.length; i++) {
        hash = semente.charCodeAt(i) + ((hash << 5) - hash);
    }
    const indice = Math.abs(hash) % PALETA_AVATARES.length;
    return PALETA_AVATARES[indice];
}

export function validarFotoUrl(foto) {
    if (typeof foto !== "string") return "";
    const limpa = foto.trim();
    if (!limpa) return "";
    if (
        limpa.startsWith("data:image/") ||
        limpa.startsWith("https://") ||
        limpa.startsWith("http://") ||
        limpa.startsWith("/")
    ) {
        return limpa;
    }
    return "";
}

/**
 * Cria um elemento HTML circular com foto do contato (ou iniciais se não houver foto ou se a imagem falhar).
 */
export function criarAvatarElemento(contato, { tamanho = 42, classeExtra = "" } = {}) {
    const container = document.createElement("span");
    container.className = `contato-avatar ${classeExtra}`.trim();
    container.style.width = `${tamanho}px`;
    container.style.height = `${tamanho}px`;
    container.style.fontSize = `${Math.max(11, Math.round(tamanho * 0.36))}px`;
    container.style.backgroundColor = obterCorAvatar(contato);
    container.setAttribute("aria-hidden", "true");

    const fotoSegura = validarFotoUrl(contato?.foto);
    const iniciais = obterIniciais(contato);

    if (fotoSegura) {
        const img = document.createElement("img");
        img.src = fotoSegura;
        img.alt = obterNomeCompleto(contato);
        img.referrerPolicy = "no-referrer";
        img.className = "contato-avatar-img";
        img.addEventListener("error", () => {
            img.remove();
            container.textContent = iniciais;
        });
        container.appendChild(img);
    } else {
        container.textContent = iniciais;
    }

    return container;
}

export function gerarAvatarHTML(contato, { tamanho = 42, classeExtra = "" } = {}) {
    const fotoSegura = validarFotoUrl(contato?.foto);
    const iniciais = escaparHTML(obterIniciais(contato));
    const cor = obterCorAvatar(contato);
    const nome = escaparHTML(obterNomeCompleto(contato));
    const fontSize = Math.max(11, Math.round(tamanho * 0.36));

    if (fotoSegura) {
        return `
            <span class="contato-avatar ${escaparHTML(classeExtra)}" style="width:${tamanho}px;height:${tamanho}px;font-size:${fontSize}px;background-color:${cor};" title="${nome}">
                <img src="${escaparHTML(fotoSegura)}" alt="${nome}" referrerpolicy="no-referrer" class="contato-avatar-img" data-iniciais="${iniciais}">
            </span>
        `;
    }

    return `<span class="contato-avatar ${escaparHTML(classeExtra)}" style="width:${tamanho}px;height:${tamanho}px;font-size:${fontSize}px;background-color:${cor};" title="${nome}">${iniciais}</span>`;
}

export function aplicarFallbackImagensAvatar(raiz = document) {
    raiz.querySelectorAll("img.contato-avatar-img").forEach((img) => {
        if (img.dataset.fallbackBound) return;
        img.dataset.fallbackBound = "true";
        img.addEventListener("error", () => {
            const pai = img.parentElement;
            const iniciais = img.dataset.iniciais || "?";
            img.remove();
            if (pai) pai.textContent = iniciais;
        });
    });
}

/**
 * Extrai { ano, mes (1..12), dia (1..31) } sem risco de deslocamento por fuso horário.
 */
export function extrairPartesDataNascimento(valor) {
    if (!valor) return null;
    const texto = String(valor).trim();

    const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
        const ano = Number(iso[1]);
        const mes = Number(iso[2]);
        const dia = Number(iso[3]);
        if (mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
            return { ano, mes, dia };
        }
    }

    const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (br) {
        const dia = Number(br[1]);
        const mes = Number(br[2]);
        const ano = Number(br[3]);
        if (mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
            return { ano, mes, dia };
        }
    }

    const compacta = texto.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (compacta) {
        const ano = Number(compacta[1]);
        const mes = Number(compacta[2]);
        const dia = Number(compacta[3]);
        if (mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
            return { ano, mes, dia };
        }
    }

    const semAno = texto.match(/^--(\d{2})-?(\d{2})$/);
    if (semAno) {
        const mes = Number(semAno[1]);
        const dia = Number(semAno[2]);
        if (mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
            return { ano: null, mes, dia };
        }
    }

    return null;
}

export function ehAnoBissexto(ano) {
    return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

/**
 * Verifica se um contato faz aniversário em um dia/mês/ano específico (recorrente indefinidamente).
 * Contatos nascidos em 29/02 aparecem em 28/02 nos anos não bissextos.
 */
export function ehAniversarioNoDia(dataNascimento, dia, mesZeroBased, ano) {
    const partes = extrairPartesDataNascimento(dataNascimento);
    if (!partes) return false;

    const mesAlvo = mesZeroBased + 1;
    if (partes.mes === mesAlvo && partes.dia === dia) {
        return true;
    }

    if (
        partes.mes === 2 &&
        partes.dia === 29 &&
        mesAlvo === 2 &&
        dia === 28 &&
        !ehAnoBissexto(ano)
    ) {
        return true;
    }

    return false;
}

export function calcularIdadeNoAno(dataNascimento, anoReferencia = new Date().getFullYear()) {
    const partes = extrairPartesDataNascimento(dataNascimento);
    if (!partes || !partes.ano) return null;
    const idade = anoReferencia - partes.ano;
    return idade >= 0 ? idade : null;
}

export function calcularResumoAniversario(dataNascimento, referencia = new Date()) {
    const partes = extrairPartesDataNascimento(dataNascimento);
    if (!partes) return null;

    const hoje = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
    const anoAtual = hoje.getFullYear();

    const montarDataNoAno = (ano) => {
        const diaAjustado =
            partes.mes === 2 && partes.dia === 29 && !ehAnoBissexto(ano) ? 28 : partes.dia;
        return new Date(ano, partes.mes - 1, diaAjustado);
    };

    let proximo = montarDataNoAno(anoAtual);
    if (proximo < hoje) {
        proximo = montarDataNoAno(anoAtual + 1);
    }

    const diffDias = Math.round((proximo - hoje) / (1000 * 60 * 60 * 24));
    let idadeAtual = null;
    let idadeProxima = null;

    if (partes.ano) {
        idadeAtual = anoAtual - partes.ano;
        const anivEsteAno = montarDataNoAno(anoAtual);
        if (hoje < anivEsteAno) {
            idadeAtual -= 1;
        }
        if (idadeAtual < 0) idadeAtual = 0;
        idadeProxima = proximo.getFullYear() - partes.ano;
    }

    let textoProximo = `Em ${diffDias} dias`;
    if (diffDias === 0) textoProximo = "Hoje";
    else if (diffDias === 1) textoProximo = "Amanhã";

    return {
        dia: partes.dia,
        mes: partes.mes,
        ano: partes.ano,
        idadeAtual,
        idadeProxima,
        diffDias,
        textoProximo,
        dataFormatada: `${String(partes.dia).padStart(2, "0")}/${String(partes.mes).padStart(2, "0")}${partes.ano ? `/${partes.ano}` : ""}`
    };
}

/**
 * Redimensiona e comprime imagem enviada pelo usuário para caber com leveza em base64.
 */
export function lerFotoComoDataURL(arquivo, maxTamanho = 320, qualidade = 0.82) {
    return new Promise((resolve, reject) => {
        if (!arquivo) {
            resolve("");
            return;
        }

        if (!arquivo.type.startsWith("image/")) {
            reject(new Error("Selecione um arquivo de imagem válido."));
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error("Não foi possível processar a imagem."));
            img.onload = () => {
                const canvas = document.createElement("canvas");
                let largura = img.width;
                let altura = img.height;

                if (largura > altura && largura > maxTamanho) {
                    altura = Math.round((altura * maxTamanho) / largura);
                    largura = maxTamanho;
                } else if (altura >= largura && altura > maxTamanho) {
                    largura = Math.round((largura * maxTamanho) / altura);
                    altura = maxTamanho;
                }

                canvas.width = largura;
                canvas.height = altura;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, largura, altura);
                resolve(canvas.toDataURL("image/jpeg", qualidade));
            };
            img.src = String(reader.result || "");
        };
        reader.readAsDataURL(arquivo);
    });
}