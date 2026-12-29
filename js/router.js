import authService, {
    gerarIniciais,
    rotuloStatusOnline
} from '/js/servicos/authService.js';

const contentArea = document.getElementById('content-area');

// Mapeamento dos módulos de cada página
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
    },
    '/pages/cuidados-pessoais.html': {
        importar: () => import('/js/cuidadosPessoais.js'),
        init: 'inicializarCuidadosPessoais'
    }
};

function normalizarRota(url) {
    if (!url || url === '/' || url === '/index.html') {
        return '/pages/home.html';
    }
    return url;
}

function atualizarModoAuthNaTela(emLogin) {
    document.body.classList.toggle('auth-mode', Boolean(emLogin));
}

function atualizarNavbarUsuario(usuario) {
    const img = document.getElementById('navbar-user-avatar');
    const iniciais = document.getElementById('navbar-user-iniciais');
    const dot = document.getElementById('navbar-user-dot');
    const nome = document.getElementById('navbar-user-nome');
    const status = document.getElementById('navbar-user-status');
    const dropNome = document.getElementById('dropdown-user-nome');
    const dropEmail = document.getElementById('dropdown-user-email');
    const dropStatus = document.getElementById('dropdown-user-status');

    if (!usuario) {
        if (img) {
            img.src = '';
            img.classList.add('d-none');
        }
        if (iniciais) {
            iniciais.textContent = '?';
            iniciais.classList.remove('d-none');
        }
        if (dot) dot.className = 'ld-presence-dot ld-dot-offline';
        if (nome) nome.textContent = 'Conta';
        if (status) status.textContent = 'Offline';
        if (dropNome) dropNome.textContent = 'Não conectado';
        if (dropEmail) dropEmail.textContent = '';
        if (dropStatus) dropStatus.textContent = 'Offline';
        return;
    }

    const estado = usuario.statusOnline || 'offline';
    const rotulo = rotuloStatusOnline(estado);

    if (usuario.fotoPerfil) {
        if (img) {
            img.src = usuario.fotoPerfil;
            img.classList.remove('d-none');
        }
        iniciais?.classList.add('d-none');
    } else {
        if (img) {
            img.src = '';
            img.classList.add('d-none');
        }
        if (iniciais) {
            iniciais.textContent = gerarIniciais(usuario.nome);
            iniciais.classList.remove('d-none');
        }
    }

    if (dot) {
        dot.className = `ld-presence-dot ${
            estado === 'online' ? 'ld-dot-online' : estado === 'ausente' ? 'ld-dot-ausente' : 'ld-dot-offline'
        }`;
        dot.setAttribute('aria-label', rotulo);
    }

    const primeiroNome = String(usuario.nome || '').trim().split(/\s+/)[0] || usuario.username || 'Usuário';
    if (nome) nome.textContent = primeiroNome;
    if (status) status.textContent = rotulo;
    if (dropNome) dropNome.textContent = usuario.nome || 'Usuário';
    if (dropEmail) dropEmail.textContent = usuario.email || `@${usuario.username || ''}`;
    if (dropStatus) dropStatus.textContent = `${rotulo}${usuario.username ? ` · @${usuario.username}` : ''}`;
}

async function carregarModulo(url) {
    const moduloConfig = pageModules[url];
    if (!moduloConfig) return;

    const modulo = await moduloConfig.importar();
    const inicializar = modulo[moduloConfig.init];

    if (typeof inicializar !== 'function') {
        console.error(`Função ${moduloConfig.init} não encontrada no módulo.`);
        return;
    }

    await inicializar();
}

async function navigateTo(url, addHistory = true) {
    try {
        url = normalizarRota(url);

        if (!authService.estaAutenticado() && url !== '/pages/login.html') {
            url = '/pages/login.html';
        }

        if (authService.estaAutenticado() && url === '/pages/login.html') {
            url = '/pages/home.html';
        }

        const ehLogin = url === '/pages/login.html';
        atualizarModoAuthNaTela(ehLogin);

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
        const alerta = document.createElement('div');
        alerta.className = 'alert alert-danger m-4';
        const titulo = document.createElement('h4');
        titulo.textContent = 'Erro ao carregar página';
        const detalhe = document.createElement('p');
        detalhe.className = 'mb-0';
        detalhe.textContent = error?.message || 'Erro inesperado.';
        alerta.append(titulo, detalhe);
        contentArea.innerHTML = '';
        contentArea.appendChild(alerta);
    }
}

document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-link]');
    if (!link) return;

    event.preventDefault();
    const url = link.getAttribute('href');
    if (!url || url === '#') return;

    navigateTo(url);
});

window.addEventListener('popstate', () => {
    navigateTo(window.location.pathname, false);
});

