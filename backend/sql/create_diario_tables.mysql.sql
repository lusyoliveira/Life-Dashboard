-- =============================================================================
-- Módulo Diário (Blog Pessoal) — Script de criação de tabelas (MySQL / MariaDB)
-- Charset utf8mb4 para suporte completo a acentuação e caracteres especiais
-- =============================================================================

CREATE TABLE IF NOT EXISTS diario_entradas (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    titulo VARCHAR(255) NOT NULL,
    conteudo LONGTEXT NOT NULL,
    resumo VARCHAR(500) NULL,
    data_ocorrido DATE NOT NULL,
    data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_diario_entradas_data_ocorrido (data_ocorrido DESC, data_criacao DESC),
    INDEX idx_diario_entradas_data_criacao (data_criacao DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS diario_etiquetas (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(80) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_diario_etiquetas_slug (slug),
    INDEX idx_diario_etiquetas_nome (nome ASC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS diario_entradas_etiquetas (
    entrada_id BIGINT UNSIGNED NOT NULL,
    etiqueta_id BIGINT UNSIGNED NOT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (entrada_id, etiqueta_id),
    INDEX idx_diario_entradas_etiquetas_etiqueta (etiqueta_id),
    CONSTRAINT fk_diario_rel_entrada
        FOREIGN KEY (entrada_id)
        REFERENCES diario_entradas (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_diario_rel_etiqueta
        FOREIGN KEY (etiqueta_id)
        REFERENCES diario_etiquetas (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
