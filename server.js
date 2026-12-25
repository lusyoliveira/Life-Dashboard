import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

// In-memory store matching the frontend ViewModel API contract.
// Data is ephemeral and resets when the server restarts.
const db = {
  configuracoes: [
    {
      id: 1,
      ativaMAL: false,
      ativaOutlook: false,
      chaveOutlook: '',
      ativaGoogle: false,
      chaveGoogle: '',
      cidade: 'São Paulo',
      latitude: -23.5505,
      longitude: -46.6333,
      ativaClima: false,
      atualizaClima: 120,
      dataContagem: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      descricaoContagem: 'Contagem regressiva',
      ativaTMDB: false,
      chaveTMDB: '',
      salvarImagemCatalogo: false,
      corSol: '#e0e025',
      corPlanetaHora: '#1d52a8',
      corPlanetaMinuto: '#f97316',
      corPlanetaSegundo: '#808080'
    }
  ],
  clima: [
    {
      id: 1,
      name: 'São Paulo',
      latitude: -23.5505,
      longitude: -46.6333,
      elevation: 760,
      feature_code: 'PPLA',
      country_code: 'BR',
      timezone: 'America/Sao_Paulo',
      country: 'Brasil',
      admin1: 'São Paulo',
      ClimaCurrent: { temperature_2m: '--' },
      ClimaDaily: Array.from({ length: 7 }, () => ({
        temperature_2m_max: '--',
        temperature_2m_min: '--'
      }))
    }
  ],
  status: [
    { id: 1, descricao: 'Pendente', tipo: 'Geral' },
    { id: 2, descricao: 'Em andamento', tipo: 'Geral' },
    { id: 3, descricao: 'Cursando', tipo: 'Geral' },
    { id: 4, descricao: 'Concluído', tipo: 'Geral' },
    { id: 5, descricao: 'Cancelado', tipo: 'Geral' },
    { id: 6, descricao: 'Assistindo', tipo: 'Catalogo' },
    { id: 7, descricao: 'Re-Assistindo', tipo: 'Catalogo' },
    { id: 8, descricao: 'Planejando', tipo: 'Catalogo' },
    { id: 9, descricao: 'Completo', tipo: 'Catalogo' },
    { id: 10, descricao: 'Pausado', tipo: 'Catalogo' },
    { id: 11, descricao: 'Dropado', tipo: 'Catalogo' }
  ],
  tipos: [
    { id: 1, descricao: 'Compromisso', tipo: 'Agenda' },
    { id: 2, descricao: 'Lembrete', tipo: 'Agenda' },
    { id: 3, descricao: 'Evento', tipo: 'Agenda' },
    { id: 4, descricao: 'Série', tipo: 'Catalogo' },
    { id: 5, descricao: 'Anime', tipo: 'Catalogo' },
    { id: 6, descricao: 'Filme', tipo: 'Catalogo' },
    { id: 7, descricao: 'Documentário', tipo: 'Catalogo' }
  ],
  categorias: [
    { id: 1, descricao: 'Pessoal', tipo: 'Agenda' },
    { id: 2, descricao: 'Trabalho', tipo: 'Agenda' },
    { id: 3, descricao: 'Saúde', tipo: 'Agenda' },
    { id: 4, descricao: 'Alimentação', tipo: 'Financeiro' },
    { id: 5, descricao: 'Transporte', tipo: 'Financeiro' },
    { id: 6, descricao: 'Moradia', tipo: 'Financeiro' },
    { id: 7, descricao: 'Lazer', tipo: 'Financeiro' },
    { id: 8, descricao: 'Salário', tipo: 'Financeiro' }
  ],
  plataformas: [
    { id: 1, descricao: 'Netflix', tipo: 'Catalogo' },
    { id: 2, descricao: 'Prime Video', tipo: 'Catalogo' },
    { id: 3, descricao: 'Crunchyroll', tipo: 'Catalogo' },
    { id: 4, descricao: 'Disney+', tipo: 'Catalogo' },
    { id: 5, descricao: 'Udemy', tipo: 'Cursos' },
    { id: 6, descricao: 'Alura', tipo: 'Cursos' },
    { id: 7, descricao: 'Coursera', tipo: 'Cursos' }
  ],
  areas: [
    { id: 1, descricao: 'Tecnologia' },
    { id: 2, descricao: 'Design' },
    { id: 3, descricao: 'Desenho' },
    { id: 4, descricao: 'Lettering' },
    { id: 5, descricao: 'Aquarela' },
    { id: 6, descricao: 'Encadernação' }
  ],
  contas: [],
  gruposTarefas: [
    { id: 1, nome: 'Pessoal', cor: '#1d52a8', icone: 'bi-person' },
    { id: 2, nome: 'Trabalho', cor: '#0f766e', icone: 'bi-briefcase' }
  ],
  tarefas: [],
  agenda: [],
  contatos: [],
  cursos: [],
  transacoes: [],
  catalogo: [],
  temporada: [],
  episodios: []
};