window.addEventListener('ld:auth-change', (event) => {
    atualizarNavbarUsuario(event.detail?.usuario || null);
});

window.addEventListener('ld:auth-success', () => {
    atualizarNavbarUsuario(authService.obterUsuarioAtual());
    window.history.replaceState({}, '', '/pages/home.html');
    navigateTo('/pages/home.html', false);
});

window.addEventListener('ld:session-expired', () => {
    atualizarNavbarUsuario(null);
    window.history.replaceState({}, '', '/pages/login.html');
    navigateTo('/pages/login.html', false);
});

function configurarAcoesNavbar() {
    document.getElementById('btn-logout-navbar')?.addEventListener('click', async () => {
        await authService.logout();
        atualizarNavbarUsuario(null);
        window.history.replaceState({}, '', '/pages/login.html');
        navigateTo('/pages/login.html', false);
    });

    const btnTema = document.getElementById('btn-alternar-tema');
    const labelTema = document.getElementById('label-alternar-tema');
    const aplicarRotuloTema = () => {
        const atual = document.documentElement.getAttribute('data-bs-theme') || 'dark';
        if (labelTema) {
            labelTema.textContent = atual === 'dark' ? 'Modo Claro' : 'Modo Escuro';
        }
    };
    aplicarRotuloTema();
    btnTema?.addEventListener('click', () => {
        const atual = document.documentElement.getAttribute('data-bs-theme') || 'dark';
        const proximo = atual === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-bs-theme', proximo);
        aplicarRotuloTema();
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    configurarAcoesNavbar();

    let url = window.location.pathname;

    if (url.startsWith('/auth/callback')) {
        contentArea.innerHTML = '<div class="p-4 text-center"><div class="spinner-border text-primary mb-2"></div><p class="mb-0">Concluindo autenticação com o MyAnimeList...</p></div>';
        const { default: apiMAL } = await import('/js/integracoes/MyAnimeList.js');
        const ehPopup = Boolean(window.opener && window.opener !== window);

        const notificarOpener = (payload) => {
            if (!ehPopup) return;
            try {
                window.opener.postMessage(payload, window.location.origin);
            } catch {
                // Fallback via localStorage já gravado
            }
        };

        try {
            await apiMAL.processarCallbackOAuth(window.location.search);
            apiMAL.salvarResultadoOAuth({ ok: true });
            notificarOpener({ type: 'OAUTH_AUTH_SUCCESS' });
            if (ehPopup) {
                window.close();
                return;
            }
            window.history.replaceState({}, '', '/pages/configuracoes.html');
            await authService.verificarSessao();
            navigateTo('/pages/configuracoes.html', false);
        } catch (erro) {
            const msg = erro?.message || 'Não foi possível concluir a autenticação com o MyAnimeList.';
            apiMAL.salvarResultadoOAuth({ ok: false, error: msg });
            notificarOpener({ type: 'OAUTH_AUTH_ERROR', error: msg });

            const alerta = document.createElement('div');
            alerta.className = 'alert alert-danger m-4';
            const tituloErro = document.createElement('h4');
            tituloErro.className = 'alert-heading';
            tituloErro.textContent = 'Erro na autenticação';
            const textoErro = document.createElement('p');
            textoErro.textContent = msg;
            alerta.append(tituloErro, textoErro);

            if (ehPopup) {
                const btnFechar = document.createElement('button');
                btnFechar.type = 'button';
                btnFechar.className = 'btn btn-outline-danger btn-sm';
                btnFechar.textContent = 'Fechar janela';
                btnFechar.addEventListener('click', () => window.close());
                alerta.appendChild(btnFechar);
            } else {
                const btnVoltar = document.createElement('button');
                btnVoltar.type = 'button';
                btnVoltar.className = 'btn btn-outline-secondary btn-sm';
                btnVoltar.textContent = 'Voltar para Configurações';
                btnVoltar.addEventListener('click', () => {
                    window.history.replaceState({}, '', '/pages/configuracoes.html');
                    navigateTo('/pages/configuracoes.html', false);
                });
                alerta.appendChild(btnVoltar);
            }

            contentArea.innerHTML = '';
            contentArea.appendChild(alerta);
        }
        return;
    }

    const usuario = await authService.verificarSessao();
    atualizarNavbarUsuario(usuario);

    if (!usuario) {
        window.history.replaceState({}, '', '/pages/login.html');
        await navigateTo('/pages/login.html', false);
        return;
    }

    url = normalizarRota(url);
    if (url === '/pages/login.html') {
        url = '/pages/home.html';
        window.history.replaceState({}, '', url);
    }

    await navigateTo(url, false);
});