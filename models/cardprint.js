'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class CardPrint extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      CardPrint.belongsTo(models.Card, {
        foreignKey: 'card_id'
      });
      CardPrint.hasMany(models.Inventory, {
        foreignKey: 'card_print_id'
      })

    }
  }
  CardPrint.init({
    card_id: DataTypes.INTEGER,
    rarity: DataTypes.ENUM('C', 'R', 'SR', 'UR', 'QCSE', 'CR', 'GH', 'GR', 'GSE', 'H', 'MR', 'PGR', 'PL', 'PS', 'PSE', 'SE', 'SH', 'ST', 'STAR', 'UL')
  }, {
    sequelize,
    modelName: 'CardPrint',
    tableName: 'card_prints'
  });
  return CardPrint;
};