const STORAGE_KEY = "life_dashboard_db_v1";

function criarDataRelativa(dias = 0) {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    return d.toISOString();
}

function criarSeedInicial() {
    const dataContagem = new Date();
    dataContagem.setDate(dataContagem.getDate() + 45);

    return {
        configuracoes: [
            {
                id: 1,
                ativaMAL: false,
                ativaOutlook: false,
                chaveOutlook: "",
                ativaGoogle: false,
                chaveGoogle: "",
                cidade: "São Paulo",
                latitude: -23.5505,
                longitude: -46.6333,
                ativaClima: false,
                atualizaClima: 30,
                dataContagem: dataContagem.toISOString(),
                descricaoContagem: "Próxima Viagem",
                ativaTMDB: false,
                chaveTMDB: "",
                salvarImagemCatalogo: false
            }
        ],
        clima: [
            {
                id: 1,
                name: "São Paulo",
                latitude: -23.5505,
                longitude: -46.6333,
                ClimaCurrent: { temperature_2m: 24 },
                ClimaDaily: [
                    { temperature_2m_max: 27, temperature_2m_min: 17 },
                    { temperature_2m_max: 26, temperature_2m_min: 16 },
                    { temperature_2m_max: 24, temperature_2m_min: 15 },
                    { temperature_2m_max: 25, temperature_2m_min: 16 },
                    { temperature_2m_max: 28, temperature_2m_min: 18 },
                    { temperature_2m_max: 29, temperature_2m_min: 19 },
                    { temperature_2m_max: 26, temperature_2m_min: 17 }
                ]
            }
        ],
        status: [
            { id: 1, descricao: "Pendente", tipo: "Geral" },
            { id: 2, descricao: "Em Andamento", tipo: "Geral" },
            { id: 3, descricao: "Concluído", tipo: "Geral" },
            { id: 4, descricao: "Cursando", tipo: "Geral" },
            { id: 5, descricao: "Assistindo", tipo: "Catalogo" },
            { id: 6, descricao: "Re-Assistindo", tipo: "Catalogo" },
            { id: 7, descricao: "Completado", tipo: "Catalogo" },
            { id: 8, descricao: "Dropped", tipo: "Catalogo" },
            { id: 9, descricao: "Planejado", tipo: "Catalogo" },
            { id: 10, descricao: "Em Espera", tipo: "Catalogo" }
        ],
        categorias: [
            { id: 1, descricao: "Pessoal", tipo: "Agenda" },
            { id: 2, descricao: "Trabalho", tipo: "Agenda" },
            { id: 3, descricao: "Saúde", tipo: "Agenda" },
            { id: 4, descricao: "Estudo", tipo: "Agenda" },
            { id: 5, descricao: "Salário", tipo: "Financeiro" },
            { id: 6, descricao: "Alimentação", tipo: "Financeiro" },
            { id: 7, descricao: "Moradia", tipo: "Financeiro" },
            { id: 8, descricao: "Transporte", tipo: "Financeiro" },
            { id: 9, descricao: "Lazer", tipo: "Financeiro" }
        ],
        tipos: [
            { id: 1, descricao: "Compromisso", tipo: "Agenda" },
            { id: 2, descricao: "Lembrete", tipo: "Agenda" },
            { id: 3, descricao: "Evento", tipo: "Agenda" },
            { id: 4, descricao: "Serie", tipo: "Catalogo" },
            { id: 5, descricao: "Filme", tipo: "Catalogo" },
            { id: 6, descricao: "Documentário", tipo: "Catalogo" },
            { id: 7, descricao: "Reality", tipo: "Catalogo" },
            { id: 8, descricao: "Desenho", tipo: "Catalogo" },
            { id: 9, descricao: "Show", tipo: "Catalogo" },
            { id: 10, descricao: "Anime", tipo: "Catalogo" }
        ],
        plataformas: [
            { id: 1, descricao: "Alura", tipo: "Cursos" },
            { id: 2, descricao: "Udemy", tipo: "Cursos" },
            { id: 3, descricao: "Coursera", tipo: "Cursos" },
            { id: 4, descricao: "Netflix", tipo: "Catalogo" },
            { id: 5, descricao: "Amazon Prime", tipo: "Catalogo" },
            { id: 6, descricao: "HBO Max", tipo: "Catalogo" },
            { id: 7, descricao: "YouTube", tipo: "Catalogo" },
            { id: 8, descricao: "Crunchroll", tipo: "Catalogo" },
            { id: 9, descricao: "Cinema", tipo: "Catalogo" }
        ],
        areas: [
            { id: 1, descricao: "Programação" },
            { id: 2, descricao: "Design" },
            { id: 3, descricao: "Idiomas" }
        ],
        tarefas: [
            { id: 1, tarefa: "Organizar planejamento da semana", adicionado: criarDataRelativa(-1), feito: false },
            { id: 2, tarefa: "Revisar metas financeiras do mês", adicionado: criarDataRelativa(0), feito: true },
            { id: 3, tarefa: "Assistir aula pendente do curso", adicionado: criarDataRelativa(0), feito: false }
        ],
        contas: [
            { id: 1, agencia: "0001", conta: "12345-6", banco: "Nubank", descricao: "Conta Principal", tipo: "Corrente", saldo: 2500 },
            { id: 2, agencia: "0001", conta: "98765-4", banco: "Inter", descricao: "Reserva", tipo: "Poupança", saldo: 4000 }
        ],
        transacoes: [
            {
                id: 1,
                descricao: "Salário",
                data: criarDataRelativa(-5),
                categoriaId: 5,
                contaOrigemId: 1,
                contaDestinoId: null,
                valor: 4500,
                parcelaInicio: null,
                parcelamento: false,
                tipo: "R",
                recorrente: false,
                periodicidade: null,
                recorrenciaInicio: null,
                recorrenciaFim: null,
                UltimaGeracao: null,
                RecorrenciaId: null
            },
            {
                id: 2,
                descricao: "Internet Residencial",
                data: criarDataRelativa(3),
                categoriaId: 7,
                contaOrigemId: 1,
                contaDestinoId: null,
                valor: -120,
                parcelaInicio: null,
                parcelamento: false,
                tipo: "D",
                recorrente: false,
                periodicidade: null,
                recorrenciaInicio: null,
                recorrenciaFim: null,
                UltimaGeracao: null,
                RecorrenciaId: null
            },
            {
                id: 3,
                descricao: "Supermercado",
                data: criarDataRelativa(5),
                categoriaId: 6,
                contaOrigemId: 1,
                contaDestinoId: null,
                valor: -450,
                parcelaInicio: null,
                parcelamento: false,
                tipo: "D",
                recorrente: false,
                periodicidade: null,
                recorrenciaInicio: null,
                recorrenciaFim: null,
                UltimaGeracao: null,
                RecorrenciaId: null
            }
        ],
        agenda: [
            {
                id: 1,
                titulo: "Consulta de rotina",
                statusId: 1,
                categoriaId: 3,
                tipoId: 1,
                data: criarDataRelativa(2),
                recorrente: false,
                periodicidade: null
            },
            {
                id: 2,
                titulo: "Reunião de alinhamento",
                statusId: 1,
                categoriaId: 2,
                tipoId: 3,
                data: criarDataRelativa(4),
                recorrente: false,
                periodicidade: null
            },
            {
                id: 3,
                titulo: "Sessão de estudos",
                statusId: 2,
                categoriaId: 4,
                tipoId: 2,
                data: criarDataRelativa(0),
                recorrente: false,
                periodicidade: null
            }
        ],
        cursos: [
            {
                id: 1,
                capa: "",
                plataformaId: 1,
                aulas: 40,
                assistido: 18,
                horas: 20,
                descricao: "JavaScript Moderno na Prática",
                professor: "Instrutor Exemplo",
                areaId: 1,
                comprado: criarDataRelativa(-30),
                valor: 199,
                statusId: 4,
                certificado: false
            },
            {
                id: 2,
                capa: "",
                plataformaId: 2,
                aulas: 25,
                assistido: 25,
                horas: 12,
                descricao: "Fundamentos de UI Design",
                professor: "Instrutora Exemplo",
                areaId: 2,
                comprado: criarDataRelativa(-90),
                valor: 89,
                statusId: 3,
                certificado: true
            }
        ],
        catalogo: [
            {
                id: 1,
                titulo: "Severance",
                capa: "",
                tipoId: 4,
                statusId: 5,
                plataformaId: 5,
                inicio: criarDataRelativa(-10),
                fim: null,
                episodios: 19,
                assistidos: 9,
                temporadas: 2,
                score: 9,
                vezes: 1,
                adicao: criarDataRelativa(-10),
                id_tmdb: null,
                original_name: "Severance",
                overview: "Funcionários passam por um procedimento cirúrgico que separa suas memórias pessoais e profissionais.",
                poster_path: "",
                popularity: 0,
                first_air_date: "2022-02-18",
                year: 2022,
                vote_average: 8.7,
                listaTemporadas: []
            },
            {
                id: 2,
                titulo: "Interestelar",
                capa: "",
                tipoId: 5,
                statusId: 7,
                plataformaId: 6,
                inicio: criarDataRelativa(-40),
                fim: criarDataRelativa(-40),
                episodios: 1,
                assistidos: 1,
                temporadas: 1,
                score: 10,
                vezes: 2,
                adicao: criarDataRelativa(-40),
                id_tmdb: null,
                original_name: "Interstellar",
                overview: "Uma equipe de exploradores viaja através de um buraco de minhoca no espaço.",
                poster_path: "",
                popularity: 0,
                first_air_date: "2014-11-05",
                year: 2014,
                vote_average: 8.4,
                listaTemporadas: []
            },
            {
                id: 3,
                titulo: "Frieren",
                capa: "",
                tipoId: 10,
                statusId: 9,
                plataformaId: 8,
                inicio: null,
                fim: null,
                episodios: 28,
                assistidos: 0,
                temporadas: 1,
                score: 0,
                vezes: 0,
                adicao: criarDataRelativa(-2),
                id_tmdb: null,
                original_name: "Sousou no Frieren",
                overview: "Após derrotar o Rei Demônio, uma maga elfa reflete sobre a passagem do tempo.",
                poster_path: "",
                popularity: 0,
                first_air_date: "2023-09-29",
                year: 2023,
                vote_average: 8.9,
                listaTemporadas: []
            }
        ],
        temporada: [],
        episodios: []
    };
}

