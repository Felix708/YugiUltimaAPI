'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await queryInterface.removeColumn('cards', 'ability_flip');
    await queryInterface.removeColumn('cards', 'ability_spirit');
    await queryInterface.removeColumn('cards', 'ability_union');
    await queryInterface.removeColumn('cards', 'ability_toon');
    await queryInterface.removeColumn('cards', 'ability_gemini');
    await queryInterface.removeColumn('cards', 'ability_tuner');
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  }
};
