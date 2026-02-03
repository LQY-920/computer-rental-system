const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 合同订单明细表（订单中的设备列表）
const ContractOrderItem = sequelize.define('ContractOrderItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  order_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '关联订单ID'
  },
  seq_no: {
    type: DataTypes.INTEGER,
    comment: '序号'
  },
  device_type: {
    type: DataTypes.STRING(200),
    comment: '类型及价值，如：sr125,价值5000元'
  },
  device_spec: {
    type: DataTypes.STRING(300),
    comment: '配置描述：处理器/内存/硬盘/显卡/显示器/键鼠'
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '数量（台）'
  },
  unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '单价（元/台/月）'
  },
  payment_type: {
    type: DataTypes.STRING(50),
    comment: '付款方式：月付/季付/半年付'
  },
  rent: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '租金（元）'
  },
  deposit: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '押金（元）'
  },
  device_id: {
    type: DataTypes.INTEGER,
    comment: '关联设备ID'
  },
  assembly_id: {
    type: DataTypes.INTEGER,
    comment: '关联装机ID'
  }
}, {
  tableName: 'contract_order_items'
});

module.exports = ContractOrderItem;

