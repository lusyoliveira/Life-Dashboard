
const utils = {
    criarData() {
      const diaSemana = new Date().toLocaleDateString('pt-br', { weekday : 'long' });
      const data = new Date().toLocaleDateString('pt-br');
      const hora = new Date().toLocaleTimeString('pt-br', { hour: 'numeric', minute: 'numeric' });
      const dataItem = `Adicionado em ${data} às ${hora}`
  
      return dataItem
    },

    // formatarParaISO(dataLocalString) {
    //     // Converte a string "yyyy-MM-ddThh:mm" para um objeto Date
    //     const data = new Date(dataLocalString);
    
    //     // Usa as partes da data local para construir a string final
    //     const ano = data.getFullYear();
    //     const mes = (data.getMonth() + 1).toString().padStart(2, '0');
    //     const dia = data.getDate().toString().padStart(2, '0');
    //     const horas = data.getHours().toString().padStart(2, '0');
    //     const minutos = data.getMinutes().toString().padStart(2, '0');
    
    //     // Adiciona segundos e o 'Z' no final para simular o formato UTC
    //     return `${ano}-${mes}-${dia}T${horas}:${minutos}:00.000Z`;
    // }
    formatarParaISO(dataLocalString) {
        if (!dataLocalString) return null;

        let data;

        // Se veio apenas YYYY-MM-DD (ex: input[type="date"]), evita deslocamento de fuso UTC
        if (typeof dataLocalString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dataLocalString.trim())) {
            const [ano, mes, dia] = dataLocalString.trim().split('-').map(Number);
            data = new Date(ano, mes - 1, dia, 12, 0, 0);
        } else if (typeof dataLocalString === 'string' && dataLocalString.includes('/')) {
            const partes = dataLocalString.split(' ');
            const [dia, mes, ano] = partes[0].split('/');
            const horaMinuto = partes[1] || '00:00';
            data = new Date(`${ano}-${mes}-${dia}T${horaMinuto}:00`);
        } else {
            data = new Date(dataLocalString);
        }

        if (isNaN(data.getTime())) return null;

        const ano = data.getFullYear();
        const mes = (data.getMonth() + 1).toString().padStart(2, '0');
        const dia = data.getDate().toString().padStart(2, '0');
        const horas = data.getHours().toString().padStart(2, '0');
        const minutos = data.getMinutes().toString().padStart(2, '0');

        return `${ano}-${mes}-${dia}T${horas}:${minutos}:00.000Z`;
    },

    parseDataLocal(valor) {
        if (!valor) return null;
        if (valor instanceof Date) {
            return isNaN(valor.getTime()) ? null : new Date(valor.getFullYear(), valor.getMonth(), valor.getDate());
        }
        const texto = String(valor).trim();
        const matchISO = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (matchISO) {
            return new Date(Number(matchISO[1]), Number(matchISO[2]) - 1, Number(matchISO[3]));
        }
        const matchBR = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (matchBR) {
            return new Date(Number(matchBR[3]), Number(matchBR[2]) - 1, Number(matchBR[1]));
        }
        const fallback = new Date(texto);
        return isNaN(fallback.getTime()) ? null : new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
    },

    formatarMoeda(valor) {
        const num = Number(valor);
        const seguro = Number.isFinite(num) ? num : 0;
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(seguro);
    },

    formatarMoedaCompacta(valor) {
        const num = Number(valor);
        const seguro = Number.isFinite(num) ? num : 0;
        if (Math.abs(seguro) >= 1000) {
            return new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                notation: 'compact',
                maximumFractionDigits: 1
            }).format(seguro);
        }
        return this.formatarMoeda(seguro);
    },

    parseValorMonetario(valor) {
        if (typeof valor === 'number') return Number.isFinite(valor) ? valor : 0;
        if (typeof valor !== 'string') return 0;
        const limpo = valor.replace(/[^\d.,-]/g, '').trim();
        if (!limpo) return 0;
        const normalizado = limpo.includes(',')
            ? limpo.replace(/\./g, '').replace(',', '.')
            : limpo;
        const num = Number(normalizado);
        return Number.isFinite(num) ? num : 0;
    },

    escaparHTML(texto) {
        return String(texto ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    },

    formatarHorasParaHMS(totalHoras) {
        const totalSegundos = Math.floor(totalHoras * 3600);
    
        const horas = Math.floor(totalSegundos / 3600);
        const minutos = Math.floor((totalSegundos % 3600) / 60);
        const segundos = totalSegundos % 60;
    
        return [
        horas.toString().padStart(2, "0"),
        minutos.toString().padStart(2, "0"),
        segundos.toString().padStart(2, "0"),
        ].join(":");
    },

    converteDataUTC(dataString) {
        // const [ano, mes, dia] = dataString.split('-')
    
        // return new Date(Date.UTC(ano, mes - 1, dia))
        const [data, hora] = dataString.split('T');
        const [ano, mes, dia] = data.split('-');
        
        let horaStr = '00';
        let minutoStr = '00';
    
        if (hora) {
            [horaStr, minutoStr] = hora.split(':');
        }
    
        return new Date(Date.UTC(ano, mes - 1, dia, horaStr, minutoStr)).toISOString();
    },
    
    formatarDataBR(valor) {
        if (!valor) return "";
    
        const data = new Date(valor);
        if (isNaN(data)) return "";
    
        return data.toLocaleDateString("pt-BR");
    },

    calculaTempoData(dataTexto) {
        let dataAlvo;
    
        if (!dataTexto) return "";
    
        if (dataTexto instanceof Date) {
            dataAlvo = new Date(dataTexto.getFullYear(), dataTexto.getMonth(), dataTexto.getDate());
        } else if (typeof dataTexto === "string") {
            dataAlvo = this.parseDataLocal(dataTexto);
        } else {
            return "";
        }

        if (!dataAlvo || isNaN(dataAlvo.getTime())) return "";
    
        const agora = new Date();
        // Zera as horas para comparar apenas as datas
        dataAlvo.setHours(0, 0, 0, 0);
        agora.setHours(0, 0, 0, 0);
    
        const diffMs = dataAlvo - agora;
        const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
        const passado = diffDias < 0;
        const dias = Math.abs(diffDias);
    
        const anos = Math.floor(dias / 365);
        const meses = Math.floor((dias % 365) / 30);
    
        let frase = "";
    
        if (dias === 0) {
        frase = "Hoje";
        } else if (dias === 1) {
        frase = passado ? "Ontem" : "Amanhã";
        } else if (anos >= 1) {
        frase = `${passado ? "Há" : "Em"} ${anos} ${anos === 1 ? "ano" : "anos"}`;
        } else if (meses >= 1) {
        frase = `${passado ? "Há" : "Em"} ${meses} ${meses === 1 ? "mês" : "meses"}`;
        } else {
        frase = `${passado ? "Há" : "Em"} ${dias} dias`;
        }
    
        return frase;
    },

    calcularProximaData(base, periodicidade) {
        const data = new Date(base);
    
        switch (periodicidade) {
            case 'Mensal':
                data.setMonth(data.getMonth() + 1);
                break;
    
            case 'Semanal':
                data.setDate(data.getDate() + 7);
                break;
    
            case 'Anual':
                data.setFullYear(data.getFullYear() + 1);
                break;
        }
    
        return data;
    },

    async carregarFormulario(caminho) {
        const res = await fetch(caminho);
        return await res.text();
    },

    limparFormulario(formId, camposExtras = []) {
        const form = document.getElementById(formId);
        if (!form) return;

        form.reset();

        camposExtras.forEach(id => {
            const campo = document.getElementById(id);
            if (campo) campo.value = "";
        });
    },

    popularSelect(dados, elemento, { placeholder = "", valorPadrao = "" } = {}) {
        const selectElement = document.getElementById(elemento);
        if (!selectElement) return;

        selectElement.options.length = 0;

        if (placeholder) {
            const optPlaceholder = new Option(placeholder, "");
            selectElement.add(optPlaceholder);
        }

        (dados || []).forEach(dado => {
            const label = dado.Descricao ?? dado.descricao ?? "";
            const novaOpcao = new Option(label, dado.id);
            selectElement.add(novaOpcao);
        });

        if (valorPadrao !== undefined && valorPadrao !== null && valorPadrao !== "") {
            selectElement.value = String(valorPadrao);
        }
    },

    carregarPagina(pagina) {
        fetch(pagina)
            .then(response => response.text())
            .then(data => {
                document.getElementById("conteudo").innerHTML = data;
            })
            .catch(error => console.error("Erro ao carregar a página:", error));
    },

    abrirMenu() {
        document.getElementById("menuLateral").style.width = "250px";
    },

    fecharMenu() {
        document.getElementById("menuLateral").style.width = "0";
    },

    bufferParaBase64(poster) {
        if (!poster) return null;

        let bytes = null;

        if (
            typeof poster === 'object' &&
            poster.data &&
            Array.isArray(poster.data)
        ) {
            bytes = new Uint8Array(poster.data);
        } else if (poster instanceof Uint8Array) {
            bytes = poster;
        } else {
            return typeof poster === 'string'
                ? poster
                : null;
        }

        let binary = '';

        const tamanhoBloco = 8192;

        for (let i = 0; i < bytes.length; i += tamanhoBloco) {
            const bloco = bytes.subarray(
                i,
                Math.min(i + tamanhoBloco, bytes.length)
            );

            binary += String.fromCharCode(...bloco);
        }

        return btoa(binary);
    },

    renderMiniatura(poster) {
        // Inicia a variável vazia. A prioridade máxima agora é o poster local.
        let fonteImagemFinal = ""; 
        let stringPoster = "";
        
        const imagemConvertida = this.bufferParaBase64(poster);

        // Tenta extrair e decodificar o poster binário do banco primeiro
        if (imagemConvertida) {
            // Cenário A: Se o Sequelize devolveu um objeto contendo o array de dados do Buffer ({type: 'Buffer', data: [...]})
            if (typeof imagemConvertida === 'object' && imagemConvertida.data && Array.isArray(imagemConvertida.data)) {
                const bytes = new Uint8Array(imagemConvertida.data);
                let binary = '';
                const len = bytes.byteLength;
                for (let i = 0; i < len; i++) {
                    binary += String.fromCharCode(bytes[i]);
                }
                stringPoster = btoa(binary).trim();
            } 
            // Cenário B: Se ele veio como uma instância direta de Uint8Array
            else if (imagemConvertida instanceof Uint8Array || imagemConvertida.constructor?.name === "Uint8Array") {
                let binary = '';
                for (let i = 0; i < imagemConvertida.length; i++) {
                    binary += String.fromCharCode(imagemConvertida[i]);
                }
                stringPoster = btoa(binary).trim();
            }
            // Cenário C: Se já for uma string comum de texto (seja o Base64 cru ou uma string salva)
            else if (typeof imagemConvertida === 'string') {
                stringPoster = imagemConvertida.trim();
            }
        }
        
        // Se conseguimos uma string válida do poster e ela NÃO é o erro "[object Object]"
        if (stringPoster && stringPoster !== "" && !stringPoster.includes("[object")) {
            if (
                stringPoster.startsWith("data:image") ||
                stringPoster.startsWith("http") ||
                (stringPoster.startsWith("/") && !stringPoster.startsWith("//"))
            ) {
                fonteImagemFinal = stringPoster;
            } else {
                // Se for o texto Base64 cru gerado do banco, adiciona o prefixo indispensável para renderizar localmente
                fonteImagemFinal = "data:image/jpeg;base64," + stringPoster;
            }
        }

        return fonteImagemFinal;
    }
}

export default utils;