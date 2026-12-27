const contentArea = document.getElementById('content-area');

// 1. Alterado: Agora mapeamos direto a função que importa o arquivo
const pageModules = {
    '/pages/home.html': {
        importar: () => import('/js/main.js'),
        init: 'inicializarHome'
    },
    '/pages/agenda.html': {
        importar: () => import('/js/agenda.js'),
        init: 'inicializarAgenda'
    },
    '/pages/transacoes.html': {
        importar: () => import('/js/transacao.js'),
        init: 'inicializarTransacao'
    },
    '/pages/catalogo.html': {
        importar: () => import('/js/catalogo.js'),
        init: 'inicializarCatalogo'
    },
    '/pages/contatos.html': {
        importar: () => import('/js/contatos.js'),
        init: 'inicializarContatos'
    },
    '/pages/financeiro.html': {
        importar: () => import('/js/financeiro.js'),
        init: 'inicializarFinanceiro'
    },
    '/pages/estudo.html': {
        importar: () => import('/js/estudo.js'),
        init: 'inicializarEstudo'
    },
    '/pages/configuracoes.html': {
        importar: () => import('/js/configuracao.js'),
        init: 'inicializarConfiguracao'
    },
    '/pages/login.html': {
        importar: () => import('/js/login.js'),
        init: 'inicializarLogin'
    },
    '/pages/tarefas.html': {
        importar: () => import('/js/tarefas.js'),
        init: 'inicializarTarefas'
    },
    '/pages/diario.html': {
        importar: () => import('/js/diario.js'),
        init: 'inicializarDiario'
    }
};

async function carregarModulo(url) {
    const moduloConfig = pageModules[url];

    if (!moduloConfig) {
        return;
    }

    // 2. Alterado: Executa a função mapeada acima
    const modulo = await moduloConfig.importar();

    const inicializar = modulo[moduloConfig.init];

    if (typeof inicializar !== 'function') {
        console.error(
            `Função ${moduloConfig.init} não encontrada no módulo.`
        );
        return;
    }

    await inicializar();
};


async function navigateTo(url, addHistory = true) {

    try {

        if (url === '/' || url === '/index.html') {
            url = '/pages/home.html';
        }

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Página não encontrada: ${url}`);
        }

        const html = await response.text();

        contentArea.innerHTML = html;

        if (addHistory) {
            window.history.pushState({}, '', url);
        }

        await carregarModulo(url);

    } catch (error) {

        console.error(error);

        contentArea.innerHTML = `
            <div class="alert alert-danger">
                <h4>Erro ao carregar página</h4>
                <p>${error.message}</p>
            </div>
        `;
    }
}


document.addEventListener('click', event => {

    const link = event.target.closest('[data-link]');

    if (!link) {
        return;
    }

    event.preventDefault();

    const url = link.getAttribute('href');

    if (!url || url === '#') {
        return;
    }

    navigateTo(url);
});


window.addEventListener('popstate', () => {

    let url = window.location.pathname;

    if (url === '/' || url === '/index.html') {
        url = '/pages/home.html';
    }

    navigateTo(url, false);
});


document.addEventListener('DOMContentLoaded', async () => {

    let url = window.location.pathname;

    if (url.startsWith('/auth/callback')) {
        contentArea.innerHTML = '<div class="p-4 text-center"><div class="spinner-border text-primary mb-2"></div><p class="mb-0">Concluindo autenticação com o MyAnimeList...</p></div>';
        try {
            const { default: apiMAL } = await import('/js/integracoes/MyAnimeList.js');
            await apiMAL.processarCallbackOAuth(window.location.search);
            if (window.opener && window.opener !== window) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, window.location.origin);
                window.close();
                return;
            }
            window.history.replaceState({}, '', '/pages/configuracoes.html');
            navigateTo('/pages/configuracoes.html', false);
        } catch (erro) {
            const msg = erro?.message || 'Não foi possível concluir a autenticação com o MyAnimeList.';
            if (window.opener && window.opener !== window) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: msg }, window.location.origin);
                window.close();
                return;
            }
            const alerta = document.createElement('div');
            alerta.className = 'alert alert-danger m-4';
            const tituloErro = document.createElement('h4');
            tituloErro.textContent = 'Erro na autenticação';
            const textoErro = document.createElement('p');
            textoErro.className = 'mb-0';
            textoErro.textContent = msg;
            alerta.append(tituloErro, textoErro);
            contentArea.innerHTML = '';
            contentArea.appendChild(alerta);
        }
        return;
    }

    if (url === '/' || url === '/index.html') {
        url = '/pages/home.html';
    }

    navigateTo(url, false);
});

function normalizarRota(url) {

    if (url === '/' || url === '/index.html') {
        return '/pages/home.html';
    }

    return url;
}