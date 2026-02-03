const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 配件表
const Part = sequelize.define('Part', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  inbound_date: {
    type: DataTypes.DATE,
    comment: '入库时间'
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
  initial_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '期初数量'
  },
  inbound_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '入库数量'
  },
  unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '单价'
  },
  shipping_fee: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '运输成本'
  },
  handling_fee: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '手续费'
  },
  other_fee: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '其他费用'
  },
  summary: {
    type: DataTypes.STRING(200),
    comment: '摘要'
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '金额'
  },
  supplier: {
    type: DataTypes.STRING(100),
    comment: '供应商'
  },
  handler: {
    type: DataTypes.STRING(50),
    comment: '经手人'
  },
  payment_method: {
    type: DataTypes.STRING(50),
    comment: '支付方式'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'parts'
});

// 配件库存表
const PartsInventory = sequelize.define('PartsInventory', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  part_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    comment: '配件名称'
  },
  part_type: {
    type: DataTypes.STRING(50),
    comment: '配件类型'
  },
  initial_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '期初数量'
  },
  inbound_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '入库数量'
  },
  used_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '成品使用数量'
  },
  sold_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '出售使用数量'
  },
  scrap_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '报废数量'
  },
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '总金额'
  },
  unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '单价'
  },
  avg_price: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '平均单价'
  },
  warning_threshold: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
    comment: '预警阈值'
  }
}, {
  tableName: 'parts_inventory',
  getterMethods: {
    stock_qty() {
      return this.initial_qty + this.inbound_qty - this.used_qty - this.sold_qty - this.scrap_qty;
    }
  }
});

module.exports = { Part, PartsInventory };

