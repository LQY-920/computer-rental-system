const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 成品表
const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  inbound_date: {
    type: DataTypes.DATE,
    comment: '入库时间'
  },
  product_code: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '成品编码'
  },
  product_type: {
    type: DataTypes.ENUM('成品', '自建'),
    defaultValue: '成品',
    comment: '类型(成品/自建)'
  },
  config: {
    type: DataTypes.STRING(500),
    comment: '成品配置'
  },
  custom_config: {
    type: DataTypes.STRING(500),
    comment: '自建配置(只录入与成品配置不一样的地方)'
  },
  unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '实际单价'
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
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '总金额'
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
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'products'
});

// 成品库存表
const ProductsInventory = sequelize.define('ProductsInventory', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  product_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '成品ID'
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
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '金额'
  },
  long_rent_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '长租使用'
  },
  short_rent_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '短租占用'
  },
  sold_qty: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '出售'
  },
  avg_price: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '平均单价'
  }
}, {
  tableName: 'products_inventory',
  getterMethods: {
    stock_qty() {
      return this.initial_qty + this.inbound_qty - this.long_rent_qty - this.short_rent_qty - this.sold_qty;
    }
  }
});

Product.hasOne(ProductsInventory, { foreignKey: 'product_id', as: 'inventory' });
ProductsInventory.belongsTo(Product, { foreignKey: 'product_id' });

module.exports = { Product, ProductsInventory };