function carregarDB() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
                return parsed;
            }
        }
    } catch {
        // fallback para seed em memória caso localStorage não esteja disponível
    }
    const seed = criarSeedInicial();
    salvarDB(seed);
    return seed;
}

function salvarDB(db) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
        // ignora erro de quota/acesso
    }
}

function buscarPorId(lista, id) {
    if (id === null || id === undefined || id === "") return null;
    return lista.find(item => String(item.id) === String(id)) || null;
}

function extrairId(val) {
    if (val && typeof val === "object") {
        return val.id ?? null;
    }
    if (val === "" || val === undefined || val === null) {
        return null;
    }
    const num = Number(val);
    return Number.isNaN(num) ? val : num;
}

function proximoId(lista) {
    const ids = lista
        .map(item => Number(item.id))
        .filter(n => !Number.isNaN(n));
    return ids.length > 0 ? Math.max(...ids) + 1 : 1;
}

function hidratarItem(endpoint, item, db) {
    if (!item) return item;
    const copia = { ...item };

    if (endpoint === "agenda") {
        const status = buscarPorId(db.status || [], copia.statusId);
        const categoria = buscarPorId(db.categorias || [], copia.categoriaId);
        const tipo = buscarPorId(db.tipos || [], copia.tipoId);
        copia.Status = status ? { id: status.id, descricao: status.descricao } : { id: copia.statusId, descricao: "" };
        copia.Categoria = categoria ? { id: categoria.id, descricao: categoria.descricao } : { id: copia.categoriaId, descricao: "" };
        copia.Tipo = tipo ? { id: tipo.id, descricao: tipo.descricao } : { id: copia.tipoId, descricao: "" };
    } else if (endpoint === "cursos") {
        const plataforma = buscarPorId(db.plataformas || [], copia.plataformaId);
        const area = buscarPorId(db.areas || [], copia.areaId);
        const status = buscarPorId(db.status || [], copia.statusId);
        copia.Plataforma = plataforma ? { id: plataforma.id, descricao: plataforma.descricao } : { id: copia.plataformaId, descricao: "" };
        copia.Area = area ? { id: area.id, descricao: area.descricao } : { id: copia.areaId, descricao: "" };
        copia.Status = status ? { id: status.id, descricao: status.descricao } : { id: copia.statusId, descricao: "" };
    } else if (endpoint === "catalogo") {
        const tipo = buscarPorId(db.tipos || [], copia.tipoId);
        const status = buscarPorId(db.status || [], copia.statusId);
        const plataforma = buscarPorId(db.plataformas || [], copia.plataformaId);
        copia.Tipo = tipo ? { id: tipo.id, descricao: tipo.descricao } : { id: copia.tipoId, descricao: "" };
        copia.Status = status ? { id: status.id, descricao: status.descricao } : { id: copia.statusId, descricao: "" };
        copia.Plataforma = plataforma ? { id: plataforma.id, descricao: plataforma.descricao } : { id: copia.plataformaId, descricao: "" };
    } else if (endpoint === "transacoes") {
        const categoria = buscarPorId(db.categorias || [], copia.categoriaId);
        const contaOrigem = buscarPorId(db.contas || [], copia.contaOrigemId);
        const contaDestino = buscarPorId(db.contas || [], copia.contaDestinoId);
        copia.Categoria = categoria ? { id: categoria.id, descricao: categoria.descricao } : null;
        copia.ContaOrigem = contaOrigem ? { id: contaOrigem.id, descricao: contaOrigem.descricao } : null;
        copia.ContaDestino = contaDestino ? { id: contaDestino.id, descricao: contaDestino.descricao } : null;
    }

    return copia;
}

