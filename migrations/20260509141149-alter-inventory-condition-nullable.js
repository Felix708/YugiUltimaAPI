'use strict';

const { sequelize } = require('../models');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await queryInterface.changeColumn('inventories', 'condition', {
      type: Sequelize.ENUM('NM','LP','MP','HP','D'),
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
        await queryInterface.changeColumn('inventories', 'condition', {
      type: sequelize.ENUM('NM','LP','MP','HP','D'),
      allowNull: false,
      defaultValue: 'NM',
    });
  }
};
