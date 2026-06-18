'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Inventory extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Inventory.belongsTo(models.CardPrint, {
        foreignKey: 'card_print_id'
      });
      Inventory.belongsTo(models.Set, {
        foreignKey: 'sets_id'
      });
      Inventory.belongsTo(models.User, {
        foreignKey: 'user_id'
      });
    }
  }
  Inventory.init({
    card_print_id: DataTypes.INTEGER,
    quantity: DataTypes.INTEGER,
    price: DataTypes.DECIMAL,
    condition: DataTypes.ENUM('NM', 'LP', 'MP', 'HP', 'D'),
    image: {
      type: DataTypes.STRING,
      get() {
        const imageName = this.getDataValue('image');
        return imageName ? `http://localhost:3150/uploads/inventories/${imageName}` : null;
      }
    }
  }, {
    sequelize,
    modelName: 'Inventory',
  });
  return Inventory;
};