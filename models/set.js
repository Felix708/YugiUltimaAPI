'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Set extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Set.init({
    set_name: DataTypes.STRING,
    set_code: DataTypes.STRING,
    set_release: DataTypes.DATE,
    set_image: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'Set',
  });
  return Set;
};