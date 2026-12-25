import { Op, fn, col } from 'sequelize';

const gerarSlug = (texto = '') =>
  String(texto)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const gerarResumo = (conteudo = '', limite = 220) => {
  const limpo = String(conteudo).replace(/\s+/g, ' ').trim();
  if (limpo.length <= limite) return limpo;
  return `${limpo.slice(0, limite).trimEnd()}...`;
};

const formatarEntrada = (entrada) => {
  const json = typeof entrada.toJSON === 'function' ? entrada.toJSON() : entrada;
  return {
    id: Number(json.id),
    titulo: json.titulo,
    conteudo: json.conteudo,
    resumo: json.resumo || gerarResumo(json.conteudo),
    dataOcorrido: json.dataOcorrido || json.data_ocorrido,
    dataCriacao: json.dataCriacao || json.data_criacao,
    dataAtualizacao: json.dataAtualizacao || json.data_atualizacao,
    etiquetas: Array.isArray(json.etiquetas)
      ? json.etiquetas.map((tag) => ({
          id: Number(tag.id),
          nome: tag.nome,
          slug: tag.slug
        }))
      : []
  };
};

async function sincronizarEtiquetas(entrada, etiquetasEntrada, DiarioEtiqueta, transaction) {
  if (!Array.isArray(etiquetasEntrada)) return;

  const nomesUnicos = new Map();
  for (const item of etiquetasEntrada) {
    const nome = typeof item === 'object' && item !== null ? String(item.nome || '').trim() : String(item || '').trim();
    const slug = gerarSlug(nome);
    if (!nome || !slug || nomesUnicos.has(slug)) continue;
    nomesUnicos.set(slug, nome);
  }

  const instancias = [];
  for (const [slug, nome] of nomesUnicos.entries()) {
    const [etiqueta] = await DiarioEtiqueta.findOrCreate({
      where: { slug },
      defaults: { nome, slug },
      transaction
    });
    instancias.push(etiqueta);
  }

  await entrada.setEtiquetas(instancias, { transaction });
}

