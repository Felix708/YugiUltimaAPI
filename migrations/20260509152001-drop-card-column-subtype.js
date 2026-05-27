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
    await queryInterface.removeColumn('cards', 'sub_type');
    await queryInterface.removeColumn('cards', 'set_name');
    await queryInterface.removeColumn('cards', 'setCodeIndex');
    await queryInterface.removeColumn('cards', 'set_release');
    await queryInterface.removeColumn('cards', 'rarity');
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
