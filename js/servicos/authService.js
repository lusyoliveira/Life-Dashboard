const API_AUTH = '/auth';
const HEARTBEAT_INTERVALO_MS = 30 * 1000;

// Token mantido exclusivamente em memória (nunca salvo em localStorage ou sessionStorage)
let tokenEmMemoria = '';
let usuarioAtual = null;
let heartbeatTimer = null;
let listenersVisibilidadeAtivos = false;

export function obterHeadersAuth(extras = {}) {
  const headers = {
    'X-Requested-With': 'LifeDashboard',
    ...extras
  };
  if (tokenEmMemoria && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${tokenEmMemoria}`;
  }
  return headers;
}

export async function fetchAutenticado(url, opcoes = {}) {
  const headers = obterHeadersAuth(opcoes.headers || {});
  const response = await fetch(url, {
    ...opcoes,
    headers,
    credentials: 'same-origin'
  });

  const urlStr = String(url || '');
  const ehRotaAuthPublica =
    urlStr.includes('/auth/login') ||
    urlStr.includes('/auth/register') ||
    urlStr.includes('/auth/forgot-password') ||
    urlStr.includes('/auth/reset-password') ||
    urlStr.includes('/auth/me') ||
    urlStr.includes('/auth/logout');

  if (response.status === 401 && !ehRotaAuthPublica && usuarioAtual) {
    definirEstadoAuth(null, '');
    window.dispatchEvent(new CustomEvent('ld:session-expired'));
  }

  return response;
}

function emitirMudancaAuth() {
  window.dispatchEvent(
    new CustomEvent('ld:auth-change', {
      detail: { usuario: usuarioAtual }
    })
  );
}

function definirEstadoAuth(usuario, token = undefined) {
  usuarioAtual = usuario || null;
  if (token !== undefined) {
    tokenEmMemoria = token || '';
  }
  if (usuarioAtual) {
    iniciarHeartbeat();
  } else {
    pararHeartbeat();
  }
  emitirMudancaAuth();
}

async function lerRespostaJson(response) {
  const texto = await response.text();
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch {
    return { error: texto };
  }
}

async function requisitarJson(url, opcoes = {}) {
  const headers = {
    ...(opcoes.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(opcoes.headers || {})
  };

  const response = await fetchAutenticado(url, {
    ...opcoes,
    headers
  });

  const dados = await lerRespostaJson(response);
  if (!response.ok) {
    const erro = new Error(dados?.error || `Falha na requisição (${response.status}).`);
    erro.status = response.status;
    erro.dados = dados;
    throw erro;
  }
  return dados;
}

function aoMudarVisibilidade() {
  if (!usuarioAtual) return;
  const estado = document.hidden ? 'ausente' : 'online';
  authService.enviarHeartbeat(estado).catch(() => {});
}

function aoFecharPagina() {
  if (!usuarioAtual) return;
  try {
    const headers = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'LifeDashboard'
    };
    if (tokenEmMemoria) {
      headers.Authorization = `Bearer ${tokenEmMemoria}`;
    }
    fetch(`${API_AUTH}/heartbeat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ estado: 'offline' }),
      credentials: 'same-origin',
      keepalive: true
    }).catch(() => {});
  } catch {
    // Ignora erros no encerramento da aba
  }
}

export function iniciarHeartbeat() {
  if (heartbeatTimer) return;
  if (!listenersVisibilidadeAtivos) {
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    window.addEventListener('pagehide', aoFecharPagina);
    listenersVisibilidadeAtivos = true;
  }
  heartbeatTimer = setInterval(() => {
    if (!usuarioAtual) {
      pararHeartbeat();
      return;
    }
    const estado = document.hidden ? 'ausente' : 'online';
    authService.enviarHeartbeat(estado).catch(() => {});
  }, HEARTBEAT_INTERVALO_MS);
}

export function pararHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

export function avaliarForcaSenha(senha = '') {
  const texto = String(senha || '');
  const requisitos = {
    tamanho: texto.length >= 8,
    minuscula: /[a-z]/.test(texto),
    maiuscula: /[A-Z]/.test(texto),
    numero: /\d/.test(texto),
    especial: /[^A-Za-z0-9]/.test(texto)
  };
  let pontos = 0;
  if (requisitos.tamanho) pontos++;
  if (texto.length >= 12) pontos++;
  if (requisitos.minuscula && requisitos.maiuscula) pontos++;
  if (requisitos.numero) pontos++;
  if (requisitos.especial) pontos++;

  const nivel = Math.min(4, Math.max(0, texto.length === 0 ? 0 : pontos - 1));
  const labels = ['Muito fraca', 'Fraca', 'Razoável', 'Forte', 'Muito forte'];
  const classes = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-info', 'bg-success'];

  return {
    requisitos,
    valida: requisitos.tamanho && requisitos.minuscula && requisitos.maiuscula && requisitos.numero,
    nivel,
    percentual: texto.length === 0 ? 0 : Math.max(20, (nivel + 1) * 20),
    label: texto.length === 0 ? '' : labels[nivel],
    classeBarra: classes[nivel]
  };
}

export function gerarIniciais(nome = '') {
  const partes = String(nome || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (partes.length === 0) return 'U';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function escaparHtml(texto = '') {
  const div = document.createElement('div');
  div.textContent = String(texto ?? '');
  return div.innerHTML;
}

export function formatarDataHora(iso) {
  if (!iso) return '—';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatarTempoRelativo(iso) {
  if (!iso) return 'Sem registro';
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms) || ms < 0) return 'Agora mesmo';
  const seg = Math.floor(ms / 1000);
  if (seg < 45) return 'Agora mesmo';
  const min = Math.floor(seg / 60);
  if (min < 60) return `Há ${min} min`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `Há ${hrs} h`;
  const dias = Math.floor(hrs / 24);
  if (dias < 30) return `Há ${dias} dia${dias > 1 ? 's' : ''}`;
  return formatarDataHora(iso);
}

export function rotuloStatusOnline(statusOnline) {
  if (statusOnline === 'online') return 'Online';
  if (statusOnline === 'ausente') return 'Ausente';
  return 'Offline';
}

export function prepararImagemAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Selecione um arquivo de imagem.'));
      return;
    }
    const tiposAceitos = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);
    if (!tiposAceitos.has(file.type)) {
      reject(new Error('Formato não suportado. Use PNG, JPG, WEBP ou GIF.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('A imagem original deve ter no máximo 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('O arquivo selecionado não é uma imagem válida.'));
      img.onload = () => {
        const lado = 320;
        const canvas = document.createElement('canvas');
        canvas.width = lado;
        canvas.height = lado;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const menor = Math.min(img.width, img.height);
        const sx = (img.width - menor) / 2;
        const sy = (img.height - menor) / 2;
        ctx.drawImage(img, sx, sy, menor, menor, 0, 0, lado, lado);
        const mimeSaida = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl =
          mimeSaida === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.86);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const authService = {
  obterUsuarioAtual() {
    return usuarioAtual;
  },

  estaAutenticado() {
    return Boolean(usuarioAtual);
  },

  async verificarSessao() {
    try {
      const dados = await requisitarJson(`${API_AUTH}/me`);
      if (!dados?.usuario) {
        definirEstadoAuth(null, '');
        return null;
      }
      definirEstadoAuth(dados.usuario);
      return dados.usuario;
    } catch {
      definirEstadoAuth(null, '');
      return null;
    }
  },

  async login({ email, senha, lembrarMe = false }) {
    const dados = await requisitarJson(`${API_AUTH}/login`, {
      method: 'POST',
      body: JSON.stringify({ email, senha, lembrarMe })
    });
    definirEstadoAuth(dados.usuario, dados.token);
    return dados;
  },

  async cadastrar({ nome, username, email, senha, confirmarSenha, bio = '', fotoPerfil = '' }) {
    const dados = await requisitarJson(`${API_AUTH}/register`, {
      method: 'POST',
      body: JSON.stringify({ nome, username, email, senha, confirmarSenha, bio, fotoPerfil })
    });
    definirEstadoAuth(dados.usuario, dados.token);
    return dados;
  },

  async logout() {
    try {
      await requisitarJson(`${API_AUTH}/logout`, { method: 'POST' });
    } catch {
      // Continua encerrando estado local mesmo em caso de rede instável
    } finally {
      definirEstadoAuth(null, '');
    }
  },

  async solicitarRecuperacao(email) {
    return requisitarJson(`${API_AUTH}/forgot-password`, {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  async redefinirSenha({ email, codigo, novaSenha, confirmarSenha }) {
    return requisitarJson(`${API_AUTH}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ email, codigo, novaSenha, confirmarSenha })
    });
  },

  async atualizarPerfil(payload) {
    const dados = await requisitarJson(`${API_AUTH}/me`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    definirEstadoAuth(dados.usuario);
    return dados;
  },

  async atualizarFoto(fotoPerfil) {
    const dados = await requisitarJson(`${API_AUTH}/me/avatar`, {
      method: 'PUT',
      body: JSON.stringify({ fotoPerfil })
    });
    definirEstadoAuth(dados.usuario);
    return dados;
  },

  async removerFoto() {
    const dados = await requisitarJson(`${API_AUTH}/me/avatar`, {
      method: 'DELETE'
    });
    definirEstadoAuth(dados.usuario);
    return dados;
  },

  async alterarSenha({ senhaAtual, novaSenha, confirmarSenha, encerrarOutrasSessoes = true }) {
    const dados = await requisitarJson(`${API_AUTH}/me/password`, {
      method: 'PUT',
      body: JSON.stringify({ senhaAtual, novaSenha, confirmarSenha, encerrarOutrasSessoes })
    });
    if (dados.usuario) {
      definirEstadoAuth(dados.usuario);
    }
    return dados;
  },

  async enviarHeartbeat(estado = 'online') {
    if (!usuarioAtual) return null;
    const dados = await requisitarJson(`${API_AUTH}/heartbeat`, {
      method: 'POST',
      body: JSON.stringify({ estado })
    });
    if (usuarioAtual) {
      usuarioAtual = {
        ...usuarioAtual,
        online: dados.online,
        statusOnline: dados.statusOnline,
        ultimoAcesso: dados.ultimoAcesso
      };
      emitirMudancaAuth();
    }
    return dados;
  },

  async listarSessoes() {
    return requisitarJson(`${API_AUTH}/sessions`);
  },

  async revogarSessao(sessionId) {
    return requisitarJson(`${API_AUTH}/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE'
    });
  },

  async revogarOutrasSessoes() {
    return requisitarJson(`${API_AUTH}/sessions`, {
      method: 'DELETE'
    });
  },

  async listarLogsSeguranca() {
    return requisitarJson(`${API_AUTH}/security-logs`);
  },

  async listarUsuariosOnline() {
    return requisitarJson('/usuarios/online');
  }
};

export default authService;
