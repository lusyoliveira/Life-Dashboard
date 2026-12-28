import api from "../../servicos/metodoApi.js";
import Configuracao from "./configuracaoModel.js";

export class ConfiguracaoViewModel {
    constructor(endpoint = 'configuracoes') {
    this.endpoint = endpoint;
    this.configuracao = [];
  }

    async obterConfiguracoes() {
       const configuracaoData = await api.buscarDados(this.endpoint);
       const lista = Array.isArray(configuracaoData)
            ? configuracaoData
            : (configuracaoData && typeof configuracaoData === 'object' && configuracaoData.id ? [configuracaoData] : []);

        this.configuracao = lista.map((configuracoes) => {
            const configuracao = new Configuracao(
                configuracoes.id,
                configuracoes.ativaMAL,
                configuracoes.ativaOutlook,
                configuracoes.chaveOutlook,
                configuracoes.ativaGoogle,
                configuracoes.chaveGoogle,
                configuracoes.cidade,
                configuracoes.latitude,
                configuracoes.longitude,
                configuracoes.ativaClima,
                configuracoes.atualizaClima,
                configuracoes.dataContagem,
                configuracoes.descricaoContagem,
                configuracoes.ativaTMDB,
                configuracoes.chaveTMDB,
                configuracoes.salvarImagemCatalogo,
                configuracoes.corSol,
                configuracoes.corPlanetaHora,
                configuracoes.corPlanetaMinuto,
                configuracoes.corPlanetaSegundo,
                configuracoes.ultimaAtualizacaoClima ?? null,
                configuracoes.chaveMAL ?? '',
                configuracoes.usuarioMAL ?? '',
                configuracoes.ultimaSincronizacaoMAL ?? null,
                Boolean(configuracoes.primeiraSincronizacaoMALConcluida),
                configuracoes.usuarioId ?? configuracoes.usuario_id ?? null
            );

            return configuracao;
        });
        return this.configuracao;
    };

    async salvarConfiguracao(configuracao) {
        if (configuracao?.id) {
            await api.atualizarDados(configuracao, this.endpoint);
        } else {
            await api.salvarDados(configuracao, this.endpoint);
        }
        return this.obterConfiguracoes();
    }

    async atualizarCampos(id, campos = {}) {
        if (!id) {
            return null;
        }
        await api.atualizarCampo(campos, `${this.endpoint}/${id}`);
        return this.obterConfiguracoes();
    }
}