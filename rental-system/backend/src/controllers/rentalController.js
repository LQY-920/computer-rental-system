const { Op } = require('sequelize');
const sequelize = require('../config/sequelize');
const RentalOrder = require('../models/RentalOrder');
const Customer = require('../models/Customer');
const Device = require('../models/Device');
const { Product, ProductsInventory } = require('../models/Product');

// 生成订单编号（改进：使用时间戳+随机数避免并发冲突）
const generateOrderNo = async () => {
  const date = new Date();
  const prefix = `RO${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}${timestamp}${random}`;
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

// 创建订单（修复：保存所有字段 + 更新库存 + 事务处理）
exports.createOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      customer_id, rental_type, model, standard_config, quantity,
      start_date, end_date, monthly_rent, daily_rate, rent_payment_method,
      received_rent, deposit_unit_price, deposit, payment_method,
      daily_cash_flow, payable, receivable, remark
    } = req.body;

    // 验证必填字段
    if (!customer_id) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '请选择客户' });
    }
    if (!start_date) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '请选择开始日期' });
    }

    // 生成订单编号
    const order_no = await generateOrderNo();

    // 创建订单（保存所有字段）
    const order = await RentalOrder.create({
      order_no,
      customer_id,
      rental_type: rental_type || 'long_term',
      model,
      standard_config,
      quantity: quantity || 1,
      start_date,
      end_date,
      monthly_rent,
      daily_rate,
      rent_payment_method,
      received_rent: received_rent || 0,
      deposit_unit_price,
      deposit,
      payment_method,
      daily_cash_flow: daily_cash_flow || 0,
      payable: payable || 0,
      receivable: receivable || 0,
      remark,
      status: 'active'
    }, { transaction: t });

    // 更新库存（根据型号找到库存记录）
    const orderQty = quantity || 1;
    if (model && orderQty > 0) {
      const product = await Product.findOne({
        where: { product_code: model },
        include: [{ model: ProductsInventory, as: 'inventory' }],
        transaction: t
      });

      if (product && product.inventory) {
        const updateField = rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
        await product.inventory.increment(updateField, { by: orderQty, transaction: t });
      }
    }

    await t.commit();
    res.json({ code: 200, message: '创建成功', data: order });
  } catch (error) {
    await t.rollback();
    console.error('创建订单失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 更新订单（修复：更新所有字段）
exports.updateOrder = async (req, res) => {
  try {
    const order = await RentalOrder.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    const {
      customer_id, model, standard_config, quantity,
      start_date, end_date, monthly_rent, daily_rate, rent_payment_method,
      received_rent, deposit_unit_price, deposit, payment_method,
      daily_cash_flow, payable, receivable, remark
    } = req.body;

    await order.update({
      customer_id,
      model,
      standard_config,
      quantity,
      start_date,
      end_date,
      monthly_rent,
      daily_rate,
      rent_payment_method,
      received_rent,
      deposit_unit_price,
      deposit,
      payment_method,
      daily_cash_flow,
      payable,
      receivable,
      remark
    });

    res.json({ code: 200, message: '更新成功', data: order });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 退租（修复：状态值 completed -> returned + 库存恢复 + 事务处理）
exports.returnRental = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await RentalOrder.findByPk(req.params.id, { transaction: t });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    if (order.status !== 'active') {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '该订单不是进行中状态' });
    }

    const { return_date, remark } = req.body;

    // 更新订单状态（修复: completed -> returned）
    await order.update({
      status: 'returned',
      actual_return_date: return_date || new Date(),
      remark: remark ? `${order.remark || ''}\n退租备注: ${remark}` : order.remark
    }, { transaction: t });

    // 恢复库存
    if (order.model && order.quantity > 0) {
      const product = await Product.findOne({
        where: { product_code: order.model },
        include: [{ model: ProductsInventory, as: 'inventory' }],
        transaction: t
      });

      if (product && product.inventory) {
        const updateField = order.rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
        await product.inventory.decrement(updateField, { by: order.quantity, transaction: t });
      }
    }

    // 释放关联设备
    await Device.update(
      { status: 'in_stock', customer_id: null, order_id: null },
      { where: { order_id: order.id }, transaction: t }
    );

    await t.commit();
    res.json({ code: 200, message: '退租成功', data: order });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 删除订单（修复：库存恢复 + 事务处理）
exports.deleteOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await RentalOrder.findByPk(req.params.id, { transaction: t });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    // 如果订单是活跃状态，需要恢复库存
    if (order.status === 'active' && order.model && order.quantity > 0) {
      const product = await Product.findOne({
        where: { product_code: order.model },
        include: [{ model: ProductsInventory, as: 'inventory' }],
        transaction: t
      });

      if (product && product.inventory) {
        const updateField = order.rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
        await product.inventory.decrement(updateField, { by: order.quantity, transaction: t });
      }
    }

    // 释放关联设备
    await Device.update(
      { status: 'in_stock', customer_id: null, order_id: null },
      { where: { order_id: order.id }, transaction: t }
    );

    await order.destroy({ transaction: t });

    await t.commit();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ code: 500, message: error.message });
  }
};
