import { ConfiguracaoViewModel } from '../modulos/configuracoes/ConfiguracaoViewModel.js';
import api from '../servicos/metodoApi.js';

const MAL_API_BASE = '/mal-api';
const MAL_OAUTH_BASE = '/mal-oauth';
const MAL_AUTHORIZE_URL = 'https://myanimelist.net/v1/oauth2/authorize';
const STORAGE_SESSION_KEY = 'mal_oauth_session';
const STORAGE_PENDING_KEY = 'mal_oauth_pending';
const STORAGE_RESULT_KEY = 'mal_oauth_result';
const UM_DIA_MS = 24 * 60 * 60 * 1000;
const MAX_PAGINAS_SYNC = 50;

const CAMPOS_ANIME =
  'list_status{status,score,num_episodes_watched,is_rewatching,start_date,finish_date,num_times_rewatched,updated_at},main_picture,alternative_titles,mean,num_episodes,synopsis,popularity,start_date,media_type';
const CAMPOS_MANGA =
  'list_status{status,score,num_chapters_read,num_volumes_read,is_rereading,start_date,finish_date,num_times_reread,updated_at},main_picture,alternative_titles,mean,num_chapters,num_volumes,synopsis,popularity,start_date,media_type';

let sincronizacaoEmAndamento = false;

function normalizarTexto(texto = '') {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function normalizarIdMAL(valor) {
  const limpo = String(valor ?? '').trim();
  return /^\d+$/.test(limpo) ? limpo : '';
}

function paraInteiroMAL(valor) {
  const limpo = normalizarIdMAL(valor);
  return limpo ? Number.parseInt(limpo, 10) : null;
}

function extrairIdMAL(item) {
  if (!item || typeof item !== 'object') return '';
  return (
    normalizarIdMAL(item.IdMAL) ||
    normalizarIdMAL(item.id_mal) ||
    normalizarIdMAL(item.idMAL) ||
    normalizarIdMAL(item.mal_id) ||
    ''
  );
}

function itemAlteradoNoMAL(existente, convertido) {
  if (!existente || !convertido) return false;

  const idAtual = extrairIdMAL(existente);
  if (!idAtual || idAtual !== convertido.id_mal) return true;

  const statusAtual = String(existente.statusId ?? existente.Status?.id ?? '');
  if (statusAtual !== String(convertido.statusId ?? '')) return true;

  const numIgual = (a, b) => Number(a || 0) === Number(b || 0);
  if (!numIgual(existente.assistidos ?? existente.Assistidos, convertido.assistidos)) return true;
  if (!numIgual(existente.episodios ?? existente.Episodios, convertido.episodios)) return true;
  if (!numIgual(existente.temporadas ?? existente.Temporadas, convertido.temporadas)) return true;
  if (!numIgual(existente.score ?? existente.Score, convertido.score)) return true;
  if (!numIgual(existente.vezes ?? existente.Vezes, convertido.vezes)) return true;

  const inicioAtual = formatarDataParaMAL(existente.inicio ?? existente.Inicio);
  const fimAtual = formatarDataParaMAL(existente.fim ?? existente.Fim);
  if (inicioAtual !== formatarDataParaMAL(convertido.inicio)) return true;
  if (fimAtual !== formatarDataParaMAL(convertido.fim)) return true;

  return false;
}

function extrairListaResposta(res) {
  if (Array.isArray(res)) return res;
  if (!res || typeof res !== 'object') return [];
  if (Array.isArray(res.dados)) return res.dados;
  if (Array.isArray(res.registros)) return res.registros;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.items)) return res.items;
  if (res.registro && typeof res.registro === 'object') return [res.registro];
  return [];
}

function dataMALParaISO(dataYYYYMMDD) {
  if (!dataYYYYMMDD || typeof dataYYYYMMDD !== 'string') return '';
  const limpo = dataYYYYMMDD.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
    return `${limpo}T12:00:00.000Z`;
  }
  const dt = new Date(limpo);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

function sanitizarUrlExterna(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

function normalizarDataMAL(valor) {
  if (!valor) return { data: null, year: null };
  const texto = String(valor).trim();
  const matchCompleto = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matchCompleto) {
    return {
      data: `${matchCompleto[1]}-${matchCompleto[2]}-${matchCompleto[3]}`,
      year: Number(matchCompleto[1])
    };
  }
  const matchAnoMes = texto.match(/^(\d{4})-(\d{2})/);
  if (matchAnoMes) {
    return {
      data: `${matchAnoMes[1]}-${matchAnoMes[2]}-01`,
      year: Number(matchAnoMes[1])
    };
  }
  const matchAno = texto.match(/^(\d{4})$/);
  if (matchAno) {
    return { data: null, year: Number(matchAno[1]) };
  }
  return { data: null, year: null };
}

function formatarDataParaMAL(valor) {
  if (!valor) return '';
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10);
  }
  const texto = String(valor).trim();
  const match = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
}