function normalizarPayload(endpoint, dados, existente = {}) {
    const base = { ...existente, ...dados };

    if (endpoint === "tarefas") {
        return {
            ...base,
            tarefa: dados.tarefa ?? dados.Tarefa ?? existente.tarefa ?? "",
            adicionado: dados.adicionado ?? dados.Adicionado ?? existente.adicionado ?? new Date().toISOString(),
            feito: dados.feito ?? dados.Feito ?? existente.feito ?? false
        };
    }

    if (endpoint === "categorias" || endpoint === "status" || endpoint === "tipos" || endpoint === "plataformas") {
        return {
            ...base,
            descricao: dados.descricao ?? dados.Descricao ?? existente.descricao ?? "",
            tipo: dados.tipo ?? dados.Tipo ?? existente.tipo ?? ""
        };
    }

    if (endpoint === "areas") {
        return {
            ...base,
            descricao: dados.descricao ?? dados.Descricao ?? existente.descricao ?? ""
        };
    }

    if (endpoint === "contas") {
        return {
            ...base,
            agencia: dados.agencia ?? dados.Agencia ?? existente.agencia ?? "",
            conta: dados.conta ?? dados.Conta ?? existente.conta ?? "",
            banco: dados.banco ?? dados.Banco ?? existente.banco ?? "",
            descricao: dados.descricao ?? dados.Descricao ?? existente.descricao ?? "",
            tipo: dados.tipo ?? dados.Tipo ?? existente.tipo ?? "",
            saldo: Number(dados.saldo ?? dados.Saldo ?? existente.saldo ?? 0)
        };
    }

    if (endpoint === "agenda") {
        return {
            ...base,
            titulo: dados.titulo ?? dados.Titulo ?? existente.titulo ?? "",
            data: dados.data ?? dados.Data ?? existente.data ?? new Date().toISOString(),
            statusId: extrairId(dados.statusId ?? dados.Status ?? existente.statusId),
            categoriaId: extrairId(dados.categoriaId ?? dados.Categoria ?? existente.categoriaId),
            tipoId: extrairId(dados.tipoId ?? dados.Tipo ?? existente.tipoId),
            recorrente: dados.recorrente ?? dados.Recorrente ?? existente.recorrente ?? false,
            periodicidade: dados.periodicidade ?? dados.Periodicidade ?? existente.periodicidade ?? null
        };
    }

    if (endpoint === "cursos") {
        return {
            ...base,
            capa: dados.capa ?? dados.Capa ?? existente.capa ?? "",
            plataformaId: extrairId(dados.plataformaId ?? dados.escola ?? dados.Plataforma ?? existente.plataformaId),
            aulas: Number(dados.aulas ?? dados.Aulas ?? existente.aulas ?? 0),
            assistido: Number(dados.assistido ?? dados.Assistido ?? existente.assistido ?? 0),
            horas: Number(dados.horas ?? dados.Horas ?? existente.horas ?? 0),
            descricao: dados.descricao ?? dados.tituloCurso ?? dados.Descricao ?? existente.descricao ?? "",
            professor: dados.professor ?? dados.instrutor ?? dados.Professor ?? existente.professor ?? "",
            areaId: extrairId(dados.areaId ?? dados.area ?? dados.Area ?? existente.areaId),
            comprado: dados.comprado ?? dados.dataCompra ?? dados.Comprado ?? existente.comprado ?? null,
            valor: Number(dados.valor ?? dados.Valor ?? existente.valor ?? 0),
            statusId: extrairId(dados.statusId ?? dados.status ?? dados.Status ?? existente.statusId),
            certificado: Boolean(dados.certificado ?? dados.Certificado ?? existente.certificado ?? false)
        };
    }

    if (endpoint === "transacoes") {
        return {
            ...base,
            descricao: dados.descricao ?? dados.Descricao ?? existente.descricao ?? "",
            data: dados.data ?? dados.Data ?? existente.data ?? new Date().toISOString(),
            categoriaId: extrairId(dados.categoriaId ?? dados.Categoria ?? existente.categoriaId),
            contaOrigemId: extrairId(dados.contaOrigemId ?? dados.ContaOrigem ?? existente.contaOrigemId),
            contaDestinoId: extrairId(dados.contaDestinoId ?? dados.ContaDestino ?? existente.contaDestinoId),
            valor: Number(dados.valor ?? dados.Valor ?? existente.valor ?? 0),
            parcelaInicio: dados.parcelaInicio ?? dados.ParcelaInicio ?? existente.parcelaInicio ?? null,
            parcelamento: dados.parcelamento ?? dados.Parcelamento ?? existente.parcelamento ?? false,
            tipo: dados.tipo ?? dados.Tipo ?? existente.tipo ?? "D",
            recorrente: dados.recorrente ?? dados.Recorrente ?? existente.recorrente ?? false,
            periodicidade: dados.periodicidade ?? dados.Periodicidade ?? existente.periodicidade ?? null,
            recorrenciaInicio: dados.recorrenciaInicio ?? dados.RecorrenciaInicio ?? existente.recorrenciaInicio ?? null,
            recorrenciaFim: dados.recorrenciaFim ?? dados.RecorrenciaFim ?? existente.recorrenciaFim ?? null,
            UltimaGeracao: dados.UltimaGeracao ?? dados.ultimaGeracao ?? existente.UltimaGeracao ?? null,
            RecorrenciaId: dados.RecorrenciaId ?? dados.recorrenciaId ?? existente.RecorrenciaId ?? null
        };
    }

    if (endpoint === "catalogo") {
        return {
            ...base,
            titulo: dados.titulo ?? dados.Titulo ?? existente.titulo ?? "",
            capa: dados.capa ?? dados.Capa ?? existente.capa ?? "",
            tipoId: extrairId(dados.tipoId ?? dados.Tipo ?? existente.tipoId),
            statusId: extrairId(dados.statusId ?? dados.Status ?? existente.statusId),
            plataformaId: extrairId(dados.plataformaId ?? dados.Plataforma ?? existente.plataformaId),
            inicio: dados.inicio ?? dados.Inicio ?? existente.inicio ?? null,
            fim: dados.fim ?? dados.Fim ?? existente.fim ?? null,
            episodios: Number(dados.episodios ?? dados.Episodios ?? existente.episodios ?? 0),
            assistidos: Number(dados.assistidos ?? dados.Assistidos ?? existente.assistidos ?? 0),
            temporadas: Number(dados.temporadas ?? dados.Temporadas ?? existente.temporadas ?? 0),
            score: Number(dados.score ?? dados.Score ?? existente.score ?? 0),
            vezes: Number(dados.vezes ?? dados.Vezes ?? existente.vezes ?? 0),
            adicao: dados.adicao ?? dados.Adicao ?? existente.adicao ?? new Date().toISOString(),
            listaTemporadas: Array.isArray(dados.listaTemporadas) ? dados.listaTemporadas : (existente.listaTemporadas || [])
        };
    }

    return base;
}