const nextIds = Object.fromEntries(
  Object.entries(db).map(([key, rows]) => [
    key,
    rows.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1
  ])
);

const findById = (collection, id) =>
  (db[collection] || []).find((item) => String(item.id) === String(id)) || null;

const normalizePayload = (collection, body = {}) => {
  const normalized = { ...body };

  if (collection === 'gruposTarefas') {
    if (normalized.Nome !== undefined && normalized.nome === undefined) normalized.nome = normalized.Nome;
    if (normalized.Descricao !== undefined && normalized.nome === undefined) normalized.nome = normalized.Descricao;
    if (normalized.Cor !== undefined && normalized.cor === undefined) normalized.cor = normalized.Cor;
    if (normalized.Icone !== undefined && normalized.icone === undefined) normalized.icone = normalized.Icone;
    return {
      id: normalized.id,
      nome: typeof normalized.nome === 'string' ? normalized.nome.trim() : '',
      cor: typeof normalized.cor === 'string' && normalized.cor.trim() ? normalized.cor.trim() : '#1d52a8',
      icone: typeof normalized.icone === 'string' && normalized.icone.trim() ? normalized.icone.trim() : 'bi-folder2'
    };
  }

  if (collection === 'tarefas') {
    const tem = (chave) => Object.prototype.hasOwnProperty.call(normalized, chave);
    if (normalized.Tarefa !== undefined && normalized.tarefa === undefined) normalized.tarefa = normalized.Tarefa;
    if (normalized.Adicionado !== undefined && normalized.adicionado === undefined) normalized.adicionado = normalized.Adicionado;
    if (normalized.Feito !== undefined && normalized.feito === undefined) normalized.feito = Boolean(normalized.Feito);
    if (normalized.Prioridade !== undefined && normalized.prioridade === undefined) normalized.prioridade = normalized.Prioridade;
    if (normalized.DataLimite !== undefined && normalized.dataLimite === undefined) normalized.dataLimite = normalized.DataLimite;
    if (normalized.data_limite !== undefined && normalized.dataLimite === undefined) normalized.dataLimite = normalized.data_limite;
    if (normalized.Progresso !== undefined && normalized.progresso === undefined) normalized.progresso = normalized.Progresso;
    if (normalized.GrupoId !== undefined && normalized.grupoId === undefined) normalized.grupoId = normalized.GrupoId;
    if (normalized.grupo_id !== undefined && normalized.grupoId === undefined) normalized.grupoId = normalized.grupo_id;
    if (normalized.GrupoTarefa !== undefined && normalized.grupoId === undefined) {
      normalized.grupoId = typeof normalized.GrupoTarefa === 'object' ? normalized.GrupoTarefa?.id : normalized.GrupoTarefa;
    }
    if (normalized.Notas !== undefined && normalized.notas === undefined) normalized.notas = normalized.Notas;

    if (tem('prioridade')) {
      const prioridadesValidas = new Set(['baixa', 'media', 'alta', 'urgente']);
      const prioridadeNormalizada = String(normalized.prioridade || 'media').trim().toLowerCase();
      normalized.prioridade = prioridadesValidas.has(prioridadeNormalizada) ? prioridadeNormalizada : 'media';
    }

    if (tem('feito')) {
      normalized.feito = Boolean(normalized.feito);
    }

    if (tem('progresso')) {
      const progressoNum = Number(normalized.progresso);
      normalized.progresso = Number.isFinite(progressoNum)
        ? Math.min(100, Math.max(0, Math.round(progressoNum)))
        : 0;
    }

    if (tem('dataLimite') && normalized.dataLimite === '') {
      normalized.dataLimite = null;
    }

    if (tem('grupoId')) {
      if (normalized.grupoId === '' || normalized.grupoId === null) {
        normalized.grupoId = null;
      } else {
        const idGrupo = Number(normalized.grupoId);
        normalized.grupoId = !Number.isNaN(idGrupo) && findById('gruposTarefas', idGrupo) ? idGrupo : null;
      }
    }

    if (tem('notas')) {
      normalized.notas = typeof normalized.notas === 'string' ? normalized.notas.trim() : (normalized.notas ?? null);
      if (normalized.notas === '') normalized.notas = null;
    }

    delete normalized.Tarefa;
    delete normalized.Adicionado;
    delete normalized.Feito;
    delete normalized.Prioridade;
    delete normalized.DataLimite;
    delete normalized.data_limite;
    delete normalized.Progresso;
    delete normalized.GrupoId;
    delete normalized.grupo_id;
    delete normalized.GrupoTarefa;
    delete normalized.Notas;
  }

  if (collection === 'contas') {
    if (normalized.Agencia !== undefined && normalized.agencia === undefined) normalized.agencia = normalized.Agencia;
    if (normalized.Conta !== undefined && normalized.conta === undefined) normalized.conta = normalized.Conta;
    if (normalized.Banco !== undefined && normalized.banco === undefined) normalized.banco = normalized.Banco;
    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.Tipo !== undefined && normalized.tipo === undefined) normalized.tipo = normalized.Tipo;
    if (normalized.Saldo !== undefined && normalized.saldo === undefined) normalized.saldo = Number(normalized.Saldo) || 0;
  }

  if (collection === 'agenda') {
    if (normalized.Titulo !== undefined && normalized.titulo === undefined) normalized.titulo = normalized.Titulo;
    if (normalized.Status !== undefined && normalized.statusId === undefined) {
      normalized.statusId = typeof normalized.Status === 'object' ? normalized.Status?.id : normalized.Status;
    }
    if (normalized.Categoria !== undefined && normalized.categoriaId === undefined) {
      normalized.categoriaId = typeof normalized.Categoria === 'object' ? normalized.Categoria?.id : normalized.Categoria;
    }
    if (normalized.Tipo !== undefined && normalized.tipoId === undefined) {
      normalized.tipoId = typeof normalized.Tipo === 'object' ? normalized.Tipo?.id : normalized.Tipo;
    }
    if (normalized.Data !== undefined && normalized.data === undefined) normalized.data = normalized.Data;
    if (normalized.Recorrente !== undefined && normalized.recorrente === undefined) normalized.recorrente = normalized.Recorrente;
    if (normalized.Periodicidade !== undefined && normalized.periodicidade === undefined) normalized.periodicidade = normalized.Periodicidade;
    if (normalized.ContatosIds !== undefined && normalized.contatosIds === undefined) normalized.contatosIds = normalized.ContatosIds;
    if (normalized.Contatos !== undefined && normalized.contatosIds === undefined) {
      normalized.contatosIds = Array.isArray(normalized.Contatos)
        ? normalized.Contatos.map((c) => (typeof c === 'object' && c !== null ? c.id : c))
        : [];
      delete normalized.Contatos;
    }
    if (normalized.contatosIds !== undefined) {
      const lista = Array.isArray(normalized.contatosIds) ? normalized.contatosIds : [];
      const vistos = new Set();
      normalized.contatosIds = lista
        .filter((id) => id !== null && id !== undefined && id !== '')
        .map((id) => (Number.isNaN(Number(id)) ? String(id) : Number(id)))
        .filter((id) => {
          const chave = String(id);
          if (vistos.has(chave)) return false;
          vistos.add(chave);
          return findById('contatos', id) !== null;
        });
    }
  }

  if (collection === 'contatos') {
    const str = (val) => (typeof val === 'string' ? val.trim() : '');
    const mapear = (destino, ...chaves) => {
      for (const chave of chaves) {
        if (normalized[chave] !== undefined && normalized[destino] === undefined) {
          normalized[destino] = normalized[chave];
        }
      }
    };

    mapear('nome', 'Nome', 'firstName');
    mapear('sobrenome', 'Sobrenome', 'lastName');
    mapear('apelido', 'Apelido', 'nickname');
    mapear('telefone', 'Telefone', 'phone');
    mapear('telefoneSecundario', 'TelefoneSecundario', 'secondaryPhone');
    mapear('email', 'Email');
    mapear('dataNascimento', 'DataNascimento', 'birthday');
    mapear('foto', 'Foto', 'photo');
    mapear('empresa', 'Empresa', 'company');
    mapear('cargo', 'Cargo', 'role', 'title');
    mapear('grupo', 'Grupo', 'group');
    mapear('endereco', 'Endereco', 'address');
    mapear('cidade', 'Cidade', 'city');
    mapear('redeSocial', 'RedeSocial', 'website', 'url');
    mapear('notas', 'Notas', 'notes');
    mapear('favorito', 'Favorito', 'favorite');

    return {
      id: normalized.id,
      nome: str(normalized.nome),
      sobrenome: str(normalized.sobrenome),
      apelido: str(normalized.apelido),
      telefone: str(normalized.telefone),
      telefoneSecundario: str(normalized.telefoneSecundario),
      email: str(normalized.email),
      dataNascimento: str(normalized.dataNascimento),
      foto: typeof normalized.foto === 'string' ? normalized.foto : '',
      empresa: str(normalized.empresa),
      cargo: str(normalized.cargo),
      grupo: str(normalized.grupo) || 'Pessoal',
      endereco: str(normalized.endereco),
      cidade: str(normalized.cidade),
      redeSocial: str(normalized.redeSocial),
      notas: str(normalized.notas),
      favorito: Boolean(normalized.favorito)
    };
  }

  if (collection === 'cursos') {
    if (normalized.tituloCurso !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.tituloCurso;
    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.instrutor !== undefined && normalized.professor === undefined) normalized.professor = normalized.instrutor;
    if (normalized.escola !== undefined && normalized.plataformaId === undefined) normalized.plataformaId = normalized.escola;
    if (normalized.area !== undefined && normalized.areaId === undefined) normalized.areaId = normalized.area;
    if (normalized.status !== undefined && normalized.statusId === undefined) normalized.statusId = normalized.status;
    if (normalized.dataCompra !== undefined && normalized.comprado === undefined) normalized.comprado = normalized.dataCompra;
  }

  if (collection === 'transacoes') {
    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.Data !== undefined && normalized.data === undefined) normalized.data = normalized.Data;
    if (normalized.Categoria !== undefined && normalized.categoriaId === undefined) {
      normalized.categoriaId = typeof normalized.Categoria === 'object' ? normalized.Categoria?.id : normalized.Categoria;
    }
    if (normalized.ContaOrigem !== undefined && normalized.contaOrigemId === undefined) {
      normalized.contaOrigemId = typeof normalized.ContaOrigem === 'object' ? normalized.ContaOrigem?.id : normalized.ContaOrigem;
    }
    if (normalized.ContaDestino !== undefined && normalized.contaDestinoId === undefined) {
      normalized.contaDestinoId = typeof normalized.ContaDestino === 'object' ? normalized.ContaDestino?.id : normalized.ContaDestino;
    }
    if (normalized.Valor !== undefined && normalized.valor === undefined) normalized.valor = Number(normalized.Valor) || 0;
    if (normalized.Tipo !== undefined && normalized.tipo === undefined) normalized.tipo = normalized.Tipo;
    if (normalized.Recorrente !== undefined && normalized.recorrente === undefined) normalized.recorrente = normalized.Recorrente;
    if (normalized.Periodicidade !== undefined && normalized.periodicidade === undefined) normalized.periodicidade = normalized.Periodicidade;
    if (normalized.RecorrenciaInicio !== undefined && normalized.recorrenciaInicio === undefined) normalized.recorrenciaInicio = normalized.RecorrenciaInicio;
    if (normalized.RecorrenciaFim !== undefined && normalized.recorrenciaFim === undefined) normalized.recorrenciaFim = normalized.RecorrenciaFim;
    if (normalized.Parcelamento !== undefined && normalized.parcelamento === undefined) normalized.parcelamento = normalized.Parcelamento;
    if (normalized.ParcelaInicio !== undefined && normalized.parcelaInicio === undefined) normalized.parcelaInicio = normalized.ParcelaInicio;
  }

  if (['status', 'tipos', 'categorias', 'plataformas', 'areas'].includes(collection)) {
    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.Tipo !== undefined && normalized.tipo === undefined) normalized.tipo = normalized.Tipo;
  }

  return normalized;
};