function gerarStringSegura(bytes = 48) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  let bin = '';
  for (let i = 0; i < arr.length; i++) {
    bin += String.fromCharCode(arr[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function lerSessaoLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.accessToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

function salvarSessaoLocal(sessao) {
  const expiresInMs = Math.max(60, Number(sessao.expiresIn) || 3600) * 1000;
  const dados = {
    accessToken: String(sessao.accessToken || ''),
    refreshToken: sessao.refreshToken ? String(sessao.refreshToken) : '',
    username: sessao.username ? String(sessao.username) : '',
    tokenExpiresAt: sessao.tokenExpiresAt || Date.now() + expiresInMs
  };
  localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(dados));
  return dados;
}

function limparSessaoLocal() {
  localStorage.removeItem(STORAGE_SESSION_KEY);
}

function salvarPendenteOAuth(dados) {
  const serializado = JSON.stringify(dados);
  localStorage.setItem(STORAGE_PENDING_KEY, serializado);
  try {
    sessionStorage.setItem(STORAGE_PENDING_KEY, serializado);
  } catch {
    // Fallback opcional
  }
}

function lerPendenteOAuth() {
  const tentarLer = (storage) => {
    try {
      const raw = storage.getItem(STORAGE_PENDING_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state || !parsed.codeVerifier) return null;
      if (parsed.expiresAt && parsed.expiresAt <= Date.now()) {
        storage.removeItem(STORAGE_PENDING_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };
  return tentarLer(localStorage) || tentarLer(sessionStorage);
}

function limparPendenteOAuth() {
  localStorage.removeItem(STORAGE_PENDING_KEY);
  try {
    sessionStorage.removeItem(STORAGE_PENDING_KEY);
  } catch {
    // Ignora
  }
}

function salvarResultadoOAuth(resultado) {
  try {
    localStorage.setItem(
      STORAGE_RESULT_KEY,
      JSON.stringify({
        ok: Boolean(resultado?.ok),
        error: resultado?.error ? String(resultado.error) : '',
        ts: Date.now()
      })
    );
  } catch {
    // Ignora indisponibilidade de storage
  }
}

function consumirResultadoOAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_RESULT_KEY);
    if (!raw) return null;
    localStorage.removeItem(STORAGE_RESULT_KEY);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.ts && Date.now() - parsed.ts > 5 * 60 * 1000) return null;
    return parsed;
  } catch {
    localStorage.removeItem(STORAGE_RESULT_KEY);
    return null;
  }
}

function validarProximaPaginaMAL(nextUrl) {
  if (!nextUrl || typeof nextUrl !== 'string') return null;
  try {
    const parsed = new URL(nextUrl);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'api.myanimelist.net') {
      return null;
    }
    if (!parsed.pathname.startsWith('/v2/')) {
      return null;
    }
    const caminhoRelativo = parsed.pathname.replace(/^\/v2/, '');
    return `${MAL_API_BASE}${caminhoRelativo}${parsed.search}`;
  } catch {
    return null;
  }
}

async function carregarConfiguracaoAtual(configuracao = null) {
  if (configuracao) return configuracao;
  const cfvm = new ConfiguracaoViewModel();
  const lista = await cfvm.obterConfiguracoes();
  return Array.isArray(lista) ? lista[0] : null;
}

async function verificarRespostaProxyJSON(resp, contexto = 'MyAnimeList') {
  const contentType = resp.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `O proxy "${MAL_API_BASE}" não está configurado em vite.config.js (retornou HTML em vez de JSON ao consultar ${contexto}).`
    );
  }
  const data = await resp.json().catch(() => null);
  if (!resp.ok) {
    const detalhe = data?.message || data?.error || `HTTP ${resp.status}`;
    throw new Error(`Erro ao consultar ${contexto} (${detalhe}).`);
  }
  return data;
}

function ehDescricaoPlaceholder(descricao = '') {
  const norm = normalizarTexto(descricao);
  return (
    !norm ||
    norm === 'desconhecido' ||
    norm === 'desconhecida' ||
    norm === 'sem tipo' ||
    norm === 'sem status'
  );
}

function resolverMediaTypePorDescricao(descricao = '') {
  const norm = normalizarTexto(descricao);
  if (norm.includes('manga') || norm.includes('novel') || norm.includes('livro') || norm.includes('book')) {
    return 'manga';
  }
  if (norm.includes('anime')) {
    return 'anime';
  }
  return null;
}

function extrairIdReferencia(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  if (typeof valor === 'object') {
    return valor.id !== null && valor.id !== undefined ? String(valor.id) : '';
  }
  return String(valor);
}

async function resolverDescricaoTipoEStatus(item) {
  let tipoDesc = String(item?.Tipo?.descricao || item?.tipoDescricao || '').trim();
  let statusDesc = String(item?.Status?.descricao || item?.statusDescricao || '').trim();

  const tipoId = extrairIdReferencia(item?.tipoId ?? item?.Tipo);
  const statusId = extrairIdReferencia(item?.statusId ?? item?.Status);

  const precisaBuscarTipo = ehDescricaoPlaceholder(tipoDesc) && Boolean(tipoId);
  const precisaBuscarStatus = ehDescricaoPlaceholder(statusDesc) && Boolean(statusId);

  if (precisaBuscarTipo || precisaBuscarStatus) {
    const [tiposRaw, statusRaw] = await Promise.all([
      precisaBuscarTipo ? api.buscarDados('tipos').catch(() => []) : Promise.resolve([]),
      precisaBuscarStatus ? api.buscarDados('status').catch(() => []) : Promise.resolve([])
    ]);

    if (precisaBuscarTipo) {
      const listaTipos = extrairListaResposta(tiposRaw);
      const encontrado = listaTipos.find((t) => String(t?.id) === tipoId);
      if (encontrado?.descricao) {
        tipoDesc = String(encontrado.descricao).trim();
      }
    }
    if (precisaBuscarStatus) {
      const listaStatus = extrairListaResposta(statusRaw);
      const encontrado = listaStatus.find((s) => String(s?.id) === statusId);
      if (encontrado?.descricao) {
        statusDesc = String(encontrado.descricao).trim();
      }
    }
  }

  return { tipoDesc, statusDesc };
}

