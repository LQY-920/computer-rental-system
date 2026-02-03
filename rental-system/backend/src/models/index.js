const User = require('./User');
const { Part, PartsInventory } = require('./Part');
const { Product, ProductsInventory } = require('./Product');
const Customer = require('./Customer');
const Device = require('./Device');
const { Assembly, AssemblyPart } = require('./Assembly');
const Contract = require('./Contract');
const ContractOrder = require('./ContractOrder');
const ContractOrderItem = require('./ContractOrderItem');
const PartSale = require('./PartSale');
const PartScrap = require('./PartScrap');
const RentalOrder = require('./RentalOrder');

// 合同关联关系
Contract.hasMany(ContractOrder, { foreignKey: 'contract_id', as: 'orders' });
ContractOrder.belongsTo(Contract, { foreignKey: 'contract_id' });

ContractOrder.hasMany(ContractOrderItem, { foreignKey: 'order_id', as: 'items' });
ContractOrderItem.belongsTo(ContractOrder, { foreignKey: 'order_id' });

Contract.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

// 配件零售关联关系
PartSale.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

// 租赁订单关联关系
RentalOrder.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });
Customer.hasMany(RentalOrder, { foreignKey: 'customer_id', as: 'rentalOrders' });

// 导出所有模型
module.exports = {
  User,
  Part,
  PartsInventory,
  Product,
  ProductsInventory,
  Customer,
  Device,
  Assembly,
  AssemblyPart,
  Contract,
  ContractOrder,
  ContractOrderItem,
  PartSale,
  PartScrap,
  RentalOrder
};

