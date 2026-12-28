import { fetchAutenticado } from "./authService.js";

const urlBase = 'http://localhost:3000';
//const urlBase = ''
const api = {
    async buscarDados(endpoint) {
        
        try {
            const response = await fetchAutenticado(`${urlBase}/${endpoint}`)

            if (response.status === 200) {
                return await response.json()
            } else {
                return response.statusText
            }
        } catch(error)  {
            alert('Erro ao buscar dados da API!')
            throw error
        }
    },
    async buscarDadosPorId(id, endpoint) {
        try {
            const response = await fetchAutenticado(`${urlBase}/${endpoint}/${id}`)
            return await response.json()
        } catch(error)  {
            alert('Erro ao buscar o dado na API!')
            throw error
        }
    },

    async buscarDadosPorDescricao(descricao, endpoint, limite = 4, pagina = 1) {
        try {
            // Adicionando os parâmetros de paginação na string de consulta da URL
            const query = `${urlBase}/${endpoint}/busca?titulo=${encodeURIComponent(descricao)}&limite=${limite}&pagina=${pagina}`;
            const response = await fetchAutenticado(query);
            return await response.json();
        } catch(error)  {
            alert('Erro ao buscar o dado na API!');
            throw error;
        }
    },

    async salvarDados(dados, endpoint) {
        try {
            
            const response = await fetchAutenticado(`${urlBase}/${endpoint}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dados)                
            })
            return await response.json()
        } catch(error) {
            alert('Erro ao salvar dados na API!')
            throw error
        }
    },

    async atualizarDados(dados, endpoint) {
        
        try {
            const response = await fetchAutenticado(`${urlBase}/${endpoint}/${dados.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dados)
            });

            if (!response.ok) {
                const erroTexto = await response.text();
                console.error(`Erro ${response.status} na API:`, erroTexto);
                throw new Error(`Falha no servidor (${response.status})`);
            }

            return await response.json();
        } catch(error) {
            alert('Erro ao atualizar os dados na API!');
            throw error;
        }
    },

   async atualizarCampo(dados, endpoint) {
        try {
            const response = await fetchAutenticado(`${urlBase}/${endpoint}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dados)
            });

            if (!response.ok) {
                const erroTexto = await response.text();
                console.error(`Erro ${response.status} na API:`, erroTexto);
                throw new Error(`Falha no servidor (${response.status})`);
            }

            return await response.json();

        } catch(error) {
            alert('Erro ao atualizar os dados na API!');
            throw error;
        }
    },

    async excluirDados(id, endpoint) {
        try {
            const response = await fetchAutenticado(`${urlBase}/${endpoint}/${id}`, {
                method: "DELETE"
            })
        } catch(error)  {
            alert('Erro ao excluir o dado da API!')
            throw error
        }
    }
};

export default api;