function resolverMediaTypeDoItem(item, tiposLista = []) {
  const descDireta = item?.Tipo?.descricao || item?.tipoDescricao || '';
  if (!ehDescricaoPlaceholder(descDireta)) {
    return resolverMediaTypePorDescricao(descDireta);
  }
  const tipoId = extrairIdReferencia(item?.tipoId ?? item?.Tipo);
  if (tipoId && Array.isArray(tiposLista)) {
    const encontrado = tiposLista.find((t) => String(t?.id) === tipoId);
    if (encontrado?.descricao) {
      return resolverMediaTypePorDescricao(encontrado.descricao);
    }
  }
  return null;
}

function mapearStatusMALParaCatalogo(listStatus, refs) {
  const statusMAL = normalizarTexto(listStatus?.status);
  const repetindo = Boolean(listStatus?.is_rewatching || listStatus?.is_rereading);

  if (repetindo && refs.statusReassistindo) return refs.statusReassistindo.id;
  switch (statusMAL) {
    case 'watching':
    case 'reading':
      return refs.statusAssistindo.id;
    case 'completed':
      return refs.statusCompleto.id;
    case 'on_hold':
      return refs.statusPausado.id;
    case 'dropped':
      return refs.statusDropado.id;
    case 'plan_to_watch':
    case 'plan_to_read':
    default:
      return refs.statusPlanejando.id;
  }
}

function mapearStatusCatalogoParaMAL(statusDescricao, mediaType) {
  const norm = normalizarTexto(statusDescricao);
  const ehManga = mediaType === 'manga';

  if (norm.includes('re-assist') || norm.includes('reassist') || norm.includes('relendo')) {
    return { status: ehManga ? 'reading' : 'watching', repetindo: true };
  }
  if (norm.includes('assistindo') || norm.includes('lendo')) {
    return { status: ehManga ? 'reading' : 'watching', repetindo: false };
  }
  if (norm.includes('complet') || norm.includes('conclu')) {
    return { status: 'completed', repetindo: false };
  }
  if (norm.includes('pausad') || norm.includes('espera')) {
    return { status: 'on_hold', repetindo: false };
  }
  if (norm.includes('drop') || norm.includes('cancel') || norm.includes('abandon')) {
    return { status: 'dropped', repetindo: false };
  }
  return { status: ehManga ? 'plan_to_read' : 'plan_to_watch', repetindo: false };
}

async function obterAccessTokenValido(config) {
  if (!config?.ativaMAL) return null;

  const sessao = lerSessaoLocal();
  if (!sessao?.accessToken) return null;

  if (sessao.tokenExpiresAt && Date.now() >= sessao.tokenExpiresAt - 60_000 && sessao.refreshToken) {
    const clientId = String(config.chaveMAL || '').trim();
    if (!clientId) return null;

    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: sessao.refreshToken,
      client_id: clientId
    });

    try {
      const resp = await fetch(`${MAL_OAUTH_BASE}/token`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      if (!data?.access_token) return null;
      salvarSessaoLocal({
        accessToken: data.access_token,
        refreshToken: data.refresh_token || sessao.refreshToken,
        expiresIn: data.expires_in,
        username: sessao.username
      });
      return data.access_token;
    } catch {
      return null;
    }
  }

  return sessao.accessToken;
}

