/**
 * Migration Sequelize CLI — Módulo Diário
 * Tabelas alinhadas aos models Diario.js, Etiquetas.js e associacoes.js:
 *   - diario
 *   - etiquetas (com coluna tipo)
 *   - diario_entradas_etiquetas (junção N:N)
 */

export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable("diario", {
    id: {
      type: Sequelize.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false
    },
    titulo: {
      type: Sequelize.STRING(255),
      allowNull: false
    },
    conteudo: {
      type: Sequelize.TEXT,
      allowNull: false
    },
    resumo: {
      type: Sequelize.STRING(500),
      allowNull: true
    },
    data_ocorrido: {
      type: Sequelize.DATEONLY,
      allowNull: false
    },
    data_criacao: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
    },
    data_atualizacao: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
    }
  });

  await queryInterface.createTable("etiquetas", {
    id: {
      type: Sequelize.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false
    },
    nome: {
      type: Sequelize.STRING(80),
      allowNull: false
    },
    slug: {
      type: Sequelize.STRING(100),
      allowNull: false,
      unique: true
    },
    data_criacao: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
    },
    tipo: {
      type: Sequelize.STRING,
      allowNull: true
    }
  });

  await queryInterface.createTable("diario_entradas_etiquetas", {
    entrada_id: {
      type: Sequelize.BIGINT,
      allowNull: false,
      primaryKey: true,
      references: {
        model: "diario",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    etiqueta_id: {
      type: Sequelize.BIGINT,
      allowNull: false,
      primaryKey: true,
      references: {
        model: "etiquetas",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    }
  });

  await queryInterface.addIndex("diario", ["data_ocorrido", "data_criacao"], {
    name: "idx_diario_data_ocorrido"
  });

  await queryInterface.addIndex("diario", ["data_criacao"], {
    name: "idx_diario_data_criacao"
  });

  await queryInterface.addIndex("etiquetas", ["nome"], {
    name: "idx_etiquetas_nome"
  });

  await queryInterface.addIndex("etiquetas", ["tipo"], {
    name: "idx_etiquetas_tipo"
  });

  await queryInterface.addIndex("diario_entradas_etiquetas", ["etiqueta_id"], {
    name: "idx_diario_entradas_etiquetas_etiqueta"
  });
}

export async function down(queryInterface) {
  await queryInterface.dropTable("diario_entradas_etiquetas");
  await queryInterface.dropTable("etiquetas");
  await queryInterface.dropTable("diario");
}
