'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.changeColumn('card_prints', 'rarity', {
      type: Sequelize.ENUM('C', 'R', 'SR', 'UR', 'QCSE', 'CR', 'GH', 'GR', 'GSE', 'H', 'MR', 'PGR', 'PL', 'PS', 'PSE', 'SE', 'SH', 'ST', 'STAR', 'UL'),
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
