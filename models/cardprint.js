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
      CardPrint.belongsTo(models.Set, {
        foreignKey: 'set_id'
      });
      CardPrint.hasMany(models.Inventory, {
        foreignKey: 'card_print_id'
      })

    }
  }
  CardPrint.init({
    card_id: DataTypes.INTEGER,
    set_id: DataTypes.INTEGER,
    set_code: DataTypes.STRING,
    rarity: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'CardPrint',
    tableName: 'card_prints'
  });
  return CardPrint;
};