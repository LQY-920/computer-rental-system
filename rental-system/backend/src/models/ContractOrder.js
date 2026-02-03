const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 合同订单表（对应《可易租租赁服务订单表》）
const ContractOrder = sequelize.define('ContractOrder', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  order_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '订单编号，如：CD20251209001'
  },
  contract_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '关联合同ID'
  },
  // 收货信息
  receiver_name: {
    type: DataTypes.STRING(200),
    comment: '收货主体'
  },
  delivery_address: {
    type: DataTypes.STRING(300),
    comment: '交付地址'
  },
  contact_person: {
    type: DataTypes.STRING(50),
    comment: '联系人'
  },
  contact_phone: {
    type: DataTypes.STRING(20),
    comment: '联系电话'
  },
  // 租赁期限
  rental_period: {
    type: DataTypes.STRING(100),
    comment: '租赁期限描述'
  },
  start_date: {
    type: DataTypes.DATEONLY,
    comment: '起租日期'
  },
  end_date: {
    type: DataTypes.DATEONLY,
    comment: '到期日期'
  },
  // 费用信息
  total_rent: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '租金合计'
  },
  total_deposit: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '押金合计'
  },
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '总额'
  },
  // 税务信息
  is_tax_included: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: '是否含税'
  },
  tax_rate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 1,
    comment: '税率(%)'
  },
  // 付款说明
  payment_desc: {
    type: DataTypes.TEXT,
    comment: '付款说明'
  },
  first_payment: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '首次应付租金'
  },
  subsequent_payment: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '后续付款金额'
  },
  payment_deadline_days: {
    type: DataTypes.INTEGER,
    defaultValue: 7,
    comment: '付款周期届满前天数'
  },
  // 状态
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'completed'),
    defaultValue: 'pending',
    comment: '状态: pending-待确认, confirmed-已确认, completed-已完成'
  },
  sign_date: {
    type: DataTypes.DATEONLY,
    comment: '签收日期'
  },
  sign_person: {
    type: DataTypes.STRING(50),
    comment: '签收人'
  }
}, {
  tableName: 'contract_orders'
});

module.exports = ContractOrder;

