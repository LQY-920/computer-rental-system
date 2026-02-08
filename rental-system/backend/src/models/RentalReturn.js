const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 退租记录表
const RentalReturn = sequelize.define('RentalReturn', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  return_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '退租单号'
  },
  order_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '关联订单ID'
  },
  customer_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '客户ID'
  },
  return_quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 },
    comment: '退租数量'
  },
  return_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    comment: '退租日期'
  },
  return_reason: {
    type: DataTypes.STRING(500),
    comment: '退租原因'
  },
  device_condition: {
    type: DataTypes.ENUM('good', 'damaged', 'lost'),
    defaultValue: 'good',
    comment: '设备状况: good-完好, damaged-损坏, lost-丢失'
  },
  deposit_refund: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    validate: { min: 0 },
    comment: '退还押金'
  },
  rent_settlement: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '租金结算'
  },
  deduction_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    validate: { min: 0 },
    comment: '扣款金额'
  },
  deduction_reason: {
    type: DataTypes.STRING(500),
    comment: '扣款原因'
  },
  actual_refund: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '实际退款'
  },
  operator: {
    type: DataTypes.STRING(50),
    comment: '操作人'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'rental_returns'
});

module.exports = RentalReturn;
