const { Op } = require('sequelize');
const sequelize = require('../config/sequelize');
const RentalOrder = require('../models/RentalOrder');
const Customer = require('../models/Customer');
const Device = require('../models/Device');
const { Product, ProductsInventory } = require('../models/Product');
const RentalReturn = require('../models/RentalReturn');

// 生成订单编号：长租 L + 年月日，短租 S + 年月日，同天多单加序号
// 使用 MAX 查询 + 重试机制防止并发碰撞
const generateOrderNo = async (rentalType, transaction) => {
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const prefix = rentalType === 'short_term' ? 'S' : 'L';
  const baseNo = `${prefix}${dateStr}`;

  // 查询当天同前缀的最大订单号
  const lastOrder = await RentalOrder.findOne({
    where: { order_no: { [Op.like]: `${baseNo}%` } },
    order: [['order_no', 'DESC']],
    attributes: ['order_no'],
    ...(transaction ? { transaction } : {})
  });

  if (!lastOrder) {
    return baseNo;
  }

  // 解析最大序号
  const lastNo = lastOrder.order_no;
  const dashIdx = lastNo.indexOf('-');
  if (dashIdx === -1) {
    return `${baseNo}-2`;
  }
  const seq = parseInt(lastNo.substring(dashIdx + 1)) || 1;
  return `${baseNo}-${seq + 1}`;
};

