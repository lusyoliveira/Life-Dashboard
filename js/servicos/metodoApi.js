export const urlBase = '/api';

async function extrairMensagemErro(response) {
    const texto = await response.text().catch(() => '');
    if (!texto) {
        return `Falha no servidor (${response.status}${response.statusText ? ` ${response.statusText}` : ''})`;
    }

    try {
        const json = JSON.parse(texto);
        if (Array.isArray(json?.errors) && json.errors.length > 0) {
            return json.errors
                .map((e) => e?.message || e?.msg || String(e))
                .filter(Boolean)
                .join(' · ');
        }
        return json?.error || json?.erro || json?.message || json?.mensagem || json?.detalhes || texto;
    } catch {
        return texto;
    }
}

const api = {
    urlBase,

    async buscarDados(endpoint) {
        try {
            const response = await fetch(`${urlBase}/${endpoint}`);

            if (response.ok) {
                return await response.json();
            }

            const erroMsg = await extrairMensagemErro(response);
            console.error(`Erro ${response.status} em GET ${urlBase}/${endpoint}:`, erroMsg);
            return response.statusText;
        } catch (error) {
            alert('Erro ao buscar dados da API!');
            throw error;
        }
    },

    async buscarDadosPorId(id, endpoint) {
        try {
            const response = await fetch(`${urlBase}/${endpoint}/${id}`);
            if (!response.ok) {
                const erroMsg = await extrairMensagemErro(response);
                console.error(`Erro ${response.status} em GET ${urlBase}/${endpoint}/${id}:`, erroMsg);
                throw new Error(erroMsg);
            }
            return await response.json();
        } catch (error) {
            alert('Erro ao buscar o dado na API!');
            throw error;
        }
    },

    async buscarDadosPorDescricao(descricao, endpoint, limite = 4, pagina = 1) {
        try {
            // Adicionando os parâmetros de paginação na string de consulta da URL
            const query = `${urlBase}/${endpoint}/busca?titulo=${encodeURIComponent(descricao)}&limite=${limite}&pagina=${pagina}`;
            const response = await fetch(query);
            if (!response.ok) {
                const erroMsg = await extrairMensagemErro(response);
                console.error(`Erro ${response.status} em GET ${query}:`, erroMsg);
                throw new Error(erroMsg);
            }
            return await response.json();
        } catch (error) {
            alert('Erro ao buscar o dado na API!');
            throw error;
        }
    },

    async salvarDados(dados, endpoint) {
        const response = await fetch(`${urlBase}/${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dados)
        });

        if (!response.ok) {
            const erroMsg = await extrairMensagemErro(response);
            console.error(`Erro ${response.status} em POST ${urlBase}/${endpoint}:`, erroMsg);
            throw new Error(erroMsg);
        }

        const texto = await response.text();
        return texto ? JSON.parse(texto) : null;
    },

    async atualizarDados(dados, endpoint) {
        const response = await fetch(`${urlBase}/${endpoint}/${dados.id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dados)
        });

        if (!response.ok) {
            const erroMsg = await extrairMensagemErro(response);
            console.error(`Erro ${response.status} em PUT ${urlBase}/${endpoint}/${dados.id}:`, erroMsg);
            throw new Error(erroMsg);
        }

        const texto = await response.text();
        return texto ? JSON.parse(texto) : null;
    },

    async atualizarCampo(dados, endpoint) {
        const response = await fetch(`${urlBase}/${endpoint}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dados)
        });

        if (!response.ok) {
            const erroMsg = await extrairMensagemErro(response);
            console.error(`Erro ${response.status} em PATCH ${urlBase}/${endpoint}:`, erroMsg);
            throw new Error(erroMsg);
        }

        const texto = await response.text();
        return texto ? JSON.parse(texto) : null;
    },

    async excluirDados(id, endpoint) {
        const response = await fetch(`${urlBase}/${endpoint}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            const erroMsg = await extrairMensagemErro(response);
            console.error(`Erro ${response.status} em DELETE ${urlBase}/${endpoint}/${id}:`, erroMsg);
            throw new Error(erroMsg);
        }
    }
};

export default api;