export function criarDiarioController({ sequelize, DiarioEntrada, DiarioEtiqueta }) {
  return {
    async listar(req, res) {
      try {
        const { etiqueta, ano, mes, busca } = req.query;
        const where = {};

        if (busca && String(busca).trim()) {
          const termo = `%${String(busca).trim()}%`;
          where[Op.or] = [
            { titulo: { [Op.iLike]: termo } },
            { conteudo: { [Op.iLike]: termo } }
          ];
        }

        if (ano && mes) {
          const anoNum = Number(ano);
          const mesNum = Number(mes);
          const inicio = `${anoNum}-${String(mesNum).padStart(2, '0')}-01`;
          const proximoMes = mesNum === 12 ? 1 : mesNum + 1;
          const proximoAno = mesNum === 12 ? anoNum + 1 : anoNum;
          const fim = `${proximoAno}-${String(proximoMes).padStart(2, '0')}-01`;
          where.dataOcorrido = { [Op.gte]: inicio, [Op.lt]: fim };
        }

        const include = [
          {
            model: DiarioEtiqueta,
            as: 'etiquetas',
            attributes: ['id', 'nome', 'slug'],
            through: { attributes: [] },
            ...(etiqueta ? { where: { slug: gerarSlug(etiqueta) } } : {})
          }
        ];

        const entradas = await DiarioEntrada.findAll({
          where,
          include,
          order: [
            ['dataOcorrido', 'DESC'],
            ['dataCriacao', 'DESC'],
            ['id', 'DESC']
          ]
        });

        res.json(entradas.map(formatarEntrada));
      } catch (erro) {
        console.error('Erro ao listar entradas do diário:', erro);
        res.status(500).json({ error: 'Erro ao listar entradas do diário.' });
      }
    },

    async buscarPorId(req, res) {
      try {
        const entrada = await DiarioEntrada.findByPk(req.params.id, {
          include: [
            {
              model: DiarioEtiqueta,
              as: 'etiquetas',
              attributes: ['id', 'nome', 'slug'],
              through: { attributes: [] }
            }
          ]
        });

        if (!entrada) {
          return res.status(404).json({ error: 'Entrada do diário não encontrada.' });
        }

        res.json(formatarEntrada(entrada));
      } catch (erro) {
        console.error('Erro ao buscar entrada do diário:', erro);
        res.status(500).json({ error: 'Erro ao buscar entrada do diário.' });
      }
    },

    async listarEtiquetas(_req, res) {
      try {
        const etiquetas = await DiarioEtiqueta.findAll({
          attributes: [
            'id',
            'nome',
            'slug',
            [fn('COUNT', col('entradas.id')), 'quantidade']
          ],
          include: [
            {
              model: DiarioEntrada,
              as: 'entradas',
              attributes: [],
              through: { attributes: [] },
              required: false
            }
          ],
          group: ['DiarioEtiqueta.id'],
          order: [
            [fn('COUNT', col('entradas.id')), 'DESC'],
            ['nome', 'ASC']
          ]
        });

        res.json(
          etiquetas.map((item) => ({
            id: Number(item.id),
            nome: item.nome,
            slug: item.slug,
            quantidade: Number(item.get('quantidade')) || 0
          }))
        );
      } catch (erro) {
        console.error('Erro ao listar etiquetas do diário:', erro);
        res.status(500).json({ error: 'Erro ao listar etiquetas do diário.' });
      }
    },

    async listarArquivo(_req, res) {
      try {
        const [linhas] = await sequelize.query(`
          SELECT
            EXTRACT(YEAR FROM data_ocorrido)::INT AS ano,
            EXTRACT(MONTH FROM data_ocorrido)::INT AS mes,
            COUNT(*)::INT AS quantidade
          FROM diario_entradas
          GROUP BY ano, mes
          ORDER BY ano DESC, mes DESC;
        `);
        res.json(linhas);
      } catch (erro) {
        console.error('Erro ao listar arquivo do diário:', erro);
        res.status(500).json({ error: 'Erro ao listar arquivo do diário.' });
      }
    },

    async criar(req, res) {
      const transaction = await sequelize.transaction();
      try {
        const titulo = String(req.body.titulo || '').trim();
        const conteudo = String(req.body.conteudo || '').trim();
        const dataOcorrido = String(req.body.dataOcorrido || req.body.data_ocorrido || '').slice(0, 10);
        const etiquetas = req.body.etiquetas || [];

        if (!titulo || !conteudo || !dataOcorrido) {
          await transaction.rollback();
          return res.status(400).json({
            error: 'Título, texto e data do ocorrido são obrigatórios.'
          });
        }

        const agora = new Date();
        const criada = await DiarioEntrada.create(
          {
            titulo,
            conteudo,
            resumo: req.body.resumo ? String(req.body.resumo).trim() : gerarResumo(conteudo),
            dataOcorrido,
            dataCriacao: agora,
            dataAtualizacao: agora
          },
          { transaction }
        );

        await sincronizarEtiquetas(criada, etiquetas, DiarioEtiqueta, transaction);
        await transaction.commit();

        const completa = await DiarioEntrada.findByPk(criada.id, {
          include: [{ model: DiarioEtiqueta, as: 'etiquetas', through: { attributes: [] } }]
        });

        res.status(201).json(formatarEntrada(completa));
      } catch (erro) {
        await transaction.rollback();
        console.error('Erro ao criar entrada do diário:', erro);
        res.status(500).json({ error: 'Erro ao criar entrada do diário.' });
      }
    },

    async atualizar(req, res) {
      const transaction = await sequelize.transaction();
      try {
        const entrada = await DiarioEntrada.findByPk(req.params.id, { transaction });
        if (!entrada) {
          await transaction.rollback();
          return res.status(404).json({ error: 'Entrada do diário não encontrada.' });
        }

        const titulo = req.body.titulo !== undefined ? String(req.body.titulo).trim() : entrada.titulo;
        const conteudo = req.body.conteudo !== undefined ? String(req.body.conteudo).trim() : entrada.conteudo;
        const dataOcorrido =
          req.body.dataOcorrido !== undefined || req.body.data_ocorrido !== undefined
            ? String(req.body.dataOcorrido || req.body.data_ocorrido).slice(0, 10)
            : entrada.dataOcorrido;

        if (!titulo || !conteudo || !dataOcorrido) {
          await transaction.rollback();
          return res.status(400).json({
            error: 'Título, texto e data do ocorrido são obrigatórios.'
          });
        }

        await entrada.update(
          {
            titulo,
            conteudo,
            resumo: req.body.resumo !== undefined ? String(req.body.resumo).trim() || gerarResumo(conteudo) : gerarResumo(conteudo),
            dataOcorrido,
            dataAtualizacao: new Date()
          },
          { transaction }
        );

        if (Array.isArray(req.body.etiquetas)) {
          await sincronizarEtiquetas(entrada, req.body.etiquetas, DiarioEtiqueta, transaction);
        }

        await transaction.commit();

        const atualizada = await DiarioEntrada.findByPk(entrada.id, {
          include: [{ model: DiarioEtiqueta, as: 'etiquetas', through: { attributes: [] } }]
        });

        res.json(formatarEntrada(atualizada));
      } catch (erro) {
        await transaction.rollback();
        console.error('Erro ao atualizar entrada do diário:', erro);
        res.status(500).json({ error: 'Erro ao atualizar entrada do diário.' });
      }
    },

    async remover(req, res) {
      try {
        const entrada = await DiarioEntrada.findByPk(req.params.id);
        if (!entrada) {
          return res.status(404).json({ error: 'Entrada do diário não encontrada.' });
        }

        await entrada.destroy();
        res.status(204).end();
      } catch (erro) {
        console.error('Erro ao remover entrada do diário:', erro);
        res.status(500).json({ error: 'Erro ao remover entrada do diário.' });
      }
    }
  };
}
