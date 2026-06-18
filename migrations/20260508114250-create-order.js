'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Orders', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: {
        type: Sequelize.INTEGER
      },
      status: {
        type: Sequelize.ENUM('pending','paid','shipped','delivered')
      },
      total: {
        type: Sequelize.DECIMAL
      },
      order_item_id: {
        type: Sequelize.INTEGER
      },
      shipping_address: {
        type: Sequelize.TEXT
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

    await queryInterface.addConstraint('Orders', {
      fields: ['user_id'],
      type: 'foreign key',
      name: 'fk_order_user_id',
      references: {
        table: 'Users',
        field: 'id'
      },
      onDelete: 'cascade',
      onUpdate: 'restrict'
    });

    await queryInterface.addConstraint('Orders', {
      fields: ['order_item_id'],
      type: 'foreign key',
      name: 'fk_order_order-item_id',
      references: {
        table: 'Order_items',
        field: 'id'
      },
      onDelete: 'cascade',
      onUpdate: 'restrict'
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Orders');
  }
};