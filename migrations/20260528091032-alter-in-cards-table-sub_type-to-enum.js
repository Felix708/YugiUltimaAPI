'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.changeColumn('Cards', 'sub_type', {
      type: Sequelize.ENUM('Aqua', 'Beast', 'Beast-Warrior', 'Creator God', 'Cyberse', 'Dinosaur', 'Divine-Beast', 'Dragon', 'Fairy', 'Fiend', 'Fish', 'Illusion', 'Insect', 'Machine', 'Plant', 'Psychic', 'Pyro', 'Reptile', 'Rock', 'Sea Serpent', 'Spellcaster', 'Thunder', 'Warrior', 'Winged Beast', 'Wyrm', 'Zombie'),
      allowNull: true,
    });
  },

  async down (queryInterface, Sequelize) {
      await queryInterface.changeColumn('Cards', 'sub_type', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  }
};
