const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 配件零售表
const PartSale = sequelize.define('PartSale', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sale_no: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '零售单号'
  },
  sale_date: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '售出时间'
  },
  part_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '配件名称'
  },
  part_type: {
    type: DataTypes.STRING(50),
    comment: '配件类型'
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '售出数量'
  },
  unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '销售单价'
  },
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '总金额'
  },
  stock_before: {
    type: DataTypes.INTEGER,
    comment: '售出前库存余量'
  },
  stock_after: {
    type: DataTypes.INTEGER,
    comment: '售出后库存余量'
  },
  customer_id: {
    type: DataTypes.INTEGER,
    comment: '客户ID'
  },
  customer_name: {
    type: DataTypes.STRING(100),
    comment: '客户名称'
  },
  payment_method: {
    type: DataTypes.STRING(50),
    comment: '支付方式'
  },
  handler: {
    type: DataTypes.STRING(50),
    comment: '经手人'
  },
  cost_price: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '成本单价'
  },
  profit: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '利润'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'part_sales',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = PartSale;