const enrichItem = (collection, item) => {
  if (!item) return item;

  if (collection === 'tarefas') {
    const grupo = item.grupoId ? findById('gruposTarefas', item.grupoId) : null;
    return {
      ...item,
      grupoId: grupo ? grupo.id : null,
      GrupoTarefa: grupo || null
    };
  }

  if (collection === 'catalogo') {
    const tipo = findById('tipos', item.tipoId);
    const status = findById('status', item.statusId);
    const plataforma = findById('plataformas', item.plataformaId);
    const listaTemporadas = db.temporada
      .filter((t) => String(t.tituloId) === String(item.id))
      .map((t) => ({
        ...t,
        listaEpisodios: db.episodios.filter((e) => String(e.temporadaId) === String(t.id))
      }));

    return {
      ...item,
      Tipo: tipo || { id: item.tipoId, descricao: 'Desconhecido' },
      Status: status || { id: item.statusId, descricao: 'Desconhecido' },
      Plataforma: plataforma || { id: item.plataformaId, descricao: 'Desconhecida' },
      listaTemporadas
    };
  }

  if (collection === 'agenda') {
    const tipo = findById('tipos', item.tipoId);
    const status = findById('status', item.statusId);
    const categoria = findById('categorias', item.categoriaId);
    const idsValidos = Array.isArray(item.contatosIds) ? item.contatosIds : [];
    const contatos = idsValidos
      .map((cid) => findById('contatos', cid))
      .filter(Boolean)
      .map((c) => ({
        id: c.id,
        nome: c.nome,
        sobrenome: c.sobrenome,
        telefone: c.telefone,
        email: c.email,
        foto: c.foto,
        grupo: c.grupo
      }));
    return {
      ...item,
      contatosIds: contatos.map((c) => c.id),
      Contatos: contatos,
      Tipo: tipo || { id: item.tipoId, descricao: 'Desconhecido' },
      Status: status || { id: item.statusId, descricao: 'Desconhecido' },
      Categoria: categoria || { id: item.categoriaId, descricao: 'Desconhecida' }
    };
  }

  if (collection === 'cursos') {
    const plataforma = findById('plataformas', item.plataformaId);
    const area = findById('areas', item.areaId);
    const status = findById('status', item.statusId);
    return {
      ...item,
      Plataforma: plataforma || { id: item.plataformaId, descricao: 'Desconhecida' },
      Area: area || { id: item.areaId, descricao: 'Desconhecida' },
      Status: status || { id: item.statusId, descricao: 'Desconhecido' }
    };
  }

  if (collection === 'transacoes') {
    const categoria = item.categoriaId ? findById('categorias', item.categoriaId) : null;
    const contaOrigem = item.contaOrigemId ? findById('contas', item.contaOrigemId) : null;
    const contaDestino = item.contaDestinoId ? findById('contas', item.contaDestinoId) : null;
    return {
      ...item,
      Categoria: categoria || (item.categoriaId ? { id: item.categoriaId, descricao: 'Sem categoria' } : null),
      ContaOrigem: contaOrigem || (item.contaOrigemId ? { id: item.contaOrigemId, descricao: 'Conta' } : null),
      ContaDestino: contaDestino || (item.contaDestinoId ? { id: item.contaDestinoId, descricao: 'Conta' } : null)
    };
  }

  return item;
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  const apiRouter = express.Router();

  const ensureCollection = (req, res) => {
    const { recurso } = req.params;
    if (!Object.prototype.hasOwnProperty.call(db, recurso)) {
      res.status(404).json({ error: `Recurso não encontrado: ${recurso}` });
      return null;
    }
    return recurso;
  };

  apiRouter.get('/:recurso/busca', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    const titulo = String(req.query.titulo || '').toLowerCase();
    const limite = Math.max(1, Number(req.query.limite) || 4);
    const pagina = Math.max(1, Number(req.query.pagina) || 1);

    const filtrados = db[recurso].filter((item) => {
      if (recurso === 'contatos') {
        const texto = [
          item.nome,
          item.sobrenome,
          item.apelido,
          item.email,
          item.telefone,
          item.empresa,
          item.grupo
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return texto.includes(titulo);
      }
      const texto = String(item.titulo || item.descricao || item.name || '').toLowerCase();
      return texto.includes(titulo);
    });

    const total = filtrados.length;
    const totalPaginas = Math.max(1, Math.ceil(total / limite));
    const inicio = (pagina - 1) * limite;
    const dados = filtrados.slice(inicio, inicio + limite).map((item) => enrichItem(recurso, item));

    res.json({ dados, total, totalPaginas, paginaAtual: pagina });
  });

  apiRouter.get('/:recurso', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    res.json(db[recurso].map((item) => enrichItem(recurso, item)));
  });

  apiRouter.get('/:recurso/:id', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    const item = findById(recurso, req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Registro não encontrado' });
    }
    res.json(enrichItem(recurso, item));
  });

  apiRouter.post('/contatos/importar', (req, res) => {
    const { contatos = [], ignorarDuplicados = true } = req.body || {};
    if (!Array.isArray(contatos)) {
      return res.status(400).json({ error: 'Lista de contatos inválida.' });
    }

    const importados = [];
    let ignorados = 0;

    for (const bruto of contatos) {
      const payload = normalizePayload('contatos', bruto);
      if (!payload.nome && !payload.sobrenome && !payload.email && !payload.telefone) {
        ignorados++;
        continue;
      }

      if (ignorarDuplicados) {
        const nomeCompletoNovo = `${payload.nome} ${payload.sobrenome}`.trim().toLowerCase();
        const emailNovo = payload.email.toLowerCase();
        const duplicado = db.contatos.some((existente) => {
          const nomeExistente = `${existente.nome} ${existente.sobrenome}`.trim().toLowerCase();
          const emailExistente = String(existente.email || '').toLowerCase();
          if (emailNovo && emailExistente && emailNovo === emailExistente) return true;
          if (nomeCompletoNovo && nomeExistente && nomeCompletoNovo === nomeExistente) return true;
          return false;
        });
        if (duplicado) {
          ignorados++;
          continue;
        }
      }

      const id = nextIds.contatos++;
      const novo = { ...payload, id };
      db.contatos.push(novo);
      importados.push(novo);
    }

    res.status(201).json({
      importados: importados.length,
      ignorados,
      dados: importados
    });
  });

  const sincronizarTemporadasCatalogo = (tituloId, listaTemporadas) => {
    if (!Array.isArray(listaTemporadas)) return;

    const temporadasAntigas = db.temporada.filter((t) => String(t.tituloId) === String(tituloId));
    const idsTemporadasAntigas = new Set(temporadasAntigas.map((t) => String(t.id)));

    const idsTemporadasMantidas = new Set();
    const idsEpisodiosMantidos = new Set();

    for (const tempRaw of listaTemporadas) {
      if (!tempRaw || typeof tempRaw !== 'object') continue;
      const existenteTemp = tempRaw.id ? findById('temporada', tempRaw.id) : null;
      const idTemporada = existenteTemp ? existenteTemp.id : nextIds.temporada++;
      idsTemporadasMantidas.add(String(idTemporada));

      const episodiosRaw = Array.isArray(tempRaw.listaEpisodios) ? tempRaw.listaEpisodios : [];
      const registroTemp = {
        id: idTemporada,
        tituloId,
        id_tmdb_temporada: tempRaw.id_tmdb_temporada ?? null,
        numero_temporada: Number(tempRaw.numero_temporada) || 0,
        nome_temporada: tempRaw.nome_temporada || tempRaw.titulo_temporada || `Temporada ${tempRaw.numero_temporada ?? 0}`,
        sinopse: tempRaw.sinopse || tempRaw.sinopse_temporada || '',
        estreia: tempRaw.estreia || tempRaw.exibicao_temporada || null,
        poster: tempRaw.poster || tempRaw.poster_temporada || '',
        votos: Number(tempRaw.votos ?? tempRaw.media_votos_temporada) || 0,
        quantidade_episodios: episodiosRaw.length || Number(tempRaw.quantidade_episodios) || 0
      };

      if (existenteTemp) {
        const idxT = db.temporada.findIndex((t) => String(t.id) === String(idTemporada));
        if (idxT !== -1) db.temporada[idxT] = registroTemp;
      } else {
        db.temporada.push(registroTemp);
      }

      for (const epRaw of episodiosRaw) {
        if (!epRaw || typeof epRaw !== 'object') continue;
        const existenteEp = epRaw.id ? findById('episodios', epRaw.id) : null;
        const idEp = existenteEp ? existenteEp.id : nextIds.episodios++;
        idsEpisodiosMantidos.add(String(idEp));

        const registroEp = {
          id: idEp,
          temporadaId: idTemporada,
          id_tmdb_episodio: epRaw.id_tmdb_episodio ?? null,
          numero_episodio: Number(epRaw.numero_episodio) || 0,
          assistido: Boolean(epRaw.assistido),
          titulo_episodio: epRaw.titulo_episodio || `Episódio ${epRaw.numero_episodio ?? 0}`,
          sinopse: epRaw.sinopse || epRaw.sinopse_episodio || '',
          duracao: Number(epRaw.duracao ?? epRaw.duracao_episodio) || 0,
          estreia: epRaw.estreia || epRaw.exibicao_episodios || null,
          votos: Number(epRaw.votos ?? epRaw.media_votos_episodio) || 0
        };

        if (existenteEp) {
          const idxE = db.episodios.findIndex((e) => String(e.id) === String(idEp));
          if (idxE !== -1) db.episodios[idxE] = registroEp;
        } else {
          db.episodios.push(registroEp);
        }
      }
    }

    // Remove episódios e temporadas removidos na edição
    db.episodios = db.episodios.filter((ep) => {
      if (!idsTemporadasAntigas.has(String(ep.temporadaId))) return true;
      return idsEpisodiosMantidos.has(String(ep.id));
    });
    db.temporada = db.temporada.filter((t) => {
      if (String(t.tituloId) !== String(tituloId)) return true;
      return idsTemporadasMantidas.has(String(t.id));
    });

    // Sincroniza contagem de assistidos no catálogo quando há episódios cadastrados
    const temporadasAtuaisIds = new Set(
      db.temporada.filter((t) => String(t.tituloId) === String(tituloId)).map((t) => String(t.id))
    );
    const episodiosAtuais = db.episodios.filter((e) => temporadasAtuaisIds.has(String(e.temporadaId)));
    if (episodiosAtuais.length > 0) {
      const idxCat = db.catalogo.findIndex((c) => String(c.id) === String(tituloId));
      if (idxCat !== -1) {
        db.catalogo[idxCat].assistidos = episodiosAtuais.filter((e) => e.assistido).length;
      }
    }
  };

  apiRouter.patch('/catalogo/temporadas/episodios/:episodioId/assistido', (req, res) => {
    const ep = findById('episodios', req.params.episodioId);
    if (!ep) {
      return res.status(404).json({ error: 'Episódio não encontrado' });
    }

    ep.assistido = Boolean(req.body?.assistido);

    const temp = findById('temporada', ep.temporadaId);
    if (temp) {
      const idsTemps = new Set(
        db.temporada.filter((t) => String(t.tituloId) === String(temp.tituloId)).map((t) => String(t.id))
      );
      const totalAssistidos = db.episodios.filter((e) => idsTemps.has(String(e.temporadaId)) && e.assistido).length;
      const cat = findById('catalogo', temp.tituloId);
      if (cat) cat.assistidos = totalAssistidos;
    }

    res.json(ep);
  });

  apiRouter.post('/:recurso', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    const payload = normalizePayload(recurso, req.body);
    const listaTemporadas = recurso === 'catalogo' ? payload.listaTemporadas : undefined;
    if (recurso === 'catalogo') {
      delete payload.listaTemporadas;
    }

    const id = nextIds[recurso]++;
    const defaultsTarefa = recurso === 'tarefas'
      ? {
          adicionado: new Date().toISOString(),
          feito: false,
          prioridade: 'media',
          dataLimite: null,
          progresso: 0,
          grupoId: null,
          notas: null
        }
      : {};
    const novo = { ...defaultsTarefa, ...payload, id };
    db[recurso].push(novo);

    if (recurso === 'catalogo' && Array.isArray(listaTemporadas) && listaTemporadas.length > 0) {
      sincronizarTemporadasCatalogo(id, listaTemporadas);
    }

    res.status(201).json(enrichItem(recurso, novo));
  });

  apiRouter.put('/:recurso/:id', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    const idx = db[recurso].findIndex((item) => String(item.id) === String(req.params.id));
    if (idx === -1) {
      return res.status(404).json({ error: 'Registro não encontrado' });
    }

    const payload = normalizePayload(recurso, req.body);
    const listaTemporadas = recurso === 'catalogo' ? payload.listaTemporadas : undefined;
    if (recurso === 'catalogo') {
      delete payload.listaTemporadas;
    }

    db[recurso][idx] = { ...db[recurso][idx], ...payload, id: db[recurso][idx].id };

    if (recurso === 'catalogo' && Array.isArray(listaTemporadas)) {
      sincronizarTemporadasCatalogo(db[recurso][idx].id, listaTemporadas);
    }

    res.json(enrichItem(recurso, db[recurso][idx]));
  });

  apiRouter.patch('/:recurso', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    const payload = normalizePayload(recurso, req.body);
    const targetId = payload.id ?? payload.episodioId;
    const idx = db[recurso].findIndex((item) => String(item.id) === String(targetId));

    if (idx === -1) {
      return res.json(payload);
    }

    db[recurso][idx] = { ...db[recurso][idx], ...payload, id: db[recurso][idx].id };
    res.json(enrichItem(recurso, db[recurso][idx]));
  });

  apiRouter.patch('/:recurso/:id', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    const idx = db[recurso].findIndex((item) => String(item.id) === String(req.params.id));
    if (idx === -1) {
      return res.status(404).json({ error: 'Registro não encontrado' });
    }

    const payload = normalizePayload(recurso, req.body);
    db[recurso][idx] = { ...db[recurso][idx], ...payload, id: db[recurso][idx].id };
    res.json(enrichItem(recurso, db[recurso][idx]));
  });

  apiRouter.delete('/:recurso/:id', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    const idx = db[recurso].findIndex((item) => String(item.id) === String(req.params.id));
    if (idx === -1) {
      return res.status(404).json({ error: 'Registro não encontrado' });
    }

    const [removido] = db[recurso].splice(idx, 1);

    if (recurso === 'gruposTarefas' && removido) {
      db.tarefas.forEach((t) => {
        if (String(t.grupoId) === String(removido.id)) {
          t.grupoId = null;
        }
      });
    }

    if (recurso === 'contatos' && removido) {
      db.agenda.forEach((item) => {
        if (Array.isArray(item.contatosIds)) {
          item.contatosIds = item.contatosIds.filter((cid) => String(cid) !== String(removido.id));
        }
      });
    }

    if (recurso === 'catalogo' && removido) {
      const idsTemps = new Set(
        db.temporada.filter((t) => String(t.tituloId) === String(removido.id)).map((t) => String(t.id))
      );
      db.temporada = db.temporada.filter((t) => String(t.tituloId) !== String(removido.id));
      db.episodios = db.episodios.filter((e) => !idsTemps.has(String(e.temporadaId)));
    }

    res.status(204).end();
  });

  app.use('/api', apiRouter);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: HOST,
        port: PORT,
        allowedHosts: true
      },
      appType: 'custom'
    });

    app.use('/pages', express.static(path.join(__dirname, 'pages')));
    app.use('/assets', express.static(path.join(__dirname, 'assets')));
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        return next();
      }
      try {
        const template = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err);
        next(err);
      }
    });
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.use('/pages', express.static(path.join(__dirname, 'pages')));
    app.use('/assets', express.static(path.join(__dirname, 'assets')));

    app.use((req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Life Dashboard server running at http://${HOST}:${PORT}`);
  });
}

startServer();