async function garantirReferenciais() {
  const [tiposRaw, statusRaw, plataformasRaw] = await Promise.all([
    api.buscarDados('tipos'),
    api.buscarDados('status'),
    api.buscarDados('plataformas')
  ]);

  const tipos = [...extrairListaResposta(tiposRaw)];
  const status = [...extrairListaResposta(statusRaw)];
  const plataformas = [...extrairListaResposta(plataformasRaw)];

  const buscarOuCriarTipo = async (descricao) => {
    const alvo = normalizarTexto(descricao);
    let existente = tipos.find(
      (t) => normalizarTexto(t.tipo) === 'catalogo' && normalizarTexto(t.descricao) === alvo
    );
    if (!existente) {
      const criado = await api.salvarDados({ descricao, tipo: 'Catalogo' }, 'tipos');
      existente = criado?.registro || criado;
      if (existente) tipos.push(existente);
    }
    return existente;
  };

  const buscarOuCriarPlataforma = async (descricao) => {
    const alvo = normalizarTexto(descricao);
    let existente = plataformas.find(
      (p) => normalizarTexto(p.tipo) === 'catalogo' && normalizarTexto(p.descricao) === alvo
    );
    if (!existente) {
      const criado = await api.salvarDados({ descricao, tipo: 'Catalogo' }, 'plataformas');
      existente = criado?.registro || criado;
      if (existente) plataformas.push(existente);
    }
    return existente;
  };

  const buscarOuCriarStatus = async (predicado, fallbackDesc) => {
    let encontrado = status.find((s) => normalizarTexto(s.tipo) === 'catalogo' && predicado(s));
    if (!encontrado) {
      const criado = await api.salvarDados({ descricao: fallbackDesc, tipo: 'Catalogo' }, 'status');
      encontrado = criado?.registro || criado;
      if (encontrado) status.push(encontrado);
    }
    return encontrado;
  };

  const [
    tipoAnime,
    tipoManga,
    tipoLivro,
    plataformaMAL,
    statusAssistindo,
    statusReassistindo,
    statusPlanejando,
    statusCompleto,
    statusPausado,
    statusDropado
  ] = await Promise.all([
    buscarOuCriarTipo('Anime'),
    buscarOuCriarTipo('Mangá'),
    buscarOuCriarTipo('Livro'),
    buscarOuCriarPlataforma('MyAnimeList'),
    buscarOuCriarStatus((s) => {
      const n = normalizarTexto(s.descricao);
      return n === 'assistindo' || n === 'lendo';
    }, 'Assistindo'),
    buscarOuCriarStatus((s) => {
      const n = normalizarTexto(s.descricao);
      return n.includes('re-assist') || n.includes('reassist') || n.includes('relendo');
    }, 'Re-Assistindo'),
    buscarOuCriarStatus((s) => normalizarTexto(s.descricao).includes('planej'), 'Planejando'),
    buscarOuCriarStatus((s) => {
      const n = normalizarTexto(s.descricao);
      return n.includes('complet') || n.includes('conclu');
    }, 'Completo'),
    buscarOuCriarStatus((s) => normalizarTexto(s.descricao).includes('pausad'), 'Pausado'),
    buscarOuCriarStatus((s) => normalizarTexto(s.descricao).includes('drop'), 'Dropado')
  ]);

  return {
    tipos,
    status,
    tipoAnime,
    tipoManga,
    tipoLivro,
    plataformaMAL,
    statusAssistindo,
    statusReassistindo,
    statusPlanejando,
    statusCompleto,
    statusPausado,
    statusDropado
  };
}

async function buscarListaCompleta(mediaType, { accessToken, clientId, username, config }) {
  if (!config?.ativaMAL) {
    return { skipped: true, reason: 'desativado', itens: [] };
  }

  const campos = mediaType === 'manga' ? CAMPOS_MANGA : CAMPOS_ANIME;
  const endpointLista = mediaType === 'manga' ? 'mangalist' : 'animelist';

  const headers = { Accept: 'application/json' };
  let urlAtual = null;

  if (accessToken) {
    urlAtual = `${MAL_API_BASE}/users/@me/${endpointLista}?fields=${encodeURIComponent(campos)}&limit=100&nsfw=true`;
    headers.Authorization = `Bearer ${accessToken}`;
  } else if (clientId && username) {
    const userSafe = encodeURIComponent(String(username).trim());
    urlAtual = `${MAL_API_BASE}/users/${userSafe}/${endpointLista}?fields=${encodeURIComponent(campos)}&limit=100&nsfw=true`;
    headers['X-MAL-CLIENT-ID'] = clientId;
  } else {
    throw new Error('Informe o Client ID e o usuário do MyAnimeList (ou conecte sua conta via OAuth).');
  }

  const todosItens = [];
  let paginas = 0;

  while (urlAtual && paginas < MAX_PAGINAS_SYNC) {
    paginas++;
    const resp = await fetch(urlAtual, { headers });
    const body = await verificarRespostaProxyJSON(
      resp,
      `lista de ${mediaType === 'manga' ? 'mangás' : 'animes'} no MyAnimeList`
    );
    const registros = Array.isArray(body?.data) ? body.data : [];
    todosItens.push(...registros);
    urlAtual = validarProximaPaginaMAL(body?.paging?.next);
  }

  return { skipped: false, itens: todosItens };
}

