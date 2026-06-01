'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) { 
    await queryInterface.addColumn('Cards', 'extra_type', {
      type: Sequelize.ENUM('Fusion', 'Synchro', 'Xyz', 'Link', 'Pendulum', 'Ritual'),
      allowNull: true
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.removeColumn('Cards', 'extra_type');
  }
};
