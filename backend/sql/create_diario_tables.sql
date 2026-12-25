-- =============================================================================
-- Módulo Diário (Blog Pessoal) — Script de criação de tabelas (PostgreSQL / ANSI SQL)
-- Compatível com o contrato da API /api/diario e modelos Sequelize em backend/models/
-- =============================================================================

-- Tabela principal de entradas do diário
CREATE TABLE IF NOT EXISTS diario_entradas (
    id BIGSERIAL PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    conteudo TEXT NOT NULL,
    resumo VARCHAR(500),
    data_ocorrido DATE NOT NULL,
    data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_diario_titulo_nao_vazio CHECK (LENGTH(TRIM(titulo)) > 0),
    CONSTRAINT chk_diario_conteudo_nao_vazio CHECK (LENGTH(TRIM(conteudo)) > 0)
);

-- Tabela de etiquetas (tags) únicas do diário
CREATE TABLE IF NOT EXISTS diario_etiquetas (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_diario_etiquetas_slug UNIQUE (slug),
    CONSTRAINT chk_diario_etiqueta_nome_nao_vazio CHECK (LENGTH(TRIM(nome)) > 0)
);

-- Tabela associativa N:N entre entradas e etiquetas
CREATE TABLE IF NOT EXISTS diario_entradas_etiquetas (
    entrada_id BIGINT NOT NULL,
    etiqueta_id BIGINT NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_diario_entradas_etiquetas PRIMARY KEY (entrada_id, etiqueta_id),
    CONSTRAINT fk_diario_rel_entrada
        FOREIGN KEY (entrada_id)
        REFERENCES diario_entradas (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_diario_rel_etiqueta
        FOREIGN KEY (etiqueta_id)
        REFERENCES diario_etiquetas (id)
        ON DELETE CASCADE
);

-- Índices para ordenação da página principal, destaque e filtro de arquivo (mês/ano)
CREATE INDEX IF NOT EXISTS idx_diario_entradas_data_ocorrido
    ON diario_entradas (data_ocorrido DESC, data_criacao DESC);

CREATE INDEX IF NOT EXISTS idx_diario_entradas_data_criacao
    ON diario_entradas (data_criacao DESC);

CREATE INDEX IF NOT EXISTS idx_diario_etiquetas_nome
    ON diario_etiquetas (nome ASC);

CREATE INDEX IF NOT EXISTS idx_diario_entradas_etiquetas_etiqueta
    ON diario_entradas_etiquetas (etiqueta_id);

-- Consultas de apoio (referência para o backend):
-- 1. Contagem de posts por etiqueta:
--    SELECT e.id, e.nome, e.slug, COUNT(de.entrada_id) AS total_posts
--    FROM diario_etiquetas e
--    LEFT JOIN diario_entradas_etiquetas de ON de.etiqueta_id = e.id
--    GROUP BY e.id, e.nome, e.slug
--    HAVING COUNT(de.entrada_id) > 0
--    ORDER BY total_posts DESC, e.nome ASC;
--
-- 2. Arquivo separado por mês e ano (baseado em data_ocorrido):
--    SELECT
--        EXTRACT(YEAR FROM data_ocorrido)::INT AS ano,
--        EXTRACT(MONTH FROM data_ocorrido)::INT AS mes,
--        COUNT(*)::INT AS total_posts
--    FROM diario_entradas
--    GROUP BY ano, mes
--    ORDER BY ano DESC, mes DESC;
