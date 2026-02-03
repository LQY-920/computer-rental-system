const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 配件报废表
const PartScrap = sequelize.define('PartScrap', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  scrap_no: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '报废单号'
  },
  scrap_date: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '报废时间'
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
    comment: '报废数量'
  },
  stock_before: {
    type: DataTypes.INTEGER,
    comment: '报废前库存余量'
  },
  stock_after: {
    type: DataTypes.INTEGER,
    comment: '报废后库存余量'
  },
  handler: {
    type: DataTypes.STRING(50),
    comment: '经手人'
  },
  reason: {
    type: DataTypes.TEXT,
    comment: '报废原因'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'part_scraps',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = PartScrap;
