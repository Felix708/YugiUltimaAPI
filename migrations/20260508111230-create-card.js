'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Cards', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      set_id: {
        type: Sequelize.INTEGER
      },
      name: {
        type: Sequelize.STRING
      },
      index: {
        type: Sequelize.INTEGER
      },
      description: {
        type: Sequelize.TEXT
      },
      type: {
        type: Sequelize.STRING
      },
      sub_type: {
        type: Sequelize.STRING
      },
      attribute: {
        type: Sequelize.STRING
      },
      rank: {
        type: Sequelize.INTEGER
      },
      attack: {
        type: Sequelize.INTEGER
      },
      defense: {
        type: Sequelize.INTEGER
      },
      set_name: {
        type: Sequelize.STRING
      },
      setCodeIndex: {
        type: Sequelize.STRING
      },
      set_release: {
        type: Sequelize.DATE
      },
      rarity: {
        type: Sequelize.STRING
      },
      image: {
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
    
    await queryInterface.addConstraint('Cards', {
      fields: ['set_id'],
      type: 'foreign key',
      name: 'fk_set_card_id',
      references: {
        table: 'Sets',
        field: 'id'
      },
      onDelete: 'cascade',
      onUpdate: 'restrict'
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Cards');
  }
};