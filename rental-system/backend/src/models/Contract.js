const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 合同表
const Contract = sequelize.define('Contract', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  contract_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '合同编号'
  },
  contract_type: {
    type: DataTypes.ENUM('long_term', 'short_term'),
    defaultValue: 'long_term',
    comment: '合同类型: long_term-长租, short_term-短租'
  },
  // 甲方（承租方）信息
  party_a_name: {
    type: DataTypes.STRING(200),
    comment: '甲方名称（承租方）'
  },
  party_a_credit_code: {
    type: DataTypes.STRING(50),
    comment: '甲方信用代码'
  },
  party_a_contact: {
    type: DataTypes.STRING(50),
    comment: '甲方经办人'
  },
  party_a_phone: {
    type: DataTypes.STRING(20),
    comment: '甲方联系电话'
  },
  party_a_id_card: {
    type: DataTypes.STRING(20),
    comment: '甲方经办人身份证'
  },
  party_a_address: {
    type: DataTypes.STRING(300),
    comment: '甲方地址'
  },
  // 乙方（出租方）信息 - 通常为公司固定信息
  party_b_name: {
    type: DataTypes.STRING(200),
    defaultValue: '成都可易租科技有限公司',
    comment: '乙方名称（出租方）'
  },
  party_b_credit_code: {
    type: DataTypes.STRING(50),
    comment: '乙方信用代码'
  },
  party_b_contact: {
    type: DataTypes.STRING(50),
    comment: '乙方联系方式'
  },
  party_b_address: {
    type: DataTypes.STRING(300),
    comment: '乙方地址'
  },
  // 银行信息
  bank_name: {
    type: DataTypes.STRING(100),
    defaultValue: '招商银行成都分行双楠支行',
    comment: '开户银行'
  },
  bank_account: {
    type: DataTypes.STRING(50),
    defaultValue: '128908645610301',
    comment: '银行账号'
  },
  // 合同状态
  status: {
    type: DataTypes.ENUM('draft', 'active', 'expired', 'terminated'),
    defaultValue: 'draft',
    comment: '状态: draft-草稿, active-生效, expired-到期, terminated-终止'
  },
  sign_date: {
    type: DataTypes.DATEONLY,
    comment: '签订日期'
  },
  customer_id: {
    type: DataTypes.INTEGER,
    comment: '关联客户ID'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'contracts'
});

module.exports = Contract;

