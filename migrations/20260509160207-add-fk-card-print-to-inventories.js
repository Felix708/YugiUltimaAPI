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
    await queryInterface.addConstraint('Inventories', {
      fields: ['card_print_id'],
      type: 'foreign key',
      name: 'inventories_card_print_id_fkey', // custom name
      references: {
        table: 'card_prints', // or 'CardPrints' depending on your actual table name
        field: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.removeConstraint(
      'Inventories',
      'inventories_card_print_id_fkey'
    );
  }
};
