const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 配件类型表
const PartType = sequelize.define('PartType', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  type_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '类型名称'
  }
}, {
  tableName: 'part_types',
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = PartType;

