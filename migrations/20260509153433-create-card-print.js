'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('cardPrints', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      card_id: {
        type: Sequelize.INTEGER
      },
      set_id: {
        type: Sequelize.INTEGER
      },
      set_code: {
        type: Sequelize.STRING
      },
      rarity: {
        type: Sequelize.STRING
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    await queryInterface.addConstraint('cardPrints', {
      fields: ['card_id'],
      type: 'foreign key',
      name: 'cardPrints_card_id_fkey',
      references: {
        table: 'cards',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });

    await queryInterface.addConstraint('cardPrints', {
      fields: ['set_id'],
      type: 'foreign key',
      name: 'cardPrints_set_id_fkey',
      references: {
        table: 'sets',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('cardPrints');
  }
};