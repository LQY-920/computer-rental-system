const { Op } = require('sequelize');
const RentalOrder = require('../models/RentalOrder');
const Customer = require('../models/Customer');
const Device = require('../models/Device');

// 生成订单编号
const generateOrderNo = async () => {
  const date = new Date();
  const prefix = `RO${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const count = await RentalOrder.count({
    where: {
      order_no: { [Op.like]: `${prefix}%` }
    }
  });
  return `${prefix}${String(count + 1).padStart(4, '0')}`;
};

// 获取租赁订单列表
exports.getOrders = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, customer_name, status, rental_type } = req.query;
    const where = {};

    if (rental_type) where.rental_type = rental_type;
    if (status) where.status = status;

    const include = [{
      model: Customer,
      as: 'customer',
      attributes: ['id', 'customer_name', 'contact_person', 'phone']
    }];

    if (customer_name) {
      include[0].where = {
        customer_name: { [Op.like]: `%${customer_name}%` }
      };
    }

    const { count, rows } = await RentalOrder.findAndCountAll({
      where,
      include,
      order: [['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    const list = rows.map(row => ({
      ...row.toJSON(),
      customer_name: row.customer?.customer_name || ''
    }));

    res.json({ code: 200, message: 'success', data: { list, total: count } });
  } catch (error) {
    console.error('获取订单列表失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 获取长租订单
exports.getLongTermOrders = async (req, res) => {
  req.query.rental_type = 'long_term';
  return exports.getOrders(req, res);
};

// 获取短租订单
exports.getShortTermOrders = async (req, res) => {
  req.query.rental_type = 'short_term';
  return exports.getOrders(req, res);
};

// 获取单个订单
exports.getOrder = async (req, res) => {
  try {
    const order = await RentalOrder.findByPk(req.params.id, {
      include: [{
        model: Customer,
        as: 'customer',
        attributes: ['id', 'customer_name', 'contact_person', 'phone']
      }]
    });

    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    res.json({ code: 200, message: 'success', data: order });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 创建订单
exports.createOrder = async (req, res) => {
  try {
    const { customer_id, rental_type, device_count, start_date, end_date, total_amount, remark } = req.body;

    if (!customer_id) {
      return res.status(400).json({ code: 400, message: '请选择客户' });
    }
    if (!start_date) {
      return res.status(400).json({ code: 400, message: '请选择开始日期' });
    }

    const order_no = await generateOrderNo();

    const order = await RentalOrder.create({
      order_no,
      customer_id,
      rental_type: rental_type || 'long_term',
      device_count: device_count || 1,
      start_date,
      end_date,
      total_amount: total_amount || 0,
      remark,
      status: 'active'
    });

    res.json({ code: 200, message: '创建成功', data: order });
  } catch (error) {
    console.error('创建订单失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 更新订单
exports.updateOrder = async (req, res) => {
  try {
    const order = await RentalOrder.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    const { customer_id, device_count, start_date, end_date, total_amount, remark } = req.body;

    await order.update({
      customer_id,
      device_count,
      start_date,
      end_date,
      total_amount,
      remark
    });

    res.json({ code: 200, message: '更新成功', data: order });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 退租
exports.returnRental = async (req, res) => {
  try {
    const order = await RentalOrder.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    if (order.status !== 'active') {
      return res.status(400).json({ code: 400, message: '该订单不是进行中状态' });
    }

    const { return_date, remark } = req.body;

    await order.update({
      status: 'completed',
      actual_return_date: return_date || new Date(),
      remark: remark ? `${order.remark || ''}\n退租备注: ${remark}` : order.remark
    });

    // 释放关联设备
    await Device.update(
      { status: 'in_stock', customer_id: null, order_id: null },
      { where: { order_id: order.id } }
    );

    res.json({ code: 200, message: '退租成功', data: order });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 删除订单
exports.deleteOrder = async (req, res) => {
  try {
    const order = await RentalOrder.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    // 释放关联设备
    await Device.update(
      { status: 'in_stock', customer_id: null, order_id: null },
      { where: { order_id: order.id } }
    );

    await order.destroy();

    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
};
