'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Card extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
Card.init({
  name: DataTypes.STRING,
  index: DataTypes.INTEGER,
  description: DataTypes.TEXT,
  type: DataTypes.ENUM('Monster', 'Spell', 'Trap'),
  attribute: DataTypes.STRING,
  rank: DataTypes.INTEGER,
  attack: DataTypes.INTEGER,
  defense: DataTypes.INTEGER,
  sub_type: DataTypes.STRING,
  effect_monster: DataTypes.BOOLEAN,
  spell_trap_type: DataTypes.ENUM('Normal','Continuous','Equip','Quick-Play','Field','Ritual','Counter'),
  ability: DataTypes.ENUM('Flip', 'Spirit', 'Union', 'Toon', 'Gemini', 'Tuner'),
  image: {
    type: DataTypes.STRING,
    get() {
      const imageName = this.getDataValue('image');
      return `http://localhost:3150/uploads/cards/${imageName}`;
    }
  },
}, {
  sequelize,
  modelName: 'Card',
  tableName: 'Cards',
});

  return Card;
};