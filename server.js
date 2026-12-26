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
    { id: 8, descricao: 'Salário', tipo: 'Financeiro' },
    { id: 9, descricao: 'Freelance', tipo: 'Financeiro' },
    { id: 10, descricao: 'Saúde', tipo: 'Financeiro' },
    { id: 11, descricao: 'Assinaturas', tipo: 'Financeiro' },
    { id: 12, descricao: 'Educação', tipo: 'Financeiro' }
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
  contas: [
    {
      id: 1,
      agencia: '0001',
      conta: '12458-9',
      banco: 'Nubank',
      descricao: 'Conta Principal',
      tipo: 'Conta Corrente',
      saldo: 4200
    },
    {
      id: 2,
      agencia: '1420',
      conta: '88341-2',
      banco: 'Itaú',
      descricao: 'Reserva de Emergência',
      tipo: 'Poupança',
      saldo: 12500
    },
    {
      id: 3,
      agencia: '0001',
      conta: '0000-0',
      banco: 'Carteira',
      descricao: 'Dinheiro em Espécie',
      tipo: 'Carteira',
      saldo: 1850
    }
  ],
  gruposTarefas: [
    { id: 1, nome: 'Pessoal', cor: '#1d52a8', icone: 'bi-person' },
    { id: 2, nome: 'Trabalho', cor: '#0f766e', icone: 'bi-briefcase' }
  ],
  tarefas: [],
  agenda: (() => {
    const hoje = new Date();
    const criarDataISO = (offsetDias, hora = 9, minuto = 0) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + offsetDias);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const h = String(hora).padStart(2, '0');
      const min = String(minuto).padStart(2, '0');
      return `${y}-${m}-${day}T${h}:${min}:00.000Z`;
    };
    const criarDataMesOffset = (offsetMeses, dia, hora = 10, minuto = 0) => {
      const base = new Date(hoje.getFullYear(), hoje.getMonth() - offsetMeses, 1);
      const ultimoDia = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
      const d = new Date(base.getFullYear(), base.getMonth(), Math.min(dia, ultimoDia));
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const h = String(hora).padStart(2, '0');
      const min = String(minuto).padStart(2, '0');
      return `${y}-${m}-${day}T${h}:${min}:00.000Z`;
    };

    return [
      // Hoje e próximos dias
      {
        id: 1,
        titulo: 'Reunião de alinhamento semanal',
        data: criarDataISO(0, 10, 0),
        statusId: 2,
        categoriaId: 2,
        tipoId: 1,
        recorrente: true,
        periodicidade: 'Semanal',
        local: 'Google Meet',
        descricao: 'Revisão das entregas da semana e prioridades do próximo sprint.',
        contatosIds: []
      },
      {
        id: 2,
        titulo: 'Consulta odontológica de rotina',
        data: criarDataISO(0, 15, 30),
        statusId: 1,
        categoriaId: 3,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Clínica Sorriso Centro',
        descricao: 'Levar exames anteriores e carteirinha do convênio.',
        contatosIds: []
      },
      {
        id: 3,
        titulo: 'Renovar seguro do automóvel',
        data: criarDataISO(-2, 11, 0),
        statusId: 1,
        categoriaId: 1,
        tipoId: 2,
        recorrente: true,
        periodicidade: 'Anual',
        local: 'Portal da corretora',
        descricao: 'Comparar cotações antes de confirmar a renovação.',
        contatosIds: []
      },
      {
        id: 4,
        titulo: 'Treino de corrida no parque',
        data: criarDataISO(1, 7, 15),
        statusId: 1,
        categoriaId: 3,
        tipoId: 1,
        recorrente: true,
        periodicidade: 'Semanal',
        local: 'Parque Ibirapuera',
        descricao: 'Treino leve de 5 km pela manhã.',
        contatosIds: []
      },
      {
        id: 5,
        titulo: 'Apresentação de proposta comercial',
        data: criarDataISO(2, 14, 0),
        statusId: 1,
        categoriaId: 2,
        tipoId: 3,
        recorrente: false,
        periodicidade: null,
        local: 'Sala 4 — Escritório',
        descricao: 'Apresentar cronograma e escopo detalhado ao cliente.',
        contatosIds: []
      },
      {
        id: 6,
        titulo: 'Jantar de confraternização',
        data: criarDataISO(3, 20, 0),
        statusId: 1,
        categoriaId: 1,
        tipoId: 3,
        recorrente: false,
        periodicidade: null,
        local: 'Restaurante Vila Nova',
        descricao: 'Confirmar reserva para 4 pessoas até meio-dia.',
        contatosIds: []
      },
      {
        id: 7,
        titulo: 'Enviar relatório financeiro mensal',
        data: criarDataISO(5, 16, 30),
        statusId: 1,
        categoriaId: 2,
        tipoId: 2,
        recorrente: true,
        periodicidade: 'Mensal',
        local: 'Sistema interno',
        descricao: 'Consolidar fechamento do mês e anexar comprovantes.',
        contatosIds: []
      },
      {
        id: 8,
        titulo: 'Exames laboratoriais anuais',
        data: criarDataISO(10, 8, 0),
        statusId: 1,
        categoriaId: 3,
        tipoId: 1,
        recorrente: true,
        periodicidade: 'Anual',
        local: 'Laboratório Central',
        descricao: 'Jejum de 12 horas necessário.',
        contatosIds: []
      },
      {
        id: 9,
        titulo: 'Revisão do carro (10.000 km)',
        data: criarDataISO(14, 9, 30),
        statusId: 1,
        categoriaId: 1,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Concessionária Sul',
        descricao: 'Verificar óleo, filtros e alinhamento.',
        contatosIds: []
      },
      // Histórico dos últimos meses para estatísticas e tendência
      {
        id: 10,
        titulo: 'Check-up anual com clínico geral',
        data: criarDataISO(-6, 9, 0),
        statusId: 4,
        categoriaId: 3,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Clínica Vida',
        descricao: 'Consulta concluída, exames solicitados.',
        contatosIds: []
      },
      {
        id: 11,
        titulo: 'Planejamento trimestral de metas',
        data: criarDataISO(-9, 14, 30),
        statusId: 4,
        categoriaId: 2,
        tipoId: 3,
        recorrente: false,
        periodicidade: null,
        local: 'Sala Principal',
        descricao: 'Metas do próximo trimestre definidas com a equipe.',
        contatosIds: []
      },
      {
        id: 12,
        titulo: 'Café com amigo',
        data: criarDataISO(-4, 17, 0),
        statusId: 5,
        categoriaId: 1,
        tipoId: 3,
        recorrente: false,
        periodicidade: null,
        local: 'Cafeteria do Parque',
        descricao: 'Reagendado para o próximo mês.',
        contatosIds: []
      },
      {
        id: 13,
        titulo: 'Fechamento de projeto web',
        data: criarDataMesOffset(1, 18, 16, 0),
        statusId: 4,
        categoriaId: 2,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Remoto',
        descricao: 'Entrega final validada.',
        contatosIds: []
      },
      {
        id: 14,
        titulo: 'Avaliação física na academia',
        data: criarDataMesOffset(1, 7, 8, 30),
        statusId: 4,
        categoriaId: 3,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Academia Forma',
        descricao: 'Plano de treino atualizado.',
        contatosIds: []
      },
      {
        id: 15,
        titulo: 'Organizar documentos pessoais',
        data: criarDataMesOffset(1, 22, 19, 0),
        statusId: 4,
        categoriaId: 1,
        tipoId: 2,
        recorrente: true,
        periodicidade: 'Mensal',
        local: 'Casa',
        descricao: 'Backup na nuvem e revisão de faturas.',
        contatosIds: []
      },
      {
        id: 16,
        titulo: 'Workshop de produtividade',
        data: criarDataMesOffset(2, 11, 13, 30),
        statusId: 4,
        categoriaId: 2,
        tipoId: 3,
        recorrente: false,
        periodicidade: null,
        local: 'Auditório Paulista',
        descricao: 'Sessão prática de organização de rotina.',
        contatosIds: []
      },
      {
        id: 17,
        titulo: 'Consulta dermatologista',
        data: criarDataMesOffset(2, 19, 10, 45),
        statusId: 5,
        categoriaId: 3,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Clínica Norte',
        descricao: 'Cancelada por imprevisto.',
        contatosIds: []
      },
      {
        id: 18,
        titulo: 'Revisão de contratos',
        data: criarDataMesOffset(2, 25, 15, 0),
        statusId: 4,
        categoriaId: 2,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Escritório',
        descricao: 'Todos os aditivos assinados.',
        contatosIds: []
      },
      {
        id: 19,
        titulo: 'Aniversário de casamento dos pais',
        data: criarDataMesOffset(3, 12, 19, 30),
        statusId: 4,
        categoriaId: 1,
        tipoId: 3,
        recorrente: false,
        periodicidade: null,
        local: 'Casa dos pais',
        descricao: 'Jantar em família.',
        contatosIds: []
      },
      {
        id: 20,
        titulo: 'Sprint review e retrospectiva',
        data: criarDataMesOffset(3, 21, 11, 0),
        statusId: 4,
        categoriaId: 2,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Google Meet',
        descricao: 'Feedback consolidado.',
        contatosIds: []
      },
      {
        id: 21,
        titulo: 'Sessão de fisioterapia',
        data: criarDataMesOffset(4, 15, 18, 0),
        statusId: 4,
        categoriaId: 3,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Clínica Movimento',
        descricao: 'Alta das sessões concluída.',
        contatosIds: []
      },
      {
        id: 22,
        titulo: 'Palestra de tecnologia',
        data: criarDataMesOffset(4, 24, 20, 30),
        statusId: 4,
        categoriaId: 2,
        tipoId: 3,
        recorrente: false,
        periodicidade: null,
        local: 'Online',
        descricao: 'Transmissão ao vivo acompanhada.',
        contatosIds: []
      },
      {
        id: 23,
        titulo: 'Planejamento de férias',
        data: criarDataMesOffset(5, 9, 19, 0),
        statusId: 4,
        categoriaId: 1,
        tipoId: 2,
        recorrente: false,
        periodicidade: null,
        local: 'Casa',
        descricao: 'Roteiro e reservas definidos.',
        contatosIds: []
      },
      {
        id: 24,
        titulo: 'Reunião com contador',
        data: criarDataMesOffset(5, 17, 10, 0),
        statusId: 4,
        categoriaId: 2,
        tipoId: 1,
        recorrente: false,
        periodicidade: null,
        local: 'Escritório Contábil',
        descricao: 'Revisão fiscal concluída.',
        contatosIds: []
      }
    ];
  })(),
  contatos: [],
  cursos: (() => {
    const hoje = new Date();
    const dataMesOffset = (offsetMeses, dia = 12) => {
      const base = new Date(hoje.getFullYear(), hoje.getMonth() - offsetMeses, 1);
      const ultimoDia = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
      const d = new Date(base.getFullYear(), base.getMonth(), Math.min(dia, ultimoDia));
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}T12:00:00.000Z`;
    };

    return [
      {
        id: 1,
        descricao: 'JavaScript Moderno e Arquitetura Front-end',
        professor: 'Lucas Andrade',
        plataformaId: 6, // Alura
        areaId: 1, // Tecnologia
        statusId: 3, // Cursando
        aulas: 64,
        assistido: 42,
        horas: 36,
        valor: 299.9,
        comprado: dataMesOffset(2, 10),
        certificado: false,
        capa: '',
        link: '',
        anotacoes: 'Focar nos módulos de assincronismo e padrões de projeto.'
      },
      {
        id: 2,
        descricao: 'UI Design: Sistemas Visuais e Tipografia',
        professor: 'Marina Costa',
        plataformaId: 5, // Udemy
        areaId: 2, // Design
        statusId: 3, // Cursando
        aulas: 48,
        assistido: 31,
        horas: 18,
        valor: 129.9,
        comprado: dataMesOffset(1, 18),
        certificado: false,
        capa: '',
        link: '',
        anotacoes: 'Aplicar checklist de contraste e hierarquia nos projetos pessoais.'
      },
      {
        id: 3,
        descricao: 'Lettering Criativo: Do Rascunho ao Digital',
        professor: 'Camila Freitas',
        plataformaId: 5, // Udemy
        areaId: 4, // Lettering
        statusId: 4, // Concluído
        aulas: 32,
        assistido: 32,
        horas: 12,
        valor: 89.9,
        comprado: dataMesOffset(5, 6),
        certificado: true,
        capa: '',
        link: '',
        anotacoes: 'Projeto final finalizado com pôster em brush pen.'
      },
      {
        id: 4,
        descricao: 'Fundamentos do Desenho de Observação',
        professor: 'Rafael Nogueira',
        plataformaId: 7, // Coursera
        areaId: 3, // Desenho
        statusId: 3, // Cursando
        aulas: 40,
        assistido: 18,
        horas: 22,
        valor: 199.0,
        comprado: dataMesOffset(3, 14),
        certificado: false,
        capa: '',
        link: '',
        anotacoes: 'Praticar 20 minutos de perspectiva e sombra por sessão.'
      },
      {
        id: 5,
        descricao: 'Aquarela Botânica para Iniciantes',
        professor: 'Beatriz Monteiro',
        plataformaId: 5, // Udemy
        areaId: 5, // Aquarela
        statusId: 4, // Concluído
        aulas: 28,
        assistido: 28,
        horas: 14,
        valor: 119.9,
        comprado: dataMesOffset(4, 21),
        certificado: true,
        capa: '',
        link: '',
        anotacoes: 'Caderno de misturas de pigmentos concluído.'
      },
      {
        id: 6,
        descricao: 'Encadernação Artesanal: Costura Copta',
        professor: 'Henrique Dias',
        plataformaId: 5, // Udemy
        areaId: 6, // Encadernação
        statusId: 1, // Pendente
        aulas: 22,
        assistido: 0,
        horas: 9,
        valor: 79.9,
        comprado: dataMesOffset(0, 8),
        certificado: false,
        capa: '',
        link: '',
        anotacoes: 'Separar papel pólen e linha encerada antes de iniciar.'
      },
      {
        id: 7,
        descricao: 'Node.js, APIs REST e Boas Práticas',
        professor: 'Diego Fernandes',
        plataformaId: 6, // Alura
        areaId: 1, // Tecnologia
        statusId: 4, // Concluído
        aulas: 52,
        assistido: 52,
        horas: 28,
        valor: 349.0,
        comprado: dataMesOffset(6, 5),
        certificado: true,
        capa: '',
        link: '',
        anotacoes: 'Revisão de middlewares, validações e organização em camadas.'
      },
      {
        id: 8,
        descricao: 'Introdução a Figma e Prototipagem',
        professor: 'Ana Paula Silva',
        plataformaId: 7, // Coursera
        areaId: 2, // Design
        statusId: 4, // Concluído
        aulas: 30,
        assistido: 30,
        horas: 15,
        valor: 0,
        comprado: dataMesOffset(7, 15),
        certificado: true,
        capa: '',
        link: '',
        anotacoes: 'Curso gratuito excelente sobre auto layout e componentes.'
      },
      {
        id: 9,
        descricao: 'Cores, Luz e Atmosfera na Aquarela',
        professor: 'Beatriz Monteiro',
        plataformaId: 5, // Udemy
        areaId: 5, // Aquarela
        statusId: 2, // Em andamento
        aulas: 24,
        assistido: 6,
        horas: 11,
        valor: 94.9,
        comprado: dataMesOffset(1, 3),
        certificado: false,
        capa: '',
        link: '',
        anotacoes: 'Estudar transparência em camadas.'
      },
      {
        id: 10,
        descricao: 'SQL e Modelagem de Bancos de Dados',
        professor: 'Guilherme Oliveira',
        plataformaId: 6, // Alura
        areaId: 1, // Tecnologia
        statusId: 1, // Pendente
        aulas: 36,
        assistido: 0,
        horas: 16,
        valor: 189.0,
        comprado: dataMesOffset(0, 15),
        certificado: false,
        capa: '',
        link: '',
        anotacoes: 'Planejado para iniciar após concluir JavaScript Moderno.'
      }
    ];
  })(),
  transacoes: (() => {
    const hoje = new Date();
    const fmt = (ano, mes, dia) => {
      const d = new Date(ano, mes, dia);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    const lista = [];
    let seq = 1;
    const add = (item) => lista.push({ id: seq++, pago: true, recorrente: false, parcelamento: false, ...item });

    for (let offset = 5; offset >= 0; offset--) {
      const base = new Date(hoje.getFullYear(), hoje.getMonth() - offset, 1);
      const y = base.getFullYear();
      const m = base.getMonth();
      const isAtual = offset === 0;
      const diaHoje = hoje.getDate();

      // Receitas
      add({
        descricao: 'Salário mensal',
        data: fmt(y, m, 5),
        categoriaId: 8,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: 6800,
        tipo: 'R',
        recorrente: isAtual,
        periodicidade: isAtual ? 'Mensal' : null,
        recorrenciaInicio: isAtual ? fmt(y, m, 5) : null,
        ultimaGeracao: isAtual ? fmt(y, m, 5) : null,
        pago: !isAtual || diaHoje >= 5
      });

      if (offset % 2 === 0 || offset === 1) {
        add({
          descricao: offset === 0 ? 'Projeto consultoria web' : 'Freela design & front-end',
          data: fmt(y, m, 14),
          categoriaId: 9,
          contaOrigemId: 1,
          contaDestinoId: null,
          valor: [1200, 1850, 950, 1600, 2100, 1400][offset] || 1200,
          tipo: 'R',
          pago: !isAtual || diaHoje >= 14
        });
      }

      // Despesas fixas e variáveis
      add({
        descricao: 'Aluguel e condomínio',
        data: fmt(y, m, 8),
        categoriaId: 6,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: -1850,
        tipo: 'D',
        recorrente: isAtual,
        periodicidade: isAtual ? 'Mensal' : null,
        recorrenciaInicio: isAtual ? fmt(y, m, 8) : null,
        ultimaGeracao: isAtual ? fmt(y, m, 8) : null,
        pago: !isAtual || diaHoje >= 8
      });
      add({
        descricao: 'Supermercado do mês',
        data: fmt(y, m, 10),
        categoriaId: 4,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: -(640 + (offset * 38) % 190),
        tipo: 'D',
        pago: !isAtual || diaHoje >= 10
      });
      add({
        descricao: 'Restaurantes e cafés',
        data: fmt(y, m, 18),
        categoriaId: 4,
        contaOrigemId: 3,
        contaDestinoId: null,
        valor: -(210 + (offset * 47) % 140),
        tipo: 'D',
        pago: !isAtual || diaHoje >= 18
      });
      add({
        descricao: 'Transporte e aplicativos',
        data: fmt(y, m, 12),
        categoriaId: 5,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: -(280 + (offset * 29) % 120),
        tipo: 'D',
        pago: !isAtual || diaHoje >= 12
      });
      add({
        descricao: 'Streaming e nuvem',
        data: fmt(y, m, 15),
        categoriaId: 11,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: -119.9,
        tipo: 'D',
        recorrente: isAtual,
        periodicidade: isAtual ? 'Mensal' : null,
        recorrenciaInicio: isAtual ? fmt(y, m, 15) : null,
        ultimaGeracao: isAtual ? fmt(y, m, 15) : null,
        pago: !isAtual || diaHoje >= 15
      });
      add({
        descricao: 'Cinema, passeios e lazer',
        data: fmt(y, m, 22),
        categoriaId: 7,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: -(240 + (offset * 55) % 210),
        tipo: 'D',
        pago: !isAtual || diaHoje >= 22
      });
      add({
        descricao: 'Farmácia e consultas',
        data: fmt(y, m, 19),
        categoriaId: 10,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: -(offset % 2 === 0 ? 185 : 92.5),
        tipo: 'D',
        pago: !isAtual || diaHoje >= 19
      });
      add({
        descricao: 'Cursos e livros',
        data: fmt(y, m, 21),
        categoriaId: 12,
        contaOrigemId: 1,
        contaDestinoId: null,
        valor: -149.9,
        tipo: 'D',
        pago: !isAtual || diaHoje >= 21
      });

      // Transferência mensal para reserva
      add({
        descricao: 'Aporte mensal para reserva',
        data: fmt(y, m, 6),
        categoriaId: null,
        contaOrigemId: 1,
        contaDestinoId: 2,
        valor: 800,
        tipo: 'T',
        pago: !isAtual || diaHoje >= 6
      });
    }

    // Próximas contas a vencer (futuras a partir de hoje)
    const addDias = (dias) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias);
      return fmt(d.getFullYear(), d.getMonth(), d.getDate());
    };
    add({
      descricao: 'Conta de energia elétrica',
      data: addDias(2),
      categoriaId: 6,
      contaOrigemId: 1,
      contaDestinoId: null,
      valor: -238.4,
      tipo: 'D',
      pago: false
    });
    add({
      descricao: 'Internet fibra',
      data: addDias(4),
      categoriaId: 11,
      contaOrigemId: 1,
      contaDestinoId: null,
      valor: -129.9,
      tipo: 'D',
      pago: false
    });
    add({
      descricao: 'Notebook (parcela 2/6)',
      data: addDias(7),
      categoriaId: 12,
      contaOrigemId: 1,
      contaDestinoId: null,
      valor: -550,
      tipo: 'D',
      parcelamento: true,
      parcelaInicio: 6,
      pago: false
    });
    add({
      descricao: 'Seguro automóvel',
      data: addDias(12),
      categoriaId: 5,
      contaOrigemId: 1,
      contaDestinoId: null,
      valor: -315,
      tipo: 'D',
      pago: false
    });

    return lista;
  })(),
  catalogo: (() => {
    const hoje = new Date();
    const diasAtras = (dias) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const isoDiasAtras = (dias) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias, 20, 0, 0);
      return d.toISOString();
    };

    return [
      {
        id: 1,
        titulo: 'Ruptura',
        original_name: 'Severance',
        capa: '',
        poster_path: '',
        tipoId: 4, // Série
        statusId: 6, // Assistindo
        plataformaId: 2, // Prime Video
        inicio: diasAtras(18),
        fim: null,
        episodios: 19,
        assistidos: 12,
        temporadas: 2,
        score: 9.5,
        vezes: 1,
        adicao: isoDiasAtras(22),
        id_tmdb: '',
        overview: 'Funcionários de uma empresa de biotecnologia passam por um procedimento que separa cirurgicamente suas memórias pessoais e profissionais.',
        popularity: 92.4,
        first_air_date: '2022-02-18',
        year: 2022,
        vote_average: 8.4
      },
      {
        id: 2,
        titulo: 'Frieren e a Jornada para o Além',
        original_name: 'Sousou no Frieren',
        capa: '',
        poster_path: '',
        tipoId: 5, // Anime
        statusId: 9, // Completo
        plataformaId: 3, // Crunchyroll
        inicio: diasAtras(75),
        fim: diasAtras(42),
        episodios: 28,
        assistidos: 28,
        temporadas: 1,
        score: 10,
        vezes: 2,
        adicao: isoDiasAtras(80),
        id_tmdb: '',
        overview: 'Após derrotar o Rei Demônio, a maga elfa Frieren inicia uma jornada introspectiva para compreender melhor o tempo e as relações humanas.',
        popularity: 88.1,
        first_air_date: '2023-09-29',
        year: 2023,
        vote_average: 8.9
      },
      {
        id: 3,
        titulo: 'Duna: Parte Dois',
        original_name: 'Dune: Part Two',
        capa: '',
        poster_path: '',
        tipoId: 6, // Filme
        statusId: 9, // Completo
        plataformaId: 2, // Prime Video
        inicio: diasAtras(35),
        fim: diasAtras(35),
        episodios: 1,
        assistidos: 1,
        temporadas: 0,
        score: 9,
        vezes: 2,
        adicao: isoDiasAtras(38),
        id_tmdb: '',
        overview: 'Paul Atreides se une a Chani e aos Fremen em uma jornada de vingança contra os conspiradores que destruíram sua família.',
        popularity: 96.5,
        first_air_date: '2024-02-27',
        year: 2024,
        vote_average: 8.2
      },
      {
        id: 4,
        titulo: 'O Urso',
        original_name: 'The Bear',
        capa: '',
        poster_path: '',
        tipoId: 4, // Série
        statusId: 6, // Assistindo
        plataformaId: 4, // Disney+
        inicio: diasAtras(14),
        fim: null,
        episodios: 28,
        assistidos: 19,
        temporadas: 3,
        score: 8.5,
        vezes: 1,
        adicao: isoDiasAtras(16),
        id_tmdb: '',
        overview: 'Um jovem chef premiado retorna a Chicago para administrar a modesta lanchonete de sua família em meio a desafios intensos.',
        popularity: 79.3,
        first_air_date: '2022-06-23',
        year: 2022,
        vote_average: 8.6
      },
      {
        id: 5,
        titulo: 'Dark',
        original_name: 'Dark',
        capa: '',
        poster_path: '',
        tipoId: 4, // Série
        statusId: 7, // Re-Assistindo
        plataformaId: 1, // Netflix
        inicio: diasAtras(10),
        fim: null,
        episodios: 26,
        assistidos: 9,
        temporadas: 3,
        score: 9.5,
        vezes: 3,
        adicao: isoDiasAtras(145),
        id_tmdb: '',
        overview: 'O desaparecimento de duas crianças em uma cidade alemã expõe segredos e conexões entre quatro famílias através de diferentes gerações.',
        popularity: 71.2,
        first_air_date: '2017-12-01',
        year: 2017,
        vote_average: 8.4
      },
      {
        id: 6,
        titulo: 'Nosso Planeta',
        original_name: 'Our Planet',
        capa: '',
        poster_path: '',
        tipoId: 7, // Documentário
        statusId: 9, // Completo
        plataformaId: 1, // Netflix
        inicio: '2025-03-10',
        fim: '2025-03-24',
        episodios: 8,
        assistidos: 8,
        temporadas: 1,
        score: 9,
        vezes: 1,
        adicao: '2025-03-08T20:00:00.000Z',
        id_tmdb: '',
        overview: 'Uma jornada visual pelas maravilhas naturais do planeta e o impacto das mudanças climáticas nos habitats selvagens.',
        popularity: 54.0,
        first_air_date: '2019-04-05',
        year: 2019,
        vote_average: 8.8
      },
      {
        id: 7,
        titulo: 'A Viagem de Chihiro',
        original_name: 'Sen to Chihiro no Kamikakushi',
        capa: '',
        poster_path: '',
        tipoId: 6, // Filme
        statusId: 9, // Completo
        plataformaId: 1, // Netflix
        inicio: '2024-08-14',
        fim: '2024-08-14',
        episodios: 1,
        assistidos: 1,
        temporadas: 0,
        score: 9.5,
        vezes: 4,
        adicao: '2024-08-10T20:00:00.000Z',
        id_tmdb: '',
        overview: 'Durante a mudança de sua família, Chihiro entra em um mundo habitado por espíritos e criaturas mágicas para salvar seus pais.',
        popularity: 82.6,
        first_air_date: '2001-07-20',
        year: 2001,
        vote_average: 8.5
      },
      {
        id: 8,
        titulo: 'Andor',
        original_name: 'Andor',
        capa: '',
        poster_path: '',
        tipoId: 4, // Série
        statusId: 8, // Planejando
        plataformaId: 4, // Disney+
        inicio: null,
        fim: null,
        episodios: 12,
        assistidos: 0,
        temporadas: 1,
        score: 0,
        vezes: 0,
        adicao: isoDiasAtras(5),
        id_tmdb: '',
        overview: 'A jornada de Cassian Andor anos antes dos eventos de Rogue One, mostrando o nascimento da resistência contra o Império.',
        popularity: 68.4,
        first_air_date: '2022-09-21',
        year: 2022,
        vote_average: 8.2
      },
      {
        id: 9,
        titulo: 'Jujutsu Kaisen',
        original_name: 'Jujutsu Kaisen',
        capa: '',
        poster_path: '',
        tipoId: 5, // Anime
        statusId: 10, // Pausado
        plataformaId: 3, // Crunchyroll
        inicio: diasAtras(52),
        fim: null,
        episodios: 47,
        assistidos: 24,
        temporadas: 2,
        score: 8,
        vezes: 1,
        adicao: isoDiasAtras(58),
        id_tmdb: '',
        overview: 'Um estudante engole um talismã amaldiçoado e passa a integrar uma escola secreta de feiticeiros para enfrentar maldições.',
        popularity: 90.0,
        first_air_date: '2020-10-03',
        year: 2020,
        vote_average: 8.6
      },
      {
        id: 10,
        titulo: 'Oppenheimer',
        original_name: 'Oppenheimer',
        capa: '',
        poster_path: '',
        tipoId: 6, // Filme
        statusId: 9, // Completo
        plataformaId: 2, // Prime Video
        inicio: '2025-09-18',
        fim: '2025-09-18',
        episodios: 1,
        assistidos: 1,
        temporadas: 0,
        score: 8.5,
        vezes: 1,
        adicao: '2025-09-15T20:00:00.000Z',
        id_tmdb: '',
        overview: 'A história do físico J. Robert Oppenheimer e seu papel central no desenvolvimento do Projeto Manhattan.',
        popularity: 85.9,
        first_air_date: '2023-07-19',
        year: 2023,
        vote_average: 8.1
      },
      {
        id: 11,
        titulo: 'Planeta Terra III',
        original_name: 'Planet Earth III',
        capa: '',
        poster_path: '',
        tipoId: 7, // Documentário
        statusId: 8, // Planejando
        plataformaId: 4, // Disney+
        inicio: null,
        fim: null,
        episodios: 8,
        assistidos: 0,
        temporadas: 1,
        score: 0,
        vezes: 0,
        adicao: isoDiasAtras(12),
        id_tmdb: '',
        overview: 'Novos registros em alta definição revelam comportamentos inéditos da fauna em ecossistemas extremos ao redor do mundo.',
        popularity: 42.3,
        first_air_date: '2023-10-22',
        year: 2023,
        vote_average: 8.7
      },
      {
        id: 12,
        titulo: '1899',
        original_name: '1899',
        capa: '',
        poster_path: '',
        tipoId: 4, // Série
        statusId: 11, // Dropado
        plataformaId: 1, // Netflix
        inicio: diasAtras(130),
        fim: diasAtras(120),
        episodios: 8,
        assistidos: 3,
        temporadas: 1,
        score: 5.5,
        vezes: 1,
        adicao: isoDiasAtras(135),
        id_tmdb: '',
        overview: 'Passageiros de um navio a vapor rumo a Nova York encontram um mistério perturbador após cruzarem com uma embarcação à deriva.',
        popularity: 48.2,
        first_air_date: '2022-11-17',
        year: 2022,
        vote_average: 7.4
      }
    ];
  })(),
  temporada: [],
  episodios: [],
  etiquetas: [
    { id: 1, nome: 'Reflexões', slug: 'reflexoes', tipo: 'Diario', dataCriacao: '2026-10-12T18:30:00.000Z' },
    { id: 2, nome: 'Rotina', slug: 'rotina', tipo: 'Diario', dataCriacao: '2026-10-12T18:30:00.000Z' },
    { id: 3, nome: 'Viagem', slug: 'viagem', tipo: 'Diario', dataCriacao: '2026-11-08T21:15:00.000Z' },
    { id: 4, nome: 'Projetos', slug: 'projetos', tipo: 'Diario', dataCriacao: '2026-12-02T14:10:00.000Z' },
    { id: 5, nome: 'Leitura', slug: 'leitura', tipo: 'Diario', dataCriacao: '2026-12-20T22:00:00.000Z' }
  ],
  diario: [
    {
      id: 1,
      titulo: 'Fechando o ano com mais clareza e menos pressa',
      conteudo:
        'Tirei a tarde para reler as anotações dos últimos meses e organizar o que realmente importa para o próximo ciclo. Percebi que os dias mais produtivos não foram os mais corridos, mas aqueles em que escolhi poucas prioridades e fui até o fim em cada uma delas.\n\nTambém reservei um tempo para caminhar sem fones de ouvido no fim da tarde. Ouvir o movimento da rua, notar o vento fresco e desacelerar o ritmo ajudou a colocar várias ideias em perspectiva.\n\nPara janeiro, quero manter esse hábito de escrever pelo menos duas vezes por semana neste diário. Registrar o que acontece sem esperar grandes eventos transforma pequenos momentos em memórias fáceis de revisitar.',
      resumo:
        'Uma pausa no fim do ano para reler anotações antigas, reconhecer o valor das prioridades simples e planejar uma rotina mais calma.',
      dataOcorrido: '2026-12-22',
      dataCriacao: '2026-12-22T20:15:00.000Z',
      dataAtualizacao: '2026-12-22T20:15:00.000Z',
      etiquetasIds: [1, 2]
    },
    {
      id: 2,
      titulo: 'Notas sobre o livro que me fez repensar hábitos',
      conteudo:
        'Terminei a leitura antes de dormir e marquei pelo menos uma dúzia de trechos para consultar depois. A principal lição ficou muito clara: pequenas mudanças consistentes superam metas ambiciosas abandonadas na terceira semana.\n\nDecidi aplicar uma versão bem simples disso já nesta semana: deixar o caderno de anotações aberto em cima da mesa e reservar quinze minutos logo depois do café para planejar o dia.',
      resumo:
        'Reflexões após terminar a leitura da semana e como aplicar pequenas melhorias contínuas no dia a dia.',
      dataOcorrido: '2026-12-05',
      dataCriacao: '2026-12-05T22:40:00.000Z',
      dataAtualizacao: '2026-12-05T22:40:00.000Z',
      etiquetasIds: [5, 2, 1]
    },
    {
      id: 3,
      titulo: 'Fim de semana na serra e café na varanda',
      conteudo:
        'Saímos cedo no sábado para aproveitar a estrada tranquila. Chegando à pousada, a neblina ainda cobria boa parte do vale e o frio convidava a preparar um café bem passado.\n\nPassamos a tarde sem olhar o relógio: caminhada curta pela trilha da mata, almoço caseiro e conversa boa à noite. Voltar para a cidade depois de dois dias assim renova completamente a energia.',
      resumo:
        'Dois dias tranquilos na serra com trilha leve, manhã fria e tempo de descanso longe das telas.',
      dataOcorrido: '2026-11-14',
      dataCriacao: '2026-11-15T19:10:00.000Z',
      dataAtualizacao: '2026-11-15T19:10:00.000Z',
      etiquetasIds: [3, 1]
    },
    {
      id: 4,
      titulo: 'Organizando a estrutura dos projetos pessoais',
      conteudo:
        'Dediquei o domingo a revisar ideias antigas que estavam espalhadas em blocos de notas diferentes. Reunir tudo em um só lugar tirou aquela sensação constante de esquecer algo importante.\n\nSeparei os projetos em andamento daqueles que ficam apenas na lista de curiosidades para o futuro. Agora cada semana começa com um foco bem definido.',
      resumo:
        'Consolidação de ideias e anotações de projetos pessoais em um único fluxo organizado.',
      dataOcorrido: '2026-10-12',
      dataCriacao: '2026-10-12T18:30:00.000Z',
      dataAtualizacao: '2026-10-12T18:30:00.000Z',
      etiquetasIds: [4, 2]
    }
  ]
};

const nextIds = Object.fromEntries(
  Object.entries(db).map(([key, rows]) => [
    key,
    rows.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1
  ])
);

const findById = (collection, id) =>
  (db[collection] || []).find((item) => String(item.id) === String(id)) || null;

const gerarSlug = (texto = '') =>
  String(texto)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const gerarResumoDiario = (conteudo = '', limite = 220) => {
  const limpo = String(conteudo).replace(/\s+/g, ' ').trim();
  if (limpo.length <= limite) return limpo;
  return `${limpo.slice(0, limite).trimEnd()}...`;
};

const resolverEtiquetasDiario = (etiquetasRaw) => {
  if (!Array.isArray(etiquetasRaw)) return null;
  const ids = [];
  const slugsVistos = new Set();

  for (const item of etiquetasRaw) {
    const nome =
      typeof item === 'object' && item !== null
        ? String(item.nome ?? item.name ?? item.label ?? '').trim()
        : String(item ?? '').trim();
    const slug = gerarSlug(nome);
    if (!nome || !slug || slugsVistos.has(slug)) continue;
    slugsVistos.add(slug);

    let etiqueta = db.etiquetas.find((e) => e.slug === slug);
    if (!etiqueta) {
      etiqueta = {
        id: nextIds.etiquetas++,
        nome,
        slug,
        tipo: typeof item === 'object' && item?.tipo ? String(item.tipo).trim() : 'Diario',
        dataCriacao: new Date().toISOString()
      };
      db.etiquetas.push(etiqueta);
    }
    ids.push(etiqueta.id);
  }

  return ids;
};

const ordenarEntradasDiario = (lista) =>
  [...lista].sort((a, b) => {
    const dataA = String(a.dataOcorrido || '').slice(0, 10);
    const dataB = String(b.dataOcorrido || '').slice(0, 10);
    if (dataA !== dataB) return dataB.localeCompare(dataA);
    const criacaoA = String(a.dataCriacao || '');
    const criacaoB = String(b.dataCriacao || '');
    if (criacaoA !== criacaoB) return criacaoB.localeCompare(criacaoA);
    return Number(b.id) - Number(a.id);
  });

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
    const parseNum = (v) => {
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string') {
        const limpo = v.replace(/[^\d.,-]/g, '').trim();
        if (!limpo) return 0;
        const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
        const num = Number(normalizado);
        return Number.isFinite(num) ? num : 0;
      }
      return 0;
    };
    if (normalized.Agencia !== undefined && normalized.agencia === undefined) normalized.agencia = normalized.Agencia;
    if (normalized.Conta !== undefined && normalized.conta === undefined) normalized.conta = normalized.Conta;
    if (normalized.Banco !== undefined && normalized.banco === undefined) normalized.banco = normalized.Banco;
    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.Tipo !== undefined && normalized.tipo === undefined) normalized.tipo = normalized.Tipo;
    if (normalized.Saldo !== undefined && normalized.saldo === undefined) normalized.saldo = normalized.Saldo;
    if (normalized.saldo !== undefined) normalized.saldo = parseNum(normalized.saldo);
    if (typeof normalized.agencia === 'string') normalized.agencia = normalized.agencia.trim();
    if (typeof normalized.conta === 'string') normalized.conta = normalized.conta.trim();
    if (typeof normalized.banco === 'string') normalized.banco = normalized.banco.trim();
    if (typeof normalized.descricao === 'string') normalized.descricao = normalized.descricao.trim();
    if (typeof normalized.tipo === 'string') normalized.tipo = normalized.tipo.trim();

    delete normalized.Agencia;
    delete normalized.Conta;
    delete normalized.Banco;
    delete normalized.Descricao;
    delete normalized.Tipo;
    delete normalized.Saldo;
  }

  if (collection === 'agenda') {
    const parseRefId = (v) => {
      if (v === null || v === undefined || v === '') return null;
      const bruto = typeof v === 'object' ? v?.id : v;
      if (bruto === null || bruto === undefined || bruto === '') return null;
      const num = Number(bruto);
      return Number.isNaN(num) ? bruto : num;
    };
    const tem = (chave) => Object.prototype.hasOwnProperty.call(normalized, chave);

    if (normalized.Titulo !== undefined && normalized.titulo === undefined) normalized.titulo = normalized.Titulo;
    if (normalized.Status !== undefined && normalized.statusId === undefined) {
      normalized.statusId = parseRefId(normalized.Status);
    }
    if (normalized.Categoria !== undefined && normalized.categoriaId === undefined) {
      normalized.categoriaId = parseRefId(normalized.Categoria);
    }
    if (normalized.Tipo !== undefined && normalized.tipoId === undefined) {
      normalized.tipoId = parseRefId(normalized.Tipo);
    }
    if (normalized.Data !== undefined && normalized.data === undefined) normalized.data = normalized.Data;
    if (normalized.Recorrente !== undefined && normalized.recorrente === undefined) normalized.recorrente = normalized.Recorrente;
    if (normalized.Periodicidade !== undefined && normalized.periodicidade === undefined) normalized.periodicidade = normalized.Periodicidade;
    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.Local !== undefined && normalized.local === undefined) normalized.local = normalized.Local;
    if (normalized.Capa !== undefined && normalized.capa === undefined) normalized.capa = normalized.Capa;
    if (normalized.ContatosIds !== undefined && normalized.contatosIds === undefined) normalized.contatosIds = normalized.ContatosIds;
    if (normalized.Contatos !== undefined && normalized.contatosIds === undefined) {
      normalized.contatosIds = Array.isArray(normalized.Contatos)
        ? normalized.Contatos.map((c) => (typeof c === 'object' && c !== null ? c.id : c))
        : [];
      delete normalized.Contatos;
    }

    if (tem('titulo') && typeof normalized.titulo === 'string') normalized.titulo = normalized.titulo.trim();
    if (tem('descricao')) normalized.descricao = typeof normalized.descricao === 'string' ? normalized.descricao.trim() : '';
    if (tem('local')) normalized.local = typeof normalized.local === 'string' ? normalized.local.trim() : '';
    if (tem('statusId')) normalized.statusId = parseRefId(normalized.statusId);
    if (tem('categoriaId')) normalized.categoriaId = parseRefId(normalized.categoriaId);
    if (tem('tipoId')) normalized.tipoId = parseRefId(normalized.tipoId);
    if (tem('recorrente')) normalized.recorrente = Boolean(normalized.recorrente);
    if (tem('recorrente') && !normalized.recorrente) {
      normalized.periodicidade = null;
    } else if (tem('periodicidade')) {
      normalized.periodicidade = normalized.periodicidade ? String(normalized.periodicidade).trim() : null;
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

    delete normalized.Titulo;
    delete normalized.Status;
    delete normalized.Categoria;
    delete normalized.Tipo;
    delete normalized.Data;
    delete normalized.Recorrente;
    delete normalized.Periodicidade;
    delete normalized.Descricao;
    delete normalized.Local;
    delete normalized.Capa;
    delete normalized.ContatosIds;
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
    const parseNum = (v) => {
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string') {
        const limpo = v.replace(/[^\d.,-]/g, '').trim();
        if (!limpo) return 0;
        const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
        const num = Number(normalizado);
        return Number.isFinite(num) ? num : 0;
      }
      return 0;
    };
    const parseRefId = (v) => {
      if (v === null || v === undefined || v === '') return null;
      const bruto = typeof v === 'object' ? v?.id : v;
      if (bruto === null || bruto === undefined || bruto === '') return null;
      const num = Number(bruto);
      return Number.isNaN(num) ? bruto : num;
    };
    const tem = (chave) => Object.prototype.hasOwnProperty.call(normalized, chave);

    if (normalized.tituloCurso !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.tituloCurso;
    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.instrutor !== undefined && normalized.professor === undefined) normalized.professor = normalized.instrutor;
    if (normalized.Professor !== undefined && normalized.professor === undefined) normalized.professor = normalized.Professor;
    if (normalized.escola !== undefined && normalized.plataformaId === undefined) normalized.plataformaId = normalized.escola;
    if (normalized.Plataforma !== undefined && normalized.plataformaId === undefined) normalized.plataformaId = normalized.Plataforma;
    if (normalized.area !== undefined && normalized.areaId === undefined) normalized.areaId = normalized.area;
    if (normalized.Area !== undefined && normalized.areaId === undefined) normalized.areaId = normalized.Area;
    if (normalized.status !== undefined && normalized.statusId === undefined) normalized.statusId = normalized.status;
    if (normalized.Status !== undefined && normalized.statusId === undefined) normalized.statusId = normalized.Status;
    if (normalized.dataCompra !== undefined && normalized.comprado === undefined) normalized.comprado = normalized.dataCompra;
    if (normalized.Comprado !== undefined && normalized.comprado === undefined) normalized.comprado = normalized.Comprado;
    if (normalized.Capa !== undefined && normalized.capa === undefined) normalized.capa = normalized.Capa;
    if (normalized.Aulas !== undefined && normalized.aulas === undefined) normalized.aulas = normalized.Aulas;
    if (normalized.Assistido !== undefined && normalized.assistido === undefined) normalized.assistido = normalized.Assistido;
    if (normalized.Horas !== undefined && normalized.horas === undefined) normalized.horas = normalized.Horas;
    if (normalized.Valor !== undefined && normalized.valor === undefined) normalized.valor = normalized.Valor;
    if (normalized.Certificado !== undefined && normalized.certificado === undefined) normalized.certificado = normalized.Certificado;
    if (normalized.Link !== undefined && normalized.link === undefined) normalized.link = normalized.Link;
    if (normalized.Anotacoes !== undefined && normalized.anotacoes === undefined) normalized.anotacoes = normalized.Anotacoes;

    if (tem('descricao') && typeof normalized.descricao === 'string') normalized.descricao = normalized.descricao.trim();
    if (tem('professor') && typeof normalized.professor === 'string') normalized.professor = normalized.professor.trim();
    if (tem('capa')) normalized.capa = typeof normalized.capa === 'string' ? normalized.capa.trim() : '';
    if (tem('link')) normalized.link = typeof normalized.link === 'string' ? normalized.link.trim() : '';
    if (tem('anotacoes')) normalized.anotacoes = typeof normalized.anotacoes === 'string' ? normalized.anotacoes.trim() : '';
    if (tem('plataformaId')) normalized.plataformaId = parseRefId(normalized.plataformaId);
    if (tem('areaId')) normalized.areaId = parseRefId(normalized.areaId);
    if (tem('statusId')) normalized.statusId = parseRefId(normalized.statusId);
    if (tem('aulas')) normalized.aulas = Math.max(0, Math.round(parseNum(normalized.aulas)));
    if (tem('assistido')) normalized.assistido = Math.max(0, Math.round(parseNum(normalized.assistido)));
    if (tem('horas')) normalized.horas = Math.max(0, Number(parseNum(normalized.horas).toFixed(1)));
    if (tem('valor')) normalized.valor = Math.max(0, Number(parseNum(normalized.valor).toFixed(2)));
    if (tem('certificado')) normalized.certificado = Boolean(normalized.certificado);

    delete normalized.tituloCurso;
    delete normalized.Descricao;
    delete normalized.instrutor;
    delete normalized.Professor;
    delete normalized.escola;
    delete normalized.Plataforma;
    delete normalized.area;
    delete normalized.Area;
    delete normalized.status;
    delete normalized.Status;
    delete normalized.dataCompra;
    delete normalized.Comprado;
    delete normalized.Capa;
    delete normalized.Aulas;
    delete normalized.Assistido;
    delete normalized.Horas;
    delete normalized.Valor;
    delete normalized.Certificado;
    delete normalized.Link;
    delete normalized.Anotacoes;
  }

  if (collection === 'catalogo') {
    const parseNum = (v) => {
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string') {
        const limpo = v.replace(',', '.').replace(/[^\d.-]/g, '').trim();
        if (!limpo) return 0;
        const num = Number(limpo);
        return Number.isFinite(num) ? num : 0;
      }
      return 0;
    };
    const parseRefId = (v) => {
      if (v === null || v === undefined || v === '') return null;
      const bruto = typeof v === 'object' ? v?.id : v;
      if (bruto === null || bruto === undefined || bruto === '') return null;
      const num = Number(bruto);
      return Number.isNaN(num) ? bruto : num;
    };
    const tem = (chave) => Object.prototype.hasOwnProperty.call(normalized, chave);

    if (normalized.Titulo !== undefined && normalized.titulo === undefined) normalized.titulo = normalized.Titulo;
    if (normalized.Capa !== undefined && normalized.capa === undefined) normalized.capa = normalized.Capa;
    if (normalized.Tipo !== undefined && normalized.tipoId === undefined) normalized.tipoId = normalized.Tipo;
    if (normalized.Status !== undefined && normalized.statusId === undefined) normalized.statusId = normalized.Status;
    if (normalized.Plataforma !== undefined && normalized.plataformaId === undefined) normalized.plataformaId = normalized.Plataforma;
    if (normalized.Inicio !== undefined && normalized.inicio === undefined) normalized.inicio = normalized.Inicio;
    if (normalized.Fim !== undefined && normalized.fim === undefined) normalized.fim = normalized.Fim;
    if (normalized.Episodios !== undefined && normalized.episodios === undefined) normalized.episodios = normalized.Episodios;
    if (normalized.Assistidos !== undefined && normalized.assistidos === undefined) normalized.assistidos = normalized.Assistidos;
    if (normalized.Temporadas !== undefined && normalized.temporadas === undefined) normalized.temporadas = normalized.Temporadas;
    if (normalized.Score !== undefined && normalized.score === undefined) normalized.score = normalized.Score;
    if (normalized.Vezes !== undefined && normalized.vezes === undefined) normalized.vezes = normalized.Vezes;
    if (normalized.Adicao !== undefined && normalized.adicao === undefined) normalized.adicao = normalized.Adicao;
    if (normalized.IdTMDB !== undefined && normalized.id_tmdb === undefined) normalized.id_tmdb = normalized.IdTMDB;
    if (normalized.Original_Name !== undefined && normalized.original_name === undefined) normalized.original_name = normalized.Original_Name;
    if (normalized.Overview !== undefined && normalized.overview === undefined) normalized.overview = normalized.Overview;
    if (normalized.Poster_Path !== undefined && normalized.poster_path === undefined) normalized.poster_path = normalized.Poster_Path;
    if (normalized.Popularity !== undefined && normalized.popularity === undefined) normalized.popularity = normalized.Popularity;
    if (normalized.First_Air_Date !== undefined && normalized.first_air_date === undefined) normalized.first_air_date = normalized.First_Air_Date;
    if (normalized.Year !== undefined && normalized.year === undefined) normalized.year = normalized.Year;
    if (normalized.Vote_Average !== undefined && normalized.vote_average === undefined) normalized.vote_average = normalized.Vote_Average;

    if (tem('titulo') && typeof normalized.titulo === 'string') normalized.titulo = normalized.titulo.trim();
    if (tem('original_name') && typeof normalized.original_name === 'string') normalized.original_name = normalized.original_name.trim();
    if (tem('overview') && typeof normalized.overview === 'string') normalized.overview = normalized.overview.trim();
    if (tem('capa')) normalized.capa = typeof normalized.capa === 'string' ? normalized.capa.trim() : '';
    if (tem('poster_path')) normalized.poster_path = typeof normalized.poster_path === 'string' ? normalized.poster_path.trim() : '';
    if (tem('tipoId')) normalized.tipoId = parseRefId(normalized.tipoId);
    if (tem('statusId')) normalized.statusId = parseRefId(normalized.statusId);
    if (tem('plataformaId')) normalized.plataformaId = parseRefId(normalized.plataformaId);
    if (tem('episodios')) normalized.episodios = Math.max(0, Math.round(parseNum(normalized.episodios)));
    if (tem('assistidos')) normalized.assistidos = Math.max(0, Math.round(parseNum(normalized.assistidos)));
    if (tem('temporadas')) normalized.temporadas = Math.max(0, Math.round(parseNum(normalized.temporadas)));
    if (tem('score')) normalized.score = Math.min(10, Math.max(0, Number(parseNum(normalized.score).toFixed(1))));
    if (tem('vezes')) normalized.vezes = Math.max(0, Math.round(parseNum(normalized.vezes)));
    if (tem('vote_average')) normalized.vote_average = Math.min(10, Math.max(0, Number(parseNum(normalized.vote_average).toFixed(1))));
    if (tem('popularity')) normalized.popularity = Math.max(0, Number(parseNum(normalized.popularity).toFixed(1)));
    if (tem('year')) {
      const anoNum = Math.round(parseNum(normalized.year));
      normalized.year = anoNum >= 1880 && anoNum <= 2100 ? anoNum : null;
    }
    if (tem('inicio') && normalized.inicio === '') normalized.inicio = null;
    if (tem('fim') && normalized.fim === '') normalized.fim = null;
    if (tem('first_air_date') && normalized.first_air_date === '') normalized.first_air_date = null;
    if (tem('id_tmdb')) normalized.id_tmdb = normalized.id_tmdb !== null && normalized.id_tmdb !== undefined ? String(normalized.id_tmdb).trim() : '';
    if (!tem('poster_path') && tem('capa') && normalized.capa) {
      normalized.poster_path = normalized.capa;
    }
    if (!tem('adicao') && !normalized.id) {
      normalized.adicao = new Date().toISOString();
    }

    delete normalized.Titulo;
    delete normalized.Capa;
    delete normalized.Tipo;
    delete normalized.Status;
    delete normalized.Plataforma;
    delete normalized.Inicio;
    delete normalized.Fim;
    delete normalized.Episodios;
    delete normalized.Assistidos;
    delete normalized.Temporadas;
    delete normalized.Score;
    delete normalized.Vezes;
    delete normalized.Adicao;
    delete normalized.IdTMDB;
    delete normalized.Original_Name;
    delete normalized.Overview;
    delete normalized.Poster_Path;
    delete normalized.Popularity;
    delete normalized.First_Air_Date;
    delete normalized.Year;
    delete normalized.Vote_Average;
    delete normalized.Dias;
    delete normalized.Progresso;
    delete normalized.dias;
    delete normalized.progresso;
  }


  if (collection === 'transacoes') {
    const parseNum = (v) => {
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string') {
        const limpo = v.replace(/[^\d.,-]/g, '').trim();
        if (!limpo) return 0;
        const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
        const num = Number(normalizado);
        return Number.isFinite(num) ? num : 0;
      }
      return 0;
    };
    const parseRefId = (v) => {
      if (v === null || v === undefined || v === '') return null;
      const bruto = typeof v === 'object' ? v?.id : v;
      if (bruto === null || bruto === undefined || bruto === '') return null;
      const num = Number(bruto);
      return Number.isNaN(num) ? bruto : num;
    };
    const tem = (chave) => Object.prototype.hasOwnProperty.call(normalized, chave);

    if (normalized.Descricao !== undefined && normalized.descricao === undefined) normalized.descricao = normalized.Descricao;
    if (normalized.Data !== undefined && normalized.data === undefined) normalized.data = normalized.Data;
    if (normalized.Categoria !== undefined && normalized.categoriaId === undefined) normalized.categoriaId = parseRefId(normalized.Categoria);
    if (normalized.ContaOrigem !== undefined && normalized.contaOrigemId === undefined) normalized.contaOrigemId = parseRefId(normalized.ContaOrigem);
    if (normalized.ContaDestino !== undefined && normalized.contaDestinoId === undefined) normalized.contaDestinoId = parseRefId(normalized.ContaDestino);
    if (normalized.Valor !== undefined && normalized.valor === undefined) normalized.valor = normalized.Valor;
    if (normalized.Tipo !== undefined && normalized.tipo === undefined) normalized.tipo = normalized.Tipo;
    if (normalized.Recorrente !== undefined && normalized.recorrente === undefined) normalized.recorrente = Boolean(normalized.Recorrente);
    if (normalized.Periodicidade !== undefined && normalized.periodicidade === undefined) normalized.periodicidade = normalized.Periodicidade;
    if (normalized.RecorrenciaInicio !== undefined && normalized.recorrenciaInicio === undefined) normalized.recorrenciaInicio = normalized.RecorrenciaInicio;
    if (normalized.RecorrenciaFim !== undefined && normalized.recorrenciaFim === undefined) normalized.recorrenciaFim = normalized.RecorrenciaFim;
    if (normalized.UltimaGeracao !== undefined && normalized.ultimaGeracao === undefined) normalized.ultimaGeracao = normalized.UltimaGeracao;
    if (normalized.RecorrenciaId !== undefined && normalized.recorrenciaId === undefined) normalized.recorrenciaId = parseRefId(normalized.RecorrenciaId);
    if (normalized.Parcelamento !== undefined && normalized.parcelamento === undefined) normalized.parcelamento = Boolean(normalized.Parcelamento);
    if (normalized.ParcelaInicio !== undefined && normalized.parcelaInicio === undefined) normalized.parcelaInicio = normalized.ParcelaInicio;
    if (normalized.Pago !== undefined && normalized.pago === undefined) normalized.pago = Boolean(normalized.Pago);

    if (tem('categoriaId')) normalized.categoriaId = parseRefId(normalized.categoriaId);
    if (tem('contaOrigemId')) normalized.contaOrigemId = parseRefId(normalized.contaOrigemId);
    if (tem('contaDestinoId')) normalized.contaDestinoId = parseRefId(normalized.contaDestinoId);
    if (tem('recorrenciaId')) normalized.recorrenciaId = parseRefId(normalized.recorrenciaId);
    if (tem('valor')) normalized.valor = parseNum(normalized.valor);
    if (tem('descricao') && typeof normalized.descricao === 'string') normalized.descricao = normalized.descricao.trim();
    if (tem('data') && typeof normalized.data === 'string') normalized.data = normalized.data.slice(0, 10);
    if (tem('recorrente')) normalized.recorrente = Boolean(normalized.recorrente);
    if (tem('parcelamento')) normalized.parcelamento = Boolean(normalized.parcelamento);
    if (tem('pago')) normalized.pago = Boolean(normalized.pago);
    if (tem('parcelaInicio')) {
      const p = Number(normalized.parcelaInicio);
      normalized.parcelaInicio = Number.isFinite(p) && p > 0 ? Math.round(p) : null;
    }
    if (tem('tipo')) {
      const t = String(normalized.tipo || '').toUpperCase();
      normalized.tipo = ['R', 'D', 'T'].includes(t) ? t : 'D';
    }

    delete normalized.Descricao;
    delete normalized.Data;
    delete normalized.Categoria;
    delete normalized.ContaOrigem;
    delete normalized.ContaDestino;
    delete normalized.Valor;
    delete normalized.Tipo;
    delete normalized.Recorrente;
    delete normalized.Periodicidade;
    delete normalized.RecorrenciaInicio;
    delete normalized.RecorrenciaFim;
    delete normalized.UltimaGeracao;
    delete normalized.RecorrenciaId;
    delete normalized.Parcelamento;
    delete normalized.ParcelaInicio;
    delete normalized.Pago;
  }

  if (collection === 'diario') {
    if (normalized.Titulo !== undefined && normalized.titulo === undefined) normalized.titulo = normalized.Titulo;
    if (normalized.Conteudo !== undefined && normalized.conteudo === undefined) normalized.conteudo = normalized.Conteudo;
    if (normalized.DataOcorrido !== undefined && normalized.dataOcorrido === undefined) normalized.dataOcorrido = normalized.DataOcorrido;
    if (normalized.data_ocorrido !== undefined && normalized.dataOcorrido === undefined) normalized.dataOcorrido = normalized.data_ocorrido;
    if (normalized.DataCriacao !== undefined && normalized.dataCriacao === undefined) normalized.dataCriacao = normalized.DataCriacao;
    if (normalized.data_criacao !== undefined && normalized.dataCriacao === undefined) normalized.dataCriacao = normalized.data_criacao;

    if (normalized.titulo !== undefined) normalized.titulo = String(normalized.titulo || '').trim();
    if (normalized.conteudo !== undefined) normalized.conteudo = String(normalized.conteudo || '').trim();
    if (normalized.dataOcorrido !== undefined) {
      normalized.dataOcorrido = String(normalized.dataOcorrido || '').slice(0, 10);
    }
    if (normalized.conteudo !== undefined && !normalized.resumo) {
      normalized.resumo = gerarResumoDiario(normalized.conteudo);
    } else if (normalized.resumo !== undefined) {
      normalized.resumo = String(normalized.resumo || '').trim() || gerarResumoDiario(normalized.conteudo || '');
    }

    if (normalized.etiquetas !== undefined) {
      normalized.etiquetasIds = resolverEtiquetasDiario(normalized.etiquetas) || [];
      delete normalized.etiquetas;
    } else if (normalized.etiquetasIds !== undefined && Array.isArray(normalized.etiquetasIds)) {
      normalized.etiquetasIds = normalized.etiquetasIds
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && findById('etiquetas', id));
    }

    delete normalized.Titulo;
    delete normalized.Conteudo;
    delete normalized.DataOcorrido;
    delete normalized.data_ocorrido;
    delete normalized.DataCriacao;
    delete normalized.data_criacao;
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

  if (collection === 'diario') {
    const ids = Array.isArray(item.etiquetasIds) ? item.etiquetasIds : [];
    const etiquetas = ids
      .map((eid) => findById('etiquetas', eid))
      .filter(Boolean)
      .map((e) => ({ id: e.id, nome: e.nome, slug: e.slug, tipo: e.tipo || 'Diario' }));
    return {
      ...item,
      resumo: item.resumo || gerarResumoDiario(item.conteudo),
      etiquetas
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
      if (recurso === 'diario') {
        const etiquetasTexto = (Array.isArray(item.etiquetasIds) ? item.etiquetasIds : [])
          .map((eid) => findById('etiquetas', eid)?.nome || '')
          .join(' ');
        const texto = [item.titulo, item.conteudo, etiquetasTexto].filter(Boolean).join(' ').toLowerCase();
        return texto.includes(titulo);
      }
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

    const ordenados = recurso === 'diario' ? ordenarEntradasDiario(filtrados) : filtrados;
    const total = ordenados.length;
    const totalPaginas = Math.max(1, Math.ceil(total / limite));
    const inicio = (pagina - 1) * limite;
    const dados = ordenados.slice(inicio, inicio + limite).map((item) => enrichItem(recurso, item));

    res.json({ dados, total, totalPaginas, paginaAtual: pagina });
  });

  apiRouter.get('/diario/etiquetas', (req, res) => {
    const contagem = new Map();
    db.diario.forEach((entrada) => {
      const ids = Array.isArray(entrada.etiquetasIds) ? entrada.etiquetasIds : [];
      new Set(ids).forEach((id) => {
        contagem.set(String(id), (contagem.get(String(id)) || 0) + 1);
      });
    });

    const tipoFiltro = req.query.tipo || 'Diario';
    const resultado = db.etiquetas
      .filter((tag) => !tipoFiltro || tag.tipo === tipoFiltro)
      .map((tag) => ({
        id: tag.id,
        nome: tag.nome,
        slug: tag.slug,
        tipo: tag.tipo || 'Diario',
        quantidade: contagem.get(String(tag.id)) || 0
      }))
      .filter((tag) => tag.quantidade > 0)
      .sort((a, b) => {
        if (b.quantidade !== a.quantidade) return b.quantidade - a.quantidade;
        return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
      });

    res.json(resultado);
  });

  apiRouter.get('/diario/arquivo', (_req, res) => {
    const mapa = new Map();
    db.diario.forEach((entrada) => {
      const dataStr = String(entrada.dataOcorrido || '').slice(0, 10);
      const match = dataStr.match(/^(\d{4})-(\d{2})/);
      if (!match) return;
      const ano = Number(match[1]);
      const mes = Number(match[2]);
      const chave = `${ano}-${String(mes).padStart(2, '0')}`;
      if (!mapa.has(chave)) {
        mapa.set(chave, { ano, mes, quantidade: 0 });
      }
      mapa.get(chave).quantidade++;
    });

    const resultado = Array.from(mapa.values()).sort((a, b) => {
      if (b.ano !== a.ano) return b.ano - a.ano;
      return b.mes - a.mes;
    });

    res.json(resultado);
  });

  apiRouter.get('/:recurso', (req, res) => {
    const recurso = ensureCollection(req, res);
    if (!recurso) return;

    if (recurso === 'diario') {
      const { etiqueta, ano, mes, busca } = req.query;
      let lista = ordenarEntradasDiario(db.diario);

      if (etiqueta) {
        const slugFiltro = gerarSlug(etiqueta);
        lista = lista.filter((item) => {
          const ids = Array.isArray(item.etiquetasIds) ? item.etiquetasIds : [];
          return ids.some((eid) => findById('etiquetas', eid)?.slug === slugFiltro);
        });
      }

      if (ano && mes) {
        const prefixo = `${Number(ano)}-${String(Number(mes)).padStart(2, '0')}`;
        lista = lista.filter((item) => String(item.dataOcorrido || '').startsWith(prefixo));
      }

      if (busca && String(busca).trim()) {
        const termo = String(busca).trim().toLowerCase();
        lista = lista.filter((item) => {
          const tags = (Array.isArray(item.etiquetasIds) ? item.etiquetasIds : [])
            .map((eid) => findById('etiquetas', eid)?.nome || '')
            .join(' ');
          return `${item.titulo} ${item.conteudo} ${tags}`.toLowerCase().includes(termo);
        });
      }

      return res.json(lista.map((item) => enrichItem(recurso, item)));
    }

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

    if (recurso === 'diario') {
      if (!payload.titulo || !payload.conteudo || !payload.dataOcorrido) {
        return res.status(400).json({ error: 'Título, texto e data do ocorrido são obrigatórios.' });
      }
    }

    const agora = new Date().toISOString();
    const id = nextIds[recurso]++;
    const defaultsTarefa = recurso === 'tarefas'
      ? {
          adicionado: agora,
          feito: false,
          prioridade: 'media',
          dataLimite: null,
          progresso: 0,
          grupoId: null,
          notas: null
        }
      : {};
    const defaultsDiario = recurso === 'diario'
      ? {
          resumo: gerarResumoDiario(payload.conteudo),
          dataCriacao: agora,
          dataAtualizacao: agora,
          etiquetasIds: []
        }
      : {};
    const novo = { ...defaultsTarefa, ...defaultsDiario, ...payload, id };
    if (recurso === 'diario') {
      novo.dataCriacao = payload.dataCriacao || agora;
      novo.dataAtualizacao = agora;
    }
    db[recurso].push(novo);

    if (recurso === 'catalogo' && Array.isArray(listaTemporadas) && listaTemporadas.length > 0) {
      sincronizarTemporadasCatalogo(id, listaTemporadas);
    }

    const criado = enrichItem(recurso, novo);
    if (recurso === 'diario' || recurso === 'etiquetas') {
      return res.status(201).json({
        message: 'Registro criado com sucesso',
        registro: criado
      });
    }
    res.status(201).json(criado);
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

    if (recurso === 'diario') {
      const tituloFinal = payload.titulo !== undefined ? payload.titulo : db[recurso][idx].titulo;
      const conteudoFinal = payload.conteudo !== undefined ? payload.conteudo : db[recurso][idx].conteudo;
      const dataFinal = payload.dataOcorrido !== undefined ? payload.dataOcorrido : db[recurso][idx].dataOcorrido;
      if (!tituloFinal || !conteudoFinal || !dataFinal) {
        return res.status(400).json({ error: 'Título, texto e data do ocorrido são obrigatórios.' });
      }
      delete payload.dataCriacao;
      payload.dataAtualizacao = new Date().toISOString();
      if (payload.conteudo !== undefined) {
        payload.resumo = payload.resumo || gerarResumoDiario(payload.conteudo);
      }
    }

    db[recurso][idx] = { ...db[recurso][idx], ...payload, id: db[recurso][idx].id };

    if (recurso === 'catalogo' && Array.isArray(listaTemporadas)) {
      sincronizarTemporadasCatalogo(db[recurso][idx].id, listaTemporadas);
    }

    const atualizado = enrichItem(recurso, db[recurso][idx]);
    if (recurso === 'diario' || recurso === 'etiquetas') {
      return res.status(200).json({
        message: 'Registro atualizado com sucesso!',
        registro: atualizado
      });
    }
    res.json(atualizado);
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