function converterEntradaMALParaCatalogo(entrada, mediaType, refs) {
  const node = entrada?.node || {};
  const listStatus = entrada?.list_status || {};
  const idMAL = normalizarIdMAL(node.id);
  if (!idMAL) return null;

  const ehManga = mediaType === 'manga';
  const capa = sanitizarUrlExterna(node.main_picture?.large || node.main_picture?.medium || '');
  const titulo = String(node.title || '').trim();
  const tituloOriginal = String(node.alternative_titles?.ja || node.alternative_titles?.en || '').trim();

  const { data: firstAirDate, year } = normalizarDataMAL(node.start_date);
  const { data: inicio } = normalizarDataMAL(listStatus.start_date);
  const { data: fim } = normalizarDataMAL(listStatus.finish_date);

  // MAL API v2 não expõe "data de adição à lista" em list_status (apenas start_date, finish_date e updated_at).
  // Prioridade solicitada: 1) created_at se existir em list_status, 2) data fim (finish_date), 3) data de hoje.
  const { data: criadoNaLista } = normalizarDataMAL(listStatus.created_at || listStatus.added_at);
  const adicao = dataMALParaISO(criadoNaLista || fim) || new Date().toISOString();

  const totalUnidades = ehManga
    ? Math.max(0, Math.round(Number(node.num_chapters) || 0))
    : Math.max(0, Math.round(Number(node.num_episodes) || 0));
  const lidosOuAssistidos = ehManga
    ? Math.max(0, Math.round(Number(listStatus.num_chapters_read) || 0))
    : Math.max(0, Math.round(Number(listStatus.num_episodes_watched) || 0));

  // Reaproveita temporadas para volumes de mangá
  const volumesOuTemporadas = ehManga
    ? Math.max(0, Math.round(Number(node.num_volumes) || Number(listStatus.num_volumes_read) || 0))
    : 0;

  const vezesBruto = ehManga
    ? Number(listStatus.num_times_reread) || 0
    : Number(listStatus.num_times_rewatched) || 0;
  const statusId = mapearStatusMALParaCatalogo(listStatus, refs);
  const vezes =
    String(statusId) === String(refs.statusCompleto.id) && vezesBruto === 0
      ? 1
      : Math.max(0, Math.round(vezesBruto));

  const notaPessoal = Math.min(10, Math.max(0, Number(listStatus.score) || 0));
  const notaMediaMAL = Math.min(10, Math.max(0, Number(Number(node.mean || 0).toFixed(1))));
  const popularidade = Math.max(0, Number(node.popularity) || 0);

  return {
    titulo,
    original_name: tituloOriginal,
    capa,
    poster_path: capa,
    tipoId: ehManga ? refs.tipoManga.id : refs.tipoAnime.id,
    statusId,
    plataformaId: refs.plataformaMAL.id,
    inicio,
    fim,
    adicao,
    // Reaproveita episódios/assistidos para capítulos/lidos em mangá
    episodios: totalUnidades > 0 ? totalUnidades : lidosOuAssistidos,
    assistidos: lidosOuAssistidos,
    temporadas: volumesOuTemporadas,
    score: notaPessoal,
    vezes,
    IdMAL: paraInteiroMAL(idMAL),
    id_mal: idMAL,
    id_tmdb: '',
    overview: String(node.synopsis || '').trim(),
    popularity: popularidade,
    first_air_date: firstAirDate,
    year,
    vote_average: notaMediaMAL
  };
}

