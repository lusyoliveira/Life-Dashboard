import { DataTypes } from 'sequelize';

export function defineDiarioEtiquetaModel(sequelize) {
  return sequelize.define(
    'DiarioEtiqueta',
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
      },
      nome: {
        type: DataTypes.STRING(80),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'O nome da etiqueta é obrigatório.' }
        }
      },
      slug: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true
      },
      dataCriacao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'data_criacao'
      }
    },
    {
      tableName: 'diario_etiquetas',
      timestamps: false,
      underscored: true
    }
  );
}
