const Contract = require('../models/Contract');
const ContractOrder = require('../models/ContractOrder');
const ContractOrderItem = require('../models/ContractOrderItem');
const Customer = require('../models/Customer');
const RentalOrder = require('../models/RentalOrder');
const { generateLongTermContract, generateOrderForm, generateContractFromTemplate, PARTY_B_DEFAULTS } = require('../services/docxService');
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

// 绑定订单到合同的校验与执行
const bindOrdersToContract = async (contractId, customerId, contractType, orderIds, transaction) => {
  // 带事务和行锁查询，防止并发覆盖
  const orders = await RentalOrder.findAll({
    where: { id: orderIds },
    lock: transaction.LOCK.UPDATE,
    transaction
  });

  if (orders.length !== orderIds.length) {
    return '部分订单不存在';
  }

  for (const order of orders) {
    if (customerId && order.customer_id !== customerId) {
      return `订单 ${order.order_no} 的客户与合同客户不一致`;
    }
    if (order.rental_type !== contractType) {
      const typeLabel = contractType === 'long_term' ? '长租' : '短租';
      return `订单 ${order.order_no} 是${order.rental_type === 'long_term' ? '长租' : '短租'}订单，不能绑定到${typeLabel}合同`;
    }
    if (order.contract_id && order.contract_id !== contractId) {
      return `订单 ${order.order_no} 已绑定到其他合同`;
    }
  }

  // 条件更新：仅更新 contract_id 为 NULL 或等于当前合同的订单
  const [affectedCount] = await RentalOrder.update(
    { contract_id: contractId },
    {
      where: {
        id: orderIds,
        [Op.or]: [{ contract_id: null }, { contract_id: contractId }]
      },
      transaction
    }
  );

  if (affectedCount !== orderIds.length) {
    return '部分订单已被其他合同绑定，请刷新后重试';
  }

  return null;
};

// 获取可关联订单列表
exports.getAvailableOrders = async (req, res) => {
  try {
    const { customer_id, contract_type, contract_id } = req.query;
    if (!customer_id || !contract_type) {
      return res.json({ code: 200, message: 'success', data: [] });
    }

    // 查找：同客户、同类型、未绑定合同（或已绑定到当前合同）的订单
    const where = {
      customer_id: parseInt(customer_id),
      rental_type: contract_type,
      [Op.or]: [
        { contract_id: null },
        ...(contract_id ? [{ contract_id: parseInt(contract_id) }] : [])
      ]
    };

    const orders = await RentalOrder.findAll({
      where,
      attributes: ['id', 'order_no', 'rental_type', 'customer_name', 'status', 'model', 'quantity', 'monthly_rent', 'daily_rate', 'start_date', 'end_date', 'contract_id'],
      order: [['created_at', 'DESC']]
    });

    res.json({ code: 200, message: 'success', data: orders });
  } catch (error) {
    console.error('Get available orders error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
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
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'customer_name'], required: false },
        { model: RentalOrder, as: 'rentalOrders', attributes: ['id', 'order_no', 'rental_type', 'status'], required: false }
      ],
      distinct: true,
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
        { model: ContractOrder, as: 'orders', include: [{ model: ContractOrderItem, as: 'items' }] },
        { model: RentalOrder, as: 'rentalOrders', attributes: ['id', 'order_no', 'rental_type', 'customer_id', 'customer_name', 'status', 'model', 'quantity', 'monthly_rent', 'start_date', 'end_date'] }
      ]
    });
    if (!contract) return res.status(404).json({ code: 404, message: '合同不存在' });
    res.json({ code: 200, message: 'success', data: contract });
  } catch (error) {
    console.error('Get contract error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 合同必填字段校验
const validateContractFields = (data) => {
  if (!data.customer_id) return '客户必填';
  if (!data.contract_type) return '合同类型必填';
  if (!data.party_a_name || !data.party_a_name.trim()) return '甲方名称必填';
  if (!data.party_a_id_card || !data.party_a_id_card.trim()) return '身份证号必填';
  // sign_date 非必填，但如果填了需要格式合法且日期真实存在
  if (data.sign_date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.sign_date)) {
      return '签订日期格式错误，应为 YYYY-MM-DD';
    }
    const [y, m, d] = data.sign_date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
      return '签订日期无效（日期不存在）';
    }
  }
  return null;
};

// 空字符串日期标准化为 null
const normalizeDate = (data) => {
  if (data.sign_date === '' || data.sign_date === 'Invalid date' || data.sign_date === 'Invalid Date') {
    data.sign_date = null;
  }
};

// 创建合同
exports.createContract = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { order_ids: rawOrderIds, ...data } = req.body;
    if (rawOrderIds !== undefined && !Array.isArray(rawOrderIds)) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: 'order_ids 必须为数组' });
    }
    const order_ids = rawOrderIds || [];

    // 日期标准化 + 必填字段校验
    normalizeDate(data);
    const fieldError = validateContractFields(data);
    if (fieldError) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: fieldError });
    }

    if (!data.contract_no) data.contract_no = await generateContractNo();

    // 乙方信息：空字段自动填充默认值
    for (const [key, defaultVal] of Object.entries(PARTY_B_DEFAULTS)) {
      if (!data[key]) data[key] = defaultVal;
    }

    const contract = await Contract.create(data, { transaction: t });

    // 绑定租赁订单
    if (order_ids.length > 0) {
      const bindError = await bindOrdersToContract(contract.id, data.customer_id, data.contract_type, order_ids, t);
      if (bindError) {
        await t.rollback();
        return res.status(400).json({ code: 400, message: bindError });
      }
    }

    await t.commit();
    res.json({ code: 200, message: '创建成功', data: contract });
  } catch (error) {
    await t.rollback();
    console.error('Create contract error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ code: 400, message: '合同编号已存在' });
    }
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新合同
exports.updateContract = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const contract = await Contract.findByPk(req.params.id);
    if (!contract) { await t.rollback(); return res.status(404).json({ code: 404, message: '合同不存在' }); }

    const { order_ids: rawOrderIds, ...updateData } = req.body;
    if (rawOrderIds !== undefined && !Array.isArray(rawOrderIds)) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: 'order_ids 必须为数组' });
    }
    const order_ids = rawOrderIds;

    // 日期标准化 + 必填字段校验（合并已有数据和提交数据）
    normalizeDate(updateData);
    const merged = { ...contract.toJSON(), ...updateData };
    const fieldError = validateContractFields(merged);
    if (fieldError) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: fieldError });
    }

    await contract.update(updateData, { transaction: t });

    // 如果传了 order_ids，重新绑定订单
    if (order_ids !== undefined) {
      // 先解绑当前合同的所有订单
      await RentalOrder.update({ contract_id: null }, { where: { contract_id: contract.id }, transaction: t });

      // 再绑定新的订单
      if (order_ids.length > 0) {
        const customerId = updateData.customer_id || contract.customer_id;
        const contractType = updateData.contract_type || contract.contract_type;
        const bindError = await bindOrdersToContract(contract.id, customerId, contractType, order_ids, t);
        if (bindError) {
          await t.rollback();
          return res.status(400).json({ code: 400, message: bindError });
        }
      }
    }

    await t.commit();
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    await t.rollback();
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

    // 解绑关联的租赁订单（不删除订单）
    await RentalOrder.update({ contract_id: null }, { where: { contract_id: contract.id }, transaction: t });

    // 删除关联的合同订单明细和合同订单（历史数据）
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
    const contract = await Contract.findByPk(req.params.id);
    if (!contract) return res.status(404).json({ code: 404, message: '合同不存在' });

    const buffer = await generateContractFromTemplate(contract.toJSON());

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