const api = {
    async buscarDados(endpoint) {
        const db = carregarDB();
        const lista = Array.isArray(db[endpoint]) ? db[endpoint] : [];
        return lista.map(item => hidratarItem(endpoint, item, db));
    },

    async buscarDadosPorId(id, endpoint) {
        const db = carregarDB();
        const lista = Array.isArray(db[endpoint]) ? db[endpoint] : [];
        const encontrado = buscarPorId(lista, id);
        return encontrado ? hidratarItem(endpoint, encontrado, db) : null;
    },

    async buscarDadosPorDescricao(descricao, endpoint, limite = 4, pagina = 1) {
        const db = carregarDB();
        const lista = Array.isArray(db[endpoint]) ? db[endpoint] : [];
        const termo = String(descricao || "").toLowerCase();
        const filtrados = lista.filter(item =>
            String(item.titulo || item.descricao || "").toLowerCase().includes(termo)
        );
        const totalPaginas = Math.max(1, Math.ceil(filtrados.length / limite));
        const paginaAtual = Math.min(Math.max(1, pagina), totalPaginas);
        const inicio = (paginaAtual - 1) * limite;
        const dados = filtrados
            .slice(inicio, inicio + limite)
            .map(item => hidratarItem(endpoint, item, db));

        return {
            dados,
            totalPaginas,
            paginaAtual
        };
    },

    async salvarDados(dados, endpoint) {
        const db = carregarDB();
        if (!Array.isArray(db[endpoint])) {
            db[endpoint] = [];
        }
        const novoId = proximoId(db[endpoint]);
        const registro = normalizarPayload(endpoint, { ...dados, id: novoId });
        db[endpoint].push(registro);
        salvarDB(db);
        return hidratarItem(endpoint, registro, db);
    },

    async atualizarDados(dados, endpoint) {
        const db = carregarDB();
        if (!Array.isArray(db[endpoint])) {
            db[endpoint] = [];
        }
        const idx = db[endpoint].findIndex(item => String(item.id) === String(dados.id));
        if (idx === -1) {
            const registro = normalizarPayload(endpoint, dados);
            db[endpoint].push(registro);
            salvarDB(db);
            return hidratarItem(endpoint, registro, db);
        }
        const atualizado = normalizarPayload(endpoint, dados, db[endpoint][idx]);
        db[endpoint][idx] = atualizado;
        salvarDB(db);
        return hidratarItem(endpoint, atualizado, db);
    },

    async atualizarCampo(dados, endpoint) {
        const db = carregarDB();
        const matchEpisodio = endpoint.match(/episodios\/([^/]+)\/assistido/);
        if (matchEpisodio) {
            const episodioId = matchEpisodio[1];
            for (const item of db.catalogo || []) {
                for (const temp of item.listaTemporadas || []) {
                    for (const ep of temp.listaEpisodios || []) {
                        if (String(ep.id) === String(episodioId)) {
                            ep.assistido = dados.assistido;
                            salvarDB(db);
                            return ep;
                        }
                    }
                }
            }
            return { id: episodioId, ...dados };
        }
        return dados;
    },

    async excluirDados(id, endpoint) {
        const db = carregarDB();
        if (!Array.isArray(db[endpoint])) {
            return;
        }
        db[endpoint] = db[endpoint].filter(item => String(item.id) !== String(id));
        salvarDB(db);
    }
};

export default api;