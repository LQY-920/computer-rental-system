const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 租赁订单表
const RentalOrder = sequelize.define('RentalOrder', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  order_no: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '订单编号'
  },
  customer_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '客户ID'
  },
  customer_name: {
    type: DataTypes.STRING(100),
    comment: '客户名称'
  },
  contract_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '关联合同ID'
  },
  rental_type: {
    type: DataTypes.ENUM('long_term', 'short_term'),
    allowNull: false,
    comment: '租赁类型: long_term-长租, short_term-短租'
  },
  order_items: {
    type: DataTypes.JSON,
    comment: '订单项目'
  },
  payment_type: {
    type: DataTypes.ENUM('monthly', 'quarterly', 'half_yearly', 'daily'),
    comment: '付款类型'
  },
  payment_method: {
    type: DataTypes.STRING(50),
    comment: '付款方式'
  },
  monthly_rent: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '月租金'
  },
  deposit: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '押金'
  },
  start_date: {
    type: DataTypes.DATE,
    comment: '开始日期'
  },
  end_date: {
    type: DataTypes.DATE,
    comment: '结束日期'
  },
  actual_return_date: {
    type: DataTypes.DATEONLY,
    comment: '实际归还日期'
  },
  status: {
    type: DataTypes.ENUM('active', 'returned', 'terminated', 'overdue'),
    defaultValue: 'active',
    comment: '状态'
  },
  billing_rule: {
    type: DataTypes.STRING(100),
    comment: '计费规则'
  },
  daily_rate: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '日租金'
  },
  free_days: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '免费天数'
  },
  total_rent: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '总租金'
  },
  received_rent: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '已收租金'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  },
  model: {
    type: DataTypes.STRING(100),
    comment: '型号'
  },
  standard_config: {
    type: DataTypes.STRING(500),
    comment: '标准配置'
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '数量'
  },
  original_quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '原始租赁数量'
  },
  returned_quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '已退租数量'
  },
  current_quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '当前在租数量'
  },
  rent_payment_method: {
    type: DataTypes.STRING(50),
    comment: '租金付款方式'
  },
  deposit_unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '押金单价'
  },
  daily_cash_flow: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '日现金流量'
  },
  payable: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '应付'
  },
  receivable: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '应收'
  }
}, {
  tableName: 'rental_orders'
});

module.exports = RentalOrder;
