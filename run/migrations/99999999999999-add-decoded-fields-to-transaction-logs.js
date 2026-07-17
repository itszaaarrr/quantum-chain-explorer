"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("transaction_logs", "decodedEventName", {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn("transaction_logs", "decodedEventSignature", {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn("transaction_logs", "decodedEventArgs", {
      type: Sequelize.JSON,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("transaction_logs", "decodedEventArgs");
    await queryInterface.removeColumn("transaction_logs", "decodedEventSignature");
    await queryInterface.removeColumn("transaction_logs", "decodedEventName");
  },
};


