const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 设备实例表
const Device = sequelize.define('Device', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  device_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '设备编号'
  },
  product_id: {
    type: DataTypes.INTEGER,
    comment: '成品ID'
  },
  product_code: {
    type: DataTypes.STRING(50),
    comment: '成品编码'
  },
  barcode: {
    type: DataTypes.STRING(64),
    unique: true,
    allowNull: true,
    comment: '绑定条码'
  },
  barcode_bound_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '绑码时间'
  },
  barcode_bound_by: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '绑码操作人'
  },
  assemble_date: {
    type: DataTypes.DATE,
    comment: '组装日期'
  },
  status: {
    type: DataTypes.ENUM('in_stock', 'rented', 'repairing', 'scrapped'),
    defaultValue: 'in_stock',
    comment: '状态'
  },
  customer_id: {
    type: DataTypes.INTEGER,
    comment: '当前租用客户ID'
  },
  order_id: {
    type: DataTypes.INTEGER,
    comment: '当前关联订单ID'
  },
  after_sale_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '售后次数'
  },
  last_after_sale_date: {
    type: DataTypes.DATE,
    comment: '最后售后时间'
  },
  after_sale_desc: {
    type: DataTypes.TEXT,
    comment: '售后描述'
  }
}, {
  tableName: 'devices'
});

module.exports = Device;

