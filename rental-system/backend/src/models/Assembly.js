const { DataTypes } = require('sequelize');
const sequelize = require('../config/sequelize');

// 装机表
const Assembly = sequelize.define('Assembly', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  assembly_code: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '型号'
  },
  cpu: {
    type: DataTypes.STRING(200),
    comment: 'CPU（处理器）'
  },
  motherboard: {
    type: DataTypes.STRING(200),
    comment: '主板'
  },
  memory: {
    type: DataTypes.STRING(200),
    comment: '内存'
  },
  graphics_card: {
    type: DataTypes.STRING(200),
    comment: '显卡'
  },
  hard_disk: {
    type: DataTypes.STRING(200),
    comment: '硬盘'
  },
  power_supply: {
    type: DataTypes.STRING(200),
    comment: '电源'
  },
  case: {
    type: DataTypes.STRING(200),
    comment: '机箱'
  },
  cooler: {
    type: DataTypes.STRING(200),
    comment: '散热器'
  },
  monitor: {
    type: DataTypes.STRING(200),
    comment: '显示器'
  },
  total_cost: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '总成本'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '备注'
  }
}, {
  tableName: 'assemblies'
});

// 装机配件关联表 - 记录每次装机使用的配件
const AssemblyPart = sequelize.define('AssemblyPart', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  assembly_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '装机ID'
  },
  part_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '配件名称'
  },
  part_type: {
    type: DataTypes.STRING(50),
    comment: '配件类型(CPU/主板/内存/显卡/硬盘/电源/机箱/散热器/显示器)'
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '使用数量'
  },
  unit_price: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '单价'
  }
}, {
  tableName: 'assembly_parts'
});

// 关联关系
Assembly.hasMany(AssemblyPart, { foreignKey: 'assembly_id', as: 'parts' });
AssemblyPart.belongsTo(Assembly, { foreignKey: 'assembly_id' });

module.exports = { Assembly, AssemblyPart };

