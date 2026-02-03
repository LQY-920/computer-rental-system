const Contract = require('../models/Contract');
const ContractOrder = require('../models/ContractOrder');
const ContractOrderItem = require('../models/ContractOrderItem');
const Customer = require('../models/Customer');
const { generateLongTermContract, generateOrderForm } = require('../services/docxService');
const sequelize = require('../config/sequelize');
const { Op } = require('sequelize');

// 生成合同编号
const generateContractNo = async () => {
  const date = new Date();
  const prefix = `HT${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
  const count = await Contract.count({
    where: { contract_no: { [Op.like]: `${prefix}%` } }
  });
  return `${prefix}${String(count + 1).padStart(4, '0')}`;
};

// 生成订单编号
const generateOrderNo = async () => {
  const date = new Date();
  const prefix = `CD${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const count = await ContractOrder.count({
    where: { order_no: { [Op.like]: `${prefix}%` } }
  });
  return `${prefix}${String(count + 1).padStart(3, '0')}`;
};

// 获取合同列表
exports.getContracts = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, contract_no, party_a_name, status, contract_type } = req.query;
    const where = {};
    if (contract_no) where.contract_no = { [Op.like]: `%${contract_no}%` };
    if (party_a_name) where.party_a_name = { [Op.like]: `%${party_a_name}%` };
    if (status) where.status = status;
    if (contract_type) where.contract_type = contract_type;

    const { count, rows } = await Contract.findAndCountAll({
      where,
      include: [{ model: Customer, as: 'customer', attributes: ['id', 'customer_name'], required: false }],
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['created_at', 'DESC']]
    });

    res.json({ code: 200, message: 'success', data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('Get contracts error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误', error: error.message });
  }
};

// 获取单个合同详情
exports.getContract = async (req, res) => {
  try {
    const contract = await Contract.findByPk(req.params.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: ContractOrder, as: 'orders', include: [{ model: ContractOrderItem, as: 'items' }] }
      ]
    });
    if (!contract) return res.status(404).json({ code: 404, message: '合同不存在' });
    res.json({ code: 200, message: 'success', data: contract });
  } catch (error) {
    console.error('Get contract error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建合同
exports.createContract = async (req, res) => {
  try {
    const data = req.body;
    if (!data.contract_no) data.contract_no = await generateContractNo();
    const contract = await Contract.create(data);
    res.json({ code: 200, message: '创建成功', data: contract });
  } catch (error) {
    console.error('Create contract error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ code: 400, message: '合同编号已存在' });
    }
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新合同
exports.updateContract = async (req, res) => {
  try {
    const contract = await Contract.findByPk(req.params.id);
    if (!contract) return res.status(404).json({ code: 404, message: '合同不存在' });
    await contract.update(req.body);
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('Update contract error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除合同
exports.deleteContract = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const contract = await Contract.findByPk(req.params.id, { include: [{ model: ContractOrder, as: 'orders' }] });
    if (!contract) { await t.rollback(); return res.status(404).json({ code: 404, message: '合同不存在' }); }
    
    // 删除关联的订单明细和订单
    for (const order of contract.orders || []) {
      await ContractOrderItem.destroy({ where: { order_id: order.id }, transaction: t });
      await order.destroy({ transaction: t });
    }
    await contract.destroy({ transaction: t });
    await t.commit();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    await t.rollback();
    console.error('Delete contract error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 导出合同Word
exports.exportContract = async (req, res) => {
  try {
    console.log('Export contract, id:', req.params.id);
    const contract = await Contract.findByPk(req.params.id);
    if (!contract) return res.status(404).json({ code: 404, message: '合同不存在' });

    console.log('Contract found:', contract.contract_no);
    const buffer = await generateLongTermContract(contract.toJSON());
    console.log('Document generated, buffer length:', buffer.length);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename=contract_${contract.contract_no}.docx`);
    res.send(buffer);
  } catch (error) {
    console.error('Export contract error:', error);
    res.status(500).json({ code: 500, message: '导出失败', error: error.message });
  }
};

// 创建订单
exports.createOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { items = [], ...orderData } = req.body;
    if (!orderData.order_no) orderData.order_no = await generateOrderNo();

    const order = await ContractOrder.create(orderData, { transaction: t });

    let totalRent = 0, totalDeposit = 0;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      item.order_id = order.id;
      item.seq_no = i + 1;
      await ContractOrderItem.create(item, { transaction: t });
      totalRent += parseFloat(item.rent) || 0;
      totalDeposit += parseFloat(item.deposit) || 0;
    }

    await order.update({ total_rent: totalRent, total_deposit: totalDeposit, total_amount: totalRent + totalDeposit }, { transaction: t });
    await t.commit();
    res.json({ code: 200, message: '创建成功', data: order });
  } catch (error) {
    await t.rollback();
    console.error('Create order error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取订单列表
exports.getOrders = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, contract_id, order_no, status } = req.query;
    const where = {};
    if (contract_id) where.contract_id = contract_id;
    if (order_no) where.order_no = { [Op.like]: `%${order_no}%` };
    if (status) where.status = status;

    const { count, rows } = await ContractOrder.findAndCountAll({
      where,
      include: [
        { model: Contract, attributes: ['id', 'contract_no', 'party_a_name'] },
        { model: ContractOrderItem, as: 'items' }
      ],
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['created_at', 'DESC']]
    });

    res.json({ code: 200, message: 'success', data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取单个订单详情
exports.getOrder = async (req, res) => {
  try {
    const order = await ContractOrder.findByPk(req.params.id, {
      include: [
        { model: Contract },
        { model: ContractOrderItem, as: 'items' }
      ]
    });
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    res.json({ code: 200, message: 'success', data: order });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新订单
exports.updateOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await ContractOrder.findByPk(req.params.id);
    if (!order) { await t.rollback(); return res.status(404).json({ code: 404, message: '订单不存在' }); }

    const { items = [], ...orderData } = req.body;
    await order.update(orderData, { transaction: t });

    // 更新明细项
    if (items.length > 0) {
      await ContractOrderItem.destroy({ where: { order_id: order.id }, transaction: t });
      let totalRent = 0, totalDeposit = 0;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        item.order_id = order.id;
        item.seq_no = i + 1;
        await ContractOrderItem.create(item, { transaction: t });
        totalRent += parseFloat(item.rent) || 0;
        totalDeposit += parseFloat(item.deposit) || 0;
      }
      await order.update({ total_rent: totalRent, total_deposit: totalDeposit, total_amount: totalRent + totalDeposit }, { transaction: t });
    }

    await t.commit();
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    await t.rollback();
    console.error('Update order error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除订单
exports.deleteOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await ContractOrder.findByPk(req.params.id);
    if (!order) { await t.rollback(); return res.status(404).json({ code: 404, message: '订单不存在' }); }

    await ContractOrderItem.destroy({ where: { order_id: order.id }, transaction: t });
    await order.destroy({ transaction: t });
    await t.commit();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    await t.rollback();
    console.error('Delete order error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 导出订单表Word
exports.exportOrder = async (req, res) => {
  try {
    const order = await ContractOrder.findByPk(req.params.id, {
      include: [
        { model: Contract },
        { model: ContractOrderItem, as: 'items' }
      ]
    });
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });

    const buffer = await generateOrderForm(order.toJSON(), order.Contract?.toJSON(), order.items.map(i => i.toJSON()));
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename=order_${order.order_no}.docx`);
    res.send(buffer);
  } catch (error) {
    console.error('Export order error:', error);
    res.status(500).json({ code: 500, message: '导出失败' });
  }
};

