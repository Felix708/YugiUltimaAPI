'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Order.hasMany(models.OrderItem, {
        foreignKey: 'order_id'
      });
      Order.belongsTo(models.User, {
        foreignKey: 'user_id'
      })
    }
  }
  Order.init({
    status: DataTypes.STRING,
    total: DataTypes.DECIMAL,
    shipping_address: DataTypes.TEXT
  }, {
    sequelize,
    modelName: 'Order',
  });
  return Order;
};