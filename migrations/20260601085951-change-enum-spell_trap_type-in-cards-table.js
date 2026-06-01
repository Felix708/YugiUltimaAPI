'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.changeColumn('cards', 'spell_trap_type', {
      type: Sequelize.ENUM('Normal', 'Quick-Play', 'Continuous', 'Equip', 'Field', 'Ritual', 'Counter'),
      allowNull: true,
    });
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