// 获取租赁订单列表（overrides 用于内部强制注入查询条件，不依赖 req.query 赋值）
exports.getOrders = async (req, res, overrides = {}) => {
  try {
    const query = { ...req.query, ...overrides };
    const { page = 1, pageSize = 10, customer_name, status, rental_type, order_no, start_date, end_date } = query;
    const where = {};

    if (rental_type) where.rental_type = rental_type;
    if (status) where.status = status;
    if (order_no) where.order_no = { [Op.like]: `%${order_no}%` };
    if (start_date && end_date) {
      where.start_date = { [Op.between]: [start_date, `${end_date} 23:59:59`] };
    } else if (start_date) {
      where.start_date = { [Op.gte]: start_date };
    } else if (end_date) {
      where.start_date = { [Op.lte]: `${end_date} 23:59:59` };
    }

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
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 获取长租订单
exports.getLongTermOrders = async (req, res) => {
  return exports.getOrders(req, res, { rental_type: 'long_term' });
};

// 获取短租订单
exports.getShortTermOrders = async (req, res) => {
  return exports.getOrders(req, res, { rental_type: 'short_term' });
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
    console.error('获取订单详情失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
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

    // 生成订单编号（在事务内查询，减少并发碰撞）
    let order_no = await generateOrderNo(rental_type || 'long_term', t);

    // 创建订单（带重试机制，防止并发碰撞导致唯一索引冲突）
    const orderQty = quantity || 1;
    let order;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        if (attempt > 0) {
          order_no = await generateOrderNo(rental_type || 'long_term', t);
        }
        order = await RentalOrder.create({
      order_no,
      customer_id,
      rental_type: rental_type || 'long_term',
      model,
      standard_config,
      quantity: orderQty,
      original_quantity: orderQty,
      returned_quantity: 0,
      current_quantity: orderQty,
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
        break;
      } catch (e) {
        if (e.name === 'SequelizeUniqueConstraintError' && attempt < 2) {
          continue;
        }
        throw e;
      }
    }

    // 更新库存（根据型号找到库存记录）
    if (model && orderQty > 0) {
      const product = await Product.findOne({
        where: { product_code: model },
        include: [{ model: ProductsInventory, as: 'inventory' }],
        transaction: t
      });

      if (product && product.inventory) {
        // 校验库存是否充足
        const stockQty = (product.inventory.initial_qty || 0) + (product.inventory.inbound_qty || 0)
          - (product.inventory.long_rent_qty || 0) - (product.inventory.short_rent_qty || 0)
          - (product.inventory.sold_qty || 0);
        if (stockQty < orderQty) {
          await t.rollback();
          return res.status(400).json({ code: 400, message: `库存不足，当前可用库存: ${stockQty}` });
        }
        const updateField = rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
        await product.inventory.increment(updateField, { by: orderQty, transaction: t });
      }
    }

    await t.commit();
    res.json({ code: 200, message: '创建成功', data: order });
  } catch (error) {
    await t.rollback();
    console.error('创建订单失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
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

    const updateData = {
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
    };

    // 如果更新了数量，同步 original_quantity 和 current_quantity
    if (req.body.quantity !== undefined && req.body.quantity !== order.quantity) {
      if (order.returned_quantity > 0) {
        return res.status(400).json({ code: 400, message: '已有退租记录的订单不允许修改数量' });
      }
      updateData.original_quantity = req.body.quantity;
      updateData.current_quantity = req.body.quantity;
    }

    await order.update(updateData);

    res.json({ code: 200, message: '更新成功', data: order });
  } catch (error) {
    console.error('更新订单失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 退租（修复：状态值 completed -> returned + 库存恢复 + 事务处理 + 更新数量字段）
exports.returnRental = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await RentalOrder.findByPk(req.params.id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    if (order.status !== 'active') {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '该订单不是进行中状态' });
    }

    const { return_date, remark } = req.body;

    // 计算当前在租数量
    const currentQty = order.current_quantity !== null ? order.current_quantity : order.quantity;
    const originalQty = order.original_quantity || order.quantity;

    // 更新订单状态（修复: completed -> returned）
    await order.update({
      status: 'returned',
      actual_return_date: return_date || new Date(),
      remark: remark ? `${order.remark || ''}\n退租备注: ${remark}` : order.remark,
      original_quantity: originalQty,
      returned_quantity: originalQty,
      current_quantity: 0
    }, { transaction: t });

    // 创建退租记录
    const returnNo = 'RT' + Date.now().toString().slice(-6) + Math.random().toString().slice(-3);
    await RentalReturn.create({
      return_no: returnNo,
      order_id: order.id,
      customer_id: order.customer_id,
      return_quantity: currentQty,
      return_date: return_date || new Date(),
      return_reason: req.body.return_reason || '整单退租',
      device_condition: req.body.device_condition || 'good',
      deposit_refund: parseFloat(req.body.deposit_refund) || 0,
      rent_settlement: parseFloat(req.body.rent_settlement) || 0,
      deduction_amount: parseFloat(req.body.deduction_amount) || 0,
      actual_refund: (parseFloat(req.body.deposit_refund) || 0) + (parseFloat(req.body.rent_settlement) || 0) - (parseFloat(req.body.deduction_amount) || 0),
      operator: req.body.operator || req.user?.username || 'system',
      remark: req.body.remark || '',
    }, { transaction: t });

    // 恢复库存
    if (order.model && currentQty > 0) {
      const product = await Product.findOne({
        where: { product_code: order.model },
        include: [{ model: ProductsInventory, as: 'inventory' }],
        order: [['id', 'DESC']],
        transaction: t
      });

      if (product && product.inventory) {
        const updateField = order.rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
        const currentFieldValue = product.inventory[updateField] || 0;
        if (currentFieldValue >= currentQty) {
          await product.inventory.decrement(updateField, { by: currentQty, transaction: t });
        } else if (currentFieldValue > 0) {
          await product.inventory.decrement(updateField, { by: currentFieldValue, transaction: t });
          console.warn(`[退租警告] 订单${order.order_no} 库存数据不一致，${updateField}=${currentFieldValue}，退租数量=${currentQty}，仅恢复${currentFieldValue}`);
        } else {
          console.warn(`[退租警告] 订单${order.order_no} 库存${updateField}=0，跳过库存恢复`);
        }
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
    console.error('退租失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 删除订单（修复：库存恢复 + 事务处理）
exports.deleteOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await RentalOrder.findByPk(req.params.id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    // 检查是否有退租记录
    const returnCount = await RentalReturn.count({ where: { order_id: req.params.id }, transaction: t });
    if (returnCount > 0) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '该订单已有退租记录，无法删除' });
    }

    // 如果订单是活跃状态，需要恢复库存
    const restoreQty = order.current_quantity !== null && order.current_quantity !== undefined
      ? order.current_quantity
      : order.quantity;
    if (order.status === 'active' && order.model && restoreQty > 0) {
      const product = await Product.findOne({
        where: { product_code: order.model },
        include: [{ model: ProductsInventory, as: 'inventory' }],
        order: [['id', 'DESC']],
        transaction: t
      });

      if (product && product.inventory) {
        const updateField = order.rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
        const currentFieldValue = product.inventory[updateField] || 0;
        if (currentFieldValue >= restoreQty) {
          await product.inventory.decrement(updateField, { by: restoreQty, transaction: t });
        } else if (currentFieldValue > 0) {
          await product.inventory.decrement(updateField, { by: currentFieldValue, transaction: t });
          console.warn(`[删除订单警告] 订单${order.order_no} 库存数据不一致，仅恢复${currentFieldValue}`);
        }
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
    console.error('删除订单失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};
