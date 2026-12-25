import { DataTypes } from 'sequelize';

export function EtiquetaModel(sequelize) {
  return sequelize.define(
    'Etiqueta',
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
      },
        tipo: { type: DataTypes.STRING, 
            allowNull: true
            }
    },
    {
      tableName: 'etiquetas',
      timestamps: false,
      underscored: true
    }
  );
}