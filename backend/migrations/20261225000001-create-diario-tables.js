/**
 * Migration Sequelize CLI — Módulo Diário
 * Cria as tabelas:
 *   - diario_entradas
 *   - diario_etiquetas
 *   - diario_entradas_etiquetas (junção N:N)
 */

export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('diario_entradas', {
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
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    },
    data_atualizacao: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    }
  });

  await queryInterface.createTable('diario_etiquetas', {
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
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    }
  });

  await queryInterface.createTable('diario_entradas_etiquetas', {
    entrada_id: {
      type: Sequelize.BIGINT,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'diario_entradas',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    etiqueta_id: {
      type: Sequelize.BIGINT,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'diario_etiquetas',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    criado_em: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    }
  });

  await queryInterface.addIndex('diario_entradas', ['data_ocorrido', 'data_criacao'], {
    name: 'idx_diario_entradas_data_ocorrido'
  });

  await queryInterface.addIndex('diario_entradas', ['data_criacao'], {
    name: 'idx_diario_entradas_data_criacao'
  });

  await queryInterface.addIndex('diario_etiquetas', ['nome'], {
    name: 'idx_diario_etiquetas_nome'
  });

  await queryInterface.addIndex('diario_entradas_etiquetas', ['etiqueta_id'], {
    name: 'idx_diario_entradas_etiquetas_etiqueta'
  });
}

export async function down(queryInterface) {
  await queryInterface.dropTable('diario_entradas_etiquetas');
  await queryInterface.dropTable('diario_etiquetas');
  await queryInterface.dropTable('diario_entradas');
}
