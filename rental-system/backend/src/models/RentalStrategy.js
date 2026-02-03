const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 租金策略表
const RentalStrategy = sequelize.define('RentalStrategy', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '策略名称'
  },
  total_days: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '总天数'
  },
  billing_months: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '计费月数'
  },
  rental_months: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    comment: '租赁月数'
  },
  description: {
    type: DataTypes.STRING(200),
    comment: '描述'
  },
  is_system: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否系统预设'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: '是否启用'
  },
  sort_order: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序'
  }
}, {
  tableName: 'rental_strategies'
});

module.exports = RentalStrategy;
