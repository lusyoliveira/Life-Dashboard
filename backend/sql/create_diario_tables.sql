-- =============================================================================
-- Módulo Diário — Script de criação de tabelas (PostgreSQL / ANSI SQL)
-- Alinhado aos models: Diario.js ('diario'), Etiquetas.js ('etiquetas')
-- e associacoes.js ('diario_entradas_etiquetas')
-- =============================================================================

CREATE TABLE IF NOT EXISTS diario (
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

CREATE TABLE IF NOT EXISTS etiquetas (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    tipo VARCHAR(255),
    CONSTRAINT uq_etiquetas_slug UNIQUE (slug),
    CONSTRAINT chk_etiquetas_nome_nao_vazio CHECK (LENGTH(TRIM(nome)) > 0)
);

CREATE TABLE IF NOT EXISTS diario_entradas_etiquetas (
    entrada_id BIGINT NOT NULL,
    etiqueta_id BIGINT NOT NULL,
    CONSTRAINT pk_diario_entradas_etiquetas PRIMARY KEY (entrada_id, etiqueta_id),
    CONSTRAINT fk_diario_rel_entrada
        FOREIGN KEY (entrada_id)
        REFERENCES diario (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_diario_rel_etiqueta
        FOREIGN KEY (etiqueta_id)
        REFERENCES etiquetas (id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_diario_data_ocorrido
    ON diario (data_ocorrido DESC, data_criacao DESC);

CREATE INDEX IF NOT EXISTS idx_diario_data_criacao
    ON diario (data_criacao DESC);

CREATE INDEX IF NOT EXISTS idx_etiquetas_nome
    ON etiquetas (nome ASC);

CREATE INDEX IF NOT EXISTS idx_etiquetas_tipo
    ON etiquetas (tipo);

CREATE INDEX IF NOT EXISTS idx_diario_entradas_etiquetas_etiqueta
    ON diario_entradas_etiquetas (etiqueta_id);
