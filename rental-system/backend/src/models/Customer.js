const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 客户表
const Customer = sequelize.define('Customer', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  customer_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '客户名称'
  },
  short_name: {
    type: DataTypes.STRING(50),
    comment: '简称'
  },
  contact_person: {
    type: DataTypes.STRING(50),
    comment: '对接人'
  },
  phone: {
    type: DataTypes.STRING(20),
    comment: '联系电话'
  },
  email: {
    type: DataTypes.STRING(100),
    comment: '邮箱'
  },
  address: {
    type: DataTypes.STRING(200),
    comment: '地址'
  },
  contract_no: {
    type: DataTypes.STRING(50),
    comment: '合同编号'
  },
  contract_type: {
    type: DataTypes.STRING(20),
    comment: '合同类型'
  },
  tax_no: {
    type: DataTypes.STRING(50),
    comment: '税号'
  },
  bank_account: {
    type: DataTypes.STRING(100),
    comment: '银行账号'
  },
  bank_name: {
    type: DataTypes.STRING(100),
    comment: '开户行'
  },
  customer_type: {
    type: DataTypes.ENUM('enterprise', 'individual'),
    defaultValue: 'enterprise',
    comment: '客户类型'
  },
  rental_type: {
    type: DataTypes.ENUM('long', 'short'),
    defaultValue: 'long',
    comment: '租赁类型: long-长租, short-短租'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    comment: '状态'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'customers'
});

module.exports = Customer;

