import { DataTypes } from 'sequelize';

export function defineDiarioModel(sequelize) {
  return sequelize.define(
    'Diario',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
      },
      titulo: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'O título da entrada do diário é obrigatório.' }
        }
      },
      conteudo: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'O texto da entrada do diário é obrigatório.' }
        }
      },
      resumo: {
        type: DataTypes.STRING(500),
        allowNull: true
      },
      dataOcorrido: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: 'data_ocorrido'
      },
      dataCriacao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'data_criacao'
      },
      dataAtualizacao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'data_atualizacao'
      }
    },
    {
      tableName: 'diario',
      timestamps: true,
      createdAt: 'data_criacao',
      updatedAt: 'data_atualizacao',
      underscored: true
    }
  );
}