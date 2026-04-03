const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Message = require('./Message');

const MessageLog = sequelize.define(
  'MessageLog',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    messageId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Message,
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    action: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: "e.g. 'sent', 'read', 'deleted'",
    },
    details: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    timestamps: true,
  }
);

// Associate with Message
MessageLog.belongsTo(Message, { foreignKey: 'messageId', as: 'message' });
Message.hasMany(MessageLog, { foreignKey: 'messageId', as: 'logs' });

module.exports = MessageLog;
