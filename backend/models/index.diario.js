import { defineDiarioEntradaModel } from './diarioEntrada.model.js';
import { defineDiarioEtiquetaModel } from './diarioEtiqueta.model.js';

export function initDiarioModels(sequelize) {
  const DiarioEntrada = defineDiarioEntradaModel(sequelize);
  const DiarioEtiqueta = defineDiarioEtiquetaModel(sequelize);

  DiarioEntrada.belongsToMany(DiarioEtiqueta, {
    through: 'diario_entradas_etiquetas',
    foreignKey: 'entrada_id',
    otherKey: 'etiqueta_id',
    as: 'etiquetas',
    timestamps: false
  });

  DiarioEtiqueta.belongsToMany(DiarioEntrada, {
    through: 'diario_entradas_etiquetas',
    foreignKey: 'etiqueta_id',
    otherKey: 'entrada_id',
    as: 'entradas',
    timestamps: false
  });

  return { DiarioEntrada, DiarioEtiqueta };
}