const apiMAL = {
  STORAGE_SESSION_KEY,
  STORAGE_RESULT_KEY,

  salvarResultadoOAuth,
  consumirResultadoOAuth,

  obterRedirectUri() {
    return `${window.location.origin}/auth/callback`;
  },

  async obterStatus(configuracao = null) {
    const config = await carregarConfiguracaoAtual(configuracao);
    const sessao = lerSessaoLocal();
    const clientId = String(config?.chaveMAL || '').trim();
    const usuario = sessao?.username || String(config?.usuarioMAL || '').trim();

    return {
      connected: Boolean(sessao?.accessToken),
      username: usuario,
      ativaMAL: Boolean(config?.ativaMAL),
      temClientId: Boolean(clientId),
      ultimaSincronizacaoMAL: config?.ultimaSincronizacaoMAL || null,
      primeiraSincronizacaoMALConcluida: Boolean(config?.primeiraSincronizacaoMALConcluida),
      redirectUri: apiMAL.obterRedirectUri()
    };
  },

  async obterUrlOAuth(configuracao = null) {
    const config = await carregarConfiguracaoAtual(configuracao);
    if (!config?.ativaMAL) {
      throw new Error('Ative e salve a integração com o MyAnimeList antes de conectar sua conta.');
    }

    const clientId = String(config?.chaveMAL || '').trim();
    if (!clientId) {
      throw new Error('Informe e salve o Client ID do MyAnimeList antes de conectar.');
    }

    const state = gerarStringSegura(24);
    const codeVerifier = gerarStringSegura(48); // 64 chars (RFC 7636)
    const redirectUri = apiMAL.obterRedirectUri();

    localStorage.removeItem(STORAGE_RESULT_KEY);
    salvarPendenteOAuth({
      state,
      codeVerifier,
      redirectUri,
      clientId,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      code_challenge: codeVerifier,
      code_challenge_method: 'plain',
      state,
      redirect_uri: redirectUri
    });

    return `${MAL_AUTHORIZE_URL}?${params.toString()}`;
  },

  async processarCallbackOAuth(search = window.location.search) {
    const query = new URLSearchParams(search);
    const error = query.get('error');
    const errorDescription = query.get('error_description') || query.get('message') || query.get('hint');
    const code = query.get('code');
    const state = query.get('state');

    const pendente = lerPendenteOAuth();
    limparPendenteOAuth();

    if (error) {
      throw new Error(errorDescription || error || 'Autorização negada pelo MyAnimeList.');
    }
    if (!code || !state || !pendente || pendente.state !== state) {
      throw new Error('Estado OAuth inválido ou expirado. Tente conectar novamente.');
    }

    const config = await carregarConfiguracaoAtual();
    if (!config?.ativaMAL) {
      throw new Error('Integração com MyAnimeList está desativada.');
    }

    const params = new URLSearchParams({
      client_id: pendente.clientId,
      code,
      code_verifier: pendente.codeVerifier,
      grant_type: 'authorization_code',
      redirect_uri: pendente.redirectUri
    });

    const resp = await fetch(`${MAL_OAUTH_BASE}/token`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params
    });

    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        `O proxy "${MAL_OAUTH_BASE}" não está configurado em vite.config.js para concluir o login OAuth.`
      );
    }

    const tokenData = await resp.json().catch(() => ({}));
    if (!resp.ok || !tokenData?.access_token) {
      const msg = tokenData?.message || tokenData?.error || `HTTP ${resp.status}`;
      throw new Error(
        `Falha ao trocar código por token (${msg}). Se seu app no MyAnimeList exigir Client Secret (tipo Web), use um app do tipo Public/Other para autenticar direto no navegador.`
      );
    }

    let username = String(config.usuarioMAL || '').trim();
    try {
      const perfilResp = await fetch(`${MAL_API_BASE}/users/@me`, {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/json'
        }
      });
      if (perfilResp.ok) {
        const perfil = await perfilResp.json();
        if (perfil?.name) {
          username = String(perfil.name).trim();
          if (config.id) {
            await api.atualizarCampo({ usuarioMAL: username }, `configuracoes/${config.id}`);
          }
        }
      }
    } catch {
      // Segue mesmo se o perfil não retornar
    }

    return salvarSessaoLocal({
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || '',
      expiresIn: tokenData.expires_in,
      username
    });
  },

  async desconectar() {
    limparSessaoLocal();
    return { ok: true };
  },

  async sincronizar(modo = 'novos', configuracao = null) {
    const config = await carregarConfiguracaoAtual(configuracao);
    if (!config || !Boolean(config.ativaMAL)) {
      return {
        ok: false,
        skipped: true,
        reason: 'desativado',
        mensagem: 'Integração com MyAnimeList está desativada. Nenhuma requisição foi feita.'
      };
    }

    if (sincronizacaoEmAndamento) {
      return {
        ok: false,
        skipped: true,
        reason: 'em_andamento',
        mensagem: 'Já existe uma sincronização do MyAnimeList em andamento.'
      };
    }

    const clientId = String(config.chaveMAL || '').trim();
    const accessToken = await obterAccessTokenValido(config);
    const sessao = lerSessaoLocal();
    const username = sessao?.username || String(config.usuarioMAL || '').trim();

    if (!accessToken && (!clientId || !username)) {
      return {
        ok: false,
        skipped: true,
        reason: 'credenciais_ausentes',
        mensagem: 'Informe o Client ID e o usuário do MyAnimeList (ou conecte sua conta via OAuth).'
      };
    }

    sincronizacaoEmAndamento = true;
    try {
      const [resAnime, resManga, refs, catalogoAtualRaw] = await Promise.all([
        buscarListaCompleta('anime', { accessToken, clientId, username, config }),
        buscarListaCompleta('manga', { accessToken, clientId, username, config }),
        garantirReferenciais(),
        api.buscarDados('catalogo')
      ]);

      const catalogoAtual = extrairListaResposta(catalogoAtualRaw);
      const mapaPorIdMAL = new Map();
      const mapaPorTituloETipo = new Map();

      const registrarNoMapa = (item, mediaTypeHint = null) => {
        if (!item || typeof item !== 'object') return;
        const idMalItem = extrairIdMAL(item);
        if (idMalItem) {
          mapaPorIdMAL.set(idMalItem, item);
        }
        const mediaType = mediaTypeHint || resolverMediaTypeDoItem(item, refs.tipos);
        const chaveTitulo = normalizarTexto(item.titulo || item.Titulo || '');
        const chaveOriginal = normalizarTexto(item.original_name || item.Original_Name || '');
        if (mediaType && chaveTitulo) {
          mapaPorTituloETipo.set(`${chaveTitulo}|${mediaType}`, item);
        }
        if (mediaType && chaveOriginal) {
          mapaPorTituloETipo.set(`${chaveOriginal}|${mediaType}`, item);
        }
      };

      catalogoAtual.forEach((item) => registrarNoMapa(item));

      let inseridosAnime = 0;
      let inseridosManga = 0;
      let atualizadosAnime = 0;
      let atualizadosManga = 0;

      const processarLote = async (itens, mediaType) => {
        for (const entrada of itens) {
          const convertido = converterEntradaMALParaCatalogo(entrada, mediaType, refs);
          if (!convertido || !convertido.titulo) continue;

          const chaveTitulo = normalizarTexto(convertido.titulo);
          const chaveOriginal = normalizarTexto(convertido.original_name);

          const existente =
            mapaPorIdMAL.get(convertido.id_mal) ||
            (chaveTitulo ? mapaPorTituloETipo.get(`${chaveTitulo}|${mediaType}`) : null) ||
            (chaveOriginal ? mapaPorTituloETipo.get(`${chaveOriginal}|${mediaType}`) : null) ||
            null;

          const idMalInt = paraInteiroMAL(convertido.id_mal);

          if (!existente) {
            const payloadNovo = {
              ...convertido,
              IdMAL: idMalInt,
              id_mal: convertido.id_mal,
              adicao: convertido.adicao || new Date().toISOString(),
              listaTemporadas: []
            };
            const salvo = await api.salvarDados(payloadNovo, 'catalogo');
            const registro = salvo?.registro || salvo?.dados || salvo || payloadNovo;
            registrarNoMapa({ ...payloadNovo, ...registro, IdMAL: idMalInt, id_mal: convertido.id_mal }, mediaType);
            if (mediaType === 'manga') inseridosManga++;
            else inseridosAnime++;
          } else if (existente.id && (modo === 'completa' || itemAlteradoNoMAL(existente, convertido))) {
            const posterExistenteEhBlob = Boolean(existente.poster_path && typeof existente.poster_path === 'object');
            const capaExistenteEhBlob = Boolean(existente.capa && typeof existente.capa === 'object');
            const inicioAtual = formatarDataParaMAL(existente.inicio ?? existente.Inicio);
            const fimAtual = formatarDataParaMAL(existente.fim ?? existente.Fim);

            const payloadUpdate = {
              id: existente.id,
              titulo: convertido.titulo || existente.titulo || existente.Titulo || '',
              tipoId: convertido.tipoId,
              statusId: convertido.statusId,
              plataformaId: existente.plataformaId ?? existente.Plataforma?.id ?? convertido.plataformaId,
              inicio: (convertido.inicio ?? inicioAtual) || null,
              fim: (convertido.fim ?? fimAtual) || null,
              episodios: convertido.episodios,
              assistidos: convertido.assistidos,
              temporadas: convertido.temporadas,
              score: convertido.score,
              vezes: convertido.vezes,
              adicao: existente.adicao || convertido.adicao || new Date().toISOString(),
              IdMAL: idMalInt,
              id_mal: convertido.id_mal,
              id_tmdb: existente.id_tmdb || '',
              original_name: convertido.original_name || existente.original_name || '',
              overview: convertido.overview || existente.overview || '',
              popularity: convertido.popularity || existente.popularity || 0,
              first_air_date: convertido.first_air_date || existente.first_air_date || null,
              year: convertido.year || existente.year || null,
              vote_average: convertido.vote_average || existente.vote_average || 0,
              listaTemporadas: Array.isArray(existente.listaTemporadas) ? existente.listaTemporadas : []
            };

            if (!capaExistenteEhBlob) {
              payloadUpdate.capa = (modo === 'completa' ? convertido.capa : (existente.capa || convertido.capa)) || '';
            }
            if (!posterExistenteEhBlob) {
              payloadUpdate.poster_path =
                (modo === 'completa' ? convertido.poster_path : (existente.poster_path || convertido.poster_path)) || '';
            }

            try {
              await api.atualizarDados(payloadUpdate, 'catalogo');
              registrarNoMapa({ ...existente, ...payloadUpdate, IdMAL: idMalInt, id_mal: convertido.id_mal }, mediaType);
              if (mediaType === 'manga') atualizadosManga++;
              else atualizadosAnime++;
            } catch (erro) {
              console.warn(
                `Não foi possível atualizar "${existente.titulo || convertido.titulo}" (IdMAL ${convertido.id_mal}):`,
                erro?.message
              );
              registrarNoMapa({ ...existente, IdMAL: idMalInt, id_mal: convertido.id_mal }, mediaType);
            }
          } else {
            registrarNoMapa(
              { ...existente, IdMAL: paraInteiroMAL(extrairIdMAL(existente)) ?? idMalInt, id_mal: extrairIdMAL(existente) || convertido.id_mal },
              mediaType
            );
          }
        }
      };

      await processarLote(resAnime.itens, 'anime');
      await processarLote(resManga.itens, 'manga');

      const agora = new Date().toISOString();
      if (config.id) {
        await api.atualizarCampo(
          {
            ultimaSincronizacaoMAL: agora,
            primeiraSincronizacaoMALConcluida: true
          },
          `configuracoes/${config.id}`
        );
      }

      return {
        ok: true,
        modo,
        somenteLeitura: !accessToken,
        inseridosAnime,
        inseridosManga,
        atualizadosAnime,
        atualizadosManga,
        totalAnimeRemoto: resAnime.itens.length,
        totalMangaRemoto: resManga.itens.length,
        ultimaSincronizacaoMAL: agora
      };
    } finally {
      sincronizacaoEmAndamento = false;
    }
  },

  async executarVerificacaoDiaria(configuracao = null) {
    const config = await carregarConfiguracaoAtual(configuracao);
    if (!config || !Boolean(config.ativaMAL)) {
      return { skipped: true, reason: 'desativado' };
    }

    if (config.ultimaSincronizacaoMAL) {
      const ultimaMs = new Date(config.ultimaSincronizacaoMAL).getTime();
      if (Number.isFinite(ultimaMs) && ultimaMs > 0 && Date.now() - ultimaMs < UM_DIA_MS) {
        return { skipped: true, reason: 'intervalo_nao_atingido' };
      }
    }

    const modo = config.primeiraSincronizacaoMALConcluida ? 'novos' : 'completa';
    return await apiMAL.sincronizar(modo, config);
  },

  async atualizarItemNoMAL(item, configuracao = null) {
    const config = await carregarConfiguracaoAtual(configuracao);
    if (!config || !Boolean(config.ativaMAL)) {
      return { ok: false, skipped: true, reason: 'desativado' };
    }

    const idMAL = extrairIdMAL(item);
    if (!idMAL) {
      return { ok: false, skipped: true, reason: 'sem_id_mal' };
    }

    const { tipoDesc, statusDesc } = await resolverDescricaoTipoEStatus(item);
    const mediaType = resolverMediaTypePorDescricao(tipoDesc);
    if (!mediaType) {
      return {
        ok: false,
        skipped: true,
        reason: 'tipo_nao_suportado',
        mensagem: 'Não foi possível identificar o tipo (Anime/Mangá) para enviar a atualização ao MyAnimeList.'
      };
    }

    const accessToken = await obterAccessTokenValido(config);
    if (!accessToken) {
      return {
        ok: false,
        skipped: true,
        reason: 'nao_autenticado',
        mensagem: 'Salvo localmente. Conecte sua conta do MyAnimeList via OAuth para refletir a alteração lá.'
      };
    }

    const { status, repetindo } = mapearStatusCatalogoParaMAL(statusDesc, mediaType);

    const params = new URLSearchParams();
    params.set('status', status);
    params.set('score', String(Math.min(10, Math.max(0, Math.round(Number(item.score ?? item.Score) || 0)))));

    const assistidos = Math.max(0, Math.round(Number(item.assistidos ?? item.Assistidos) || 0));
    const volumes = Math.max(0, Math.round(Number(item.temporadas ?? item.Temporadas) || 0));
    const vezes = Math.max(0, Math.round(Number(item.vezes ?? item.Vezes) || 0));

    if (mediaType === 'manga') {
      params.set('is_rereading', repetindo ? 'true' : 'false');
      params.set('num_chapters_read', String(assistidos));
      if (status === 'completed' && volumes > 0) {
        params.set('num_volumes_read', String(volumes));
      }
      params.set('num_times_reread', String(vezes));
    } else {
      params.set('is_rewatching', repetindo ? 'true' : 'false');
      params.set('num_watched_episodes', String(assistidos));
      params.set('num_times_rewatched', String(vezes));
    }

    const startDate = formatarDataParaMAL(item.inicio ?? item.Inicio);
    const finishDate = formatarDataParaMAL(item.fim ?? item.Fim);
    if (startDate) params.set('start_date', startDate);
    if (finishDate) params.set('finish_date', finishDate);

    const resp = await fetch(`${MAL_API_BASE}/${mediaType}/${idMAL}/my_list_status`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json'
      },
      body: params
    });

    if (!resp.ok) {
      let detalhe = `HTTP ${resp.status}`;
      try {
        const errBody = await resp.json();
        if (errBody?.message) detalhe = `${detalhe} - ${errBody.message}`;
      } catch {
        // Ignora corpo não-JSON
      }
      return {
        ok: false,
        reason: 'erro_api',
        mensagem: `Salvo localmente, mas falhou ao atualizar no MyAnimeList (${detalhe}).`
      };
    }

    return {
      ok: true,
      mediaType,
      id_mal: idMAL,
      mensagem: 'Atualizado no catálogo e no MyAnimeList.'
    };
  },

  async removerItemNoMAL(item, configuracao = null) {
    const config = await carregarConfiguracaoAtual(configuracao);
    if (!config || !Boolean(config.ativaMAL)) {
      return { ok: false, skipped: true, reason: 'desativado' };
    }

    const idMAL = extrairIdMAL(item);
    if (!idMAL) {
      return { ok: false, skipped: true, reason: 'sem_id_mal' };
    }

    const { tipoDesc } = await resolverDescricaoTipoEStatus(item);
    const mediaType = resolverMediaTypePorDescricao(tipoDesc);
    if (!mediaType) {
      return { ok: false, skipped: true, reason: 'tipo_nao_suportado' };
    }

    const accessToken = await obterAccessTokenValido(config);
    if (!accessToken) {
      return {
        ok: false,
        skipped: true,
        reason: 'nao_autenticado',
        mensagem: 'Removido localmente. Conecte sua conta do MyAnimeList via OAuth para remover lá também.'
      };
    }

    const resp = await fetch(`${MAL_API_BASE}/${mediaType}/${idMAL}/my_list_status`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json'
      }
    });

    if (!resp.ok && resp.status !== 404) {
      let detalhe = `HTTP ${resp.status}`;
      try {
        const errBody = await resp.json();
        if (errBody?.message) detalhe = `${detalhe} - ${errBody.message}`;
      } catch {
        // Ignora corpo não-JSON
      }
      return {
        ok: false,
        reason: 'erro_api',
        mensagem: `Removido localmente, mas falhou ao remover do MyAnimeList (${detalhe}).`
      };
    }

    return {
      ok: true,
      mediaType,
      id_mal: idMAL,
      mensagem: 'Removido do catálogo e do MyAnimeList.'
    };
  }
};

export default apiMAL;
