const { Op } = require('sequelize');
const sequelize = require('../config/sequelize');
const RentalReturn = require('../models/RentalReturn');
const RentalOrder = require('../models/RentalOrder');
const Customer = require('../models/Customer');
const Device = require('../models/Device');
const { Product, ProductsInventory } = require('../models/Product');

// 生成退租单号（使用8位时间戳+4位随机数降低碰撞概率）
const generateReturnNo = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.random().toString().slice(-4);
  return `RT${timestamp}${random}`;
};

// 部分退租
exports.partialReturn = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const orderId = req.params.id;
    const {
      return_quantity,
      return_date,
      return_reason,
      device_condition,
      deposit_refund,
      rent_settlement,
      deduction_amount,
      deduction_reason,
      remark,
      operator
    } = req.body;

    // 获取订单（行锁防止并发）
    const order = await RentalOrder.findByPk(orderId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }

    // 验证订单状态
    if (order.status !== 'active') {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '该订单不是进行中状态，无法退租' });
    }

    // 计算当前在租数量
    const currentQty = order.current_quantity !== null ? order.current_quantity : order.quantity;

    // 验证退租数量
    if (!Number.isInteger(return_quantity) || return_quantity <= 0) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '退租数量必须为正整数' });
    }
    if (return_quantity > currentQty) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: `退租数量不能超过当前在租数量(${currentQty})` });
    }

    // 生成退租单号
    const return_no = generateReturnNo();

    // 金额字段校验
    if (deposit_refund !== undefined && parseFloat(deposit_refund) < 0) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '退还押金不能为负数' });
    }
    if (deduction_amount !== undefined && parseFloat(deduction_amount) < 0) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '扣款金额不能为负数' });
    }

    // 计算实际退款 = 退还押金 + 租金结算 - 扣款
    const actualRefund = (parseFloat(deposit_refund) || 0) + (parseFloat(rent_settlement) || 0) - (parseFloat(deduction_amount) || 0);

    // 创建退租记录（带重试机制，防止单号冲突）
    let rentalReturn;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const currentReturnNo = attempt === 0 ? return_no : generateReturnNo();
        rentalReturn = await RentalReturn.create({
          return_no: currentReturnNo,
          order_id: orderId,
          customer_id: order.customer_id,
          return_quantity,
          return_date: return_date || new Date(),
          return_reason,
          device_condition: device_condition || 'good',
          deposit_refund: deposit_refund || 0,
          rent_settlement: rent_settlement || 0,
          deduction_amount: deduction_amount || 0,
          deduction_reason,
          actual_refund: actualRefund,
          operator: operator || req.user?.username || 'system',
          remark
        }, { transaction: t });
        break;
      } catch (e) {
        if (e.name === 'SequelizeUniqueConstraintError' && attempt < 2) {
          continue;
        }
        throw e;
      }
    }

    // 更新订单数量
    const newReturnedQty = (order.returned_quantity || 0) + return_quantity;
    const newCurrentQty = currentQty - return_quantity;
    const originalQty = order.original_quantity || order.quantity;

    const updateData = {
      returned_quantity: newReturnedQty,
      current_quantity: newCurrentQty
    };

    // 如果原始数量未设置，设置它
    if (order.original_quantity === null) {
      updateData.original_quantity = order.quantity;
    }

    // 如果全部退完，更新订单状态
    if (newCurrentQty === 0) {
      updateData.status = 'returned';
      updateData.actual_return_date = return_date || new Date();
    }

    await order.update(updateData, { transaction: t });

    // 恢复库存
    if (order.model && return_quantity > 0) {
      const product = await Product.findOne({
        where: { product_code: order.model },
        include: [{ model: ProductsInventory, as: 'inventory' }],
        order: [['id', 'DESC']],
        transaction: t
      });

      if (product && product.inventory) {
        const updateField = order.rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
        const currentFieldValue = product.inventory[updateField] || 0;
        if (currentFieldValue >= return_quantity) {
          await product.inventory.decrement(updateField, { by: return_quantity, transaction: t });
        } else if (currentFieldValue > 0) {
          // 部分恢复：只减到0
          await product.inventory.decrement(updateField, { by: currentFieldValue, transaction: t });
          console.warn(`[退租警告] 订单${order.order_no} 库存数据不一致，${updateField}=${currentFieldValue}，退租数量=${return_quantity}，仅恢复${currentFieldValue}`);
        } else {
          console.warn(`[退租警告] 订单${order.order_no} 库存${updateField}=0，跳过库存恢复`);
        }
      }
    }

    // 释放关联设备（按退租数量释放）
    const rentedDevices = await Device.findAll({
      where: { order_id: orderId, status: 'rented' },
      limit: return_quantity,
      order: [['id', 'ASC']],
      transaction: t
    });

    if (rentedDevices.length > 0) {
      const deviceIds = rentedDevices.map(d => d.id);
      await Device.update(
        { status: 'in_stock', customer_id: null, order_id: null },
        { where: { id: deviceIds }, transaction: t }
      );
    }

    await t.commit();
    res.json({
      code: 200,
      message: newCurrentQty === 0 ? '退租成功，订单已完结' : `退租成功，剩余在租${newCurrentQty}台`,
      data: rentalReturn
    });
  } catch (error) {
    await t.rollback();
    console.error('部分退租失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 获取退租记录列表
exports.getReturns = async (req, res) => {
  try {
    const { customer_name, return_no, start_date, end_date } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 10));
    const where = {};

    if (return_no) {
      where.return_no = { [Op.like]: `%${return_no}%` };
    }

    if (start_date && end_date) {
      where.return_date = { [Op.between]: [start_date, end_date] };
    } else if (start_date) {
      where.return_date = { [Op.gte]: start_date };
    } else if (end_date) {
      where.return_date = { [Op.lte]: end_date };
    }

    const include = [
      {
        model: RentalOrder,
        as: 'order',
        attributes: ['id', 'order_no', 'model', 'quantity', 'original_quantity', 'current_quantity']
      },
      {
        model: Customer,
        as: 'customer',
        attributes: ['id', 'customer_name', 'contact_person', 'phone']
      }
    ];

    if (customer_name) {
      include[1].where = {
        customer_name: { [Op.like]: `%${customer_name}%` }
      };
    }

    const { count, rows } = await RentalReturn.findAndCountAll({
      where,
      include,
      order: [['created_at', 'DESC']],
      limit: pageSize,
      offset: (page - 1) * pageSize
    });

    const list = rows.map(row => ({
      ...row.toJSON(),
      customer_name: row.customer?.customer_name || '',
      order_no: row.order?.order_no || ''
    }));

    res.json({ code: 200, message: 'success', data: { list, total: count } });
  } catch (error) {
    console.error('获取退租记录列表失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 获取单条退租记录
exports.getReturnById = async (req, res) => {
  try {
    const rentalReturn = await RentalReturn.findByPk(req.params.id, {
      include: [
        {
          model: RentalOrder,
          as: 'order',
          attributes: ['id', 'order_no', 'model', 'quantity', 'original_quantity', 'current_quantity', 'rental_type']
        },
        {
          model: Customer,
          as: 'customer',
          attributes: ['id', 'customer_name', 'contact_person', 'phone']
        }
      ]
    });

    if (!rentalReturn) {
      return res.status(404).json({ code: 404, message: '退租记录不存在' });
    }

    res.json({ code: 200, message: 'success', data: rentalReturn });
  } catch (error) {
    console.error('获取退租记录失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 获取某订单的退租记录
exports.getReturnsByOrderId = async (req, res) => {
  try {
    const orderId = req.params.id;
    const returns = await RentalReturn.findAll({
      where: { order_id: orderId },
      include: [
        {
          model: Customer,
          as: 'customer',
          attributes: ['id', 'customer_name']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json({ code: 200, message: 'success', data: returns });
  } catch (error) {
    console.error('获取订单退租记录失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 编辑退租记录
exports.updateReturn = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const rentalReturn = await RentalReturn.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!rentalReturn) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '退租记录不存在' });
    }

    const {
      return_quantity, return_date, return_reason, device_condition,
      deposit_refund, rent_settlement, deduction_amount, deduction_reason,
      actual_refund, remark
    } = req.body;

    const oldQuantity = rentalReturn.return_quantity;
    const newQuantity = return_quantity !== undefined ? parseInt(return_quantity) : oldQuantity;
    const quantityDiff = newQuantity - oldQuantity;

    // 如果修改了退租数量，需要同步更新订单和库存
    if (quantityDiff !== 0) {
      const order = await RentalOrder.findByPk(rentalReturn.order_id, { transaction: t, lock: t.LOCK.UPDATE });
      if (!order) {
        await t.rollback();
        return res.status(404).json({ code: 404, message: '关联订单不存在' });
      }

      const newCurrentQty = (order.current_quantity !== null ? order.current_quantity : order.quantity) - quantityDiff;
      if (newCurrentQty < 0) {
        await t.rollback();
        return res.status(400).json({ code: 400, message: '修改后在租数量不能小于0' });
      }

      const newReturnedQty = (order.returned_quantity || 0) + quantityDiff;
      const orderUpdate = { returned_quantity: newReturnedQty, current_quantity: newCurrentQty };

      if (newCurrentQty === 0) {
        orderUpdate.status = 'returned';
        orderUpdate.actual_return_date = return_date || rentalReturn.return_date || new Date();
      } else if (newCurrentQty > 0 && order.status === 'returned') {
        orderUpdate.status = 'active';
        orderUpdate.actual_return_date = null;
      }

      await order.update(orderUpdate, { transaction: t });

      // 同步更新库存
      if (order.model) {
        const product = await Product.findOne({
          where: { product_code: order.model },
          include: [{ model: ProductsInventory, as: 'inventory' }],
          order: [['id', 'DESC']],
          transaction: t
        });
        if (product && product.inventory) {
          const field = order.rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
          if (quantityDiff > 0) {
            // 退租数量增加，库存中租赁数减少
            const currentVal = product.inventory[field] || 0;
            const decrementBy = Math.min(quantityDiff, currentVal);
            if (decrementBy > 0) {
              await product.inventory.decrement(field, { by: decrementBy, transaction: t });
            }
          } else {
            // 退租数量减少，库存中租赁数增加
            await product.inventory.increment(field, { by: Math.abs(quantityDiff), transaction: t });
          }
        }
      }

      // 同步设备状态
      if (quantityDiff > 0) {
        // 退租数量增加 → 多释放设备
        const devicesToRelease = await Device.findAll({
          where: { order_id: rentalReturn.order_id, status: 'rented' },
          limit: quantityDiff,
          order: [['id', 'ASC']],
          transaction: t
        });
        if (devicesToRelease.length > 0) {
          await Device.update(
            { status: 'in_stock', customer_id: null, order_id: null },
            { where: { id: devicesToRelease.map(d => d.id) }, transaction: t }
          );
        }
      } else if (quantityDiff < 0) {
        // 退租数量减少 → 重新占用设备
        const devicesToReclaim = await Device.findAll({
          where: { status: 'in_stock', product_id: order.product_id || null },
          limit: Math.abs(quantityDiff),
          order: [['id', 'ASC']],
          transaction: t
        });
        if (devicesToReclaim.length > 0) {
          await Device.update(
            { status: 'rented', customer_id: order.customer_id, order_id: order.id },
            { where: { id: devicesToReclaim.map(d => d.id) }, transaction: t }
          );
        }
      }
    }

    // 计算实际退款
    const finalDeposit = deposit_refund !== undefined ? parseFloat(deposit_refund) : parseFloat(rentalReturn.deposit_refund) || 0;
    const finalSettlement = rent_settlement !== undefined ? parseFloat(rent_settlement) : parseFloat(rentalReturn.rent_settlement) || 0;
    const finalDeduction = deduction_amount !== undefined ? parseFloat(deduction_amount) : parseFloat(rentalReturn.deduction_amount) || 0;
    const computedRefund = finalDeposit + finalSettlement - finalDeduction;

    const updateData = {};
    if (return_quantity !== undefined) updateData.return_quantity = newQuantity;
    if (return_date !== undefined) updateData.return_date = return_date;
    if (return_reason !== undefined) updateData.return_reason = return_reason;
    if (device_condition !== undefined) updateData.device_condition = device_condition;
    if (deposit_refund !== undefined) updateData.deposit_refund = deposit_refund;
    if (rent_settlement !== undefined) updateData.rent_settlement = rent_settlement;
    if (deduction_amount !== undefined) updateData.deduction_amount = deduction_amount;
    if (deduction_reason !== undefined) updateData.deduction_reason = deduction_reason;
    if (remark !== undefined) updateData.remark = remark;
    updateData.actual_refund = computedRefund;

    await rentalReturn.update(updateData, { transaction: t });

    await t.commit();
    res.json({ code: 200, message: '更新成功', data: rentalReturn });
  } catch (error) {
    await t.rollback();
    console.error('更新退租记录失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 删除退租记录
exports.deleteReturn = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const rentalReturn = await RentalReturn.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!rentalReturn) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '退租记录不存在' });
    }

    const returnQty = rentalReturn.return_quantity;

    // 回滚关联订单的数量
    const order = await RentalOrder.findByPk(rentalReturn.order_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (order) {
      const newReturnedQty = Math.max(0, (order.returned_quantity || 0) - returnQty);
      const newCurrentQty = (order.current_quantity !== null ? order.current_quantity : order.quantity) + returnQty;
      const orderUpdate = { returned_quantity: newReturnedQty, current_quantity: newCurrentQty };

      if (order.status === 'returned') {
        orderUpdate.status = 'active';
        orderUpdate.actual_return_date = null;
      }

      await order.update(orderUpdate, { transaction: t });

      // 回滚库存：把退租恢复的库存再加回去
      if (order.model && returnQty > 0) {
        const product = await Product.findOne({
          where: { product_code: order.model },
          include: [{ model: ProductsInventory, as: 'inventory' }],
          order: [['id', 'DESC']],
          transaction: t
        });
        if (product && product.inventory) {
          const field = order.rental_type === 'short_term' ? 'short_rent_qty' : 'long_rent_qty';
          await product.inventory.increment(field, { by: returnQty, transaction: t });
        }
      }
      // 回滚设备状态：把已释放的设备重新标记为 rented
      if (returnQty > 0) {
        const devicesToReclaim = await Device.findAll({
          where: { status: 'in_stock', product_id: order.product_id || null },
          limit: returnQty,
          order: [['id', 'ASC']],
          transaction: t
        });
        if (devicesToReclaim.length > 0) {
          await Device.update(
            { status: 'rented', customer_id: order.customer_id, order_id: order.id },
            { where: { id: devicesToReclaim.map(d => d.id) }, transaction: t }
          );
        }
      }
    }

    // 删除退租记录
    await rentalReturn.destroy({ transaction: t });

    await t.commit();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    await t.rollback();
    console.error('删除退租记录失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};

// 获取退租统计数据
exports.getStatistics = async (req, res) => {
  try {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];

    // 今日退租数量
    const todayReturns = await RentalReturn.findAll({
      where: { return_date: todayStr },
      attributes: [[sequelize.fn('SUM', sequelize.col('return_quantity')), 'total_qty']]
    });
    const todayReturnCount = parseInt(todayReturns[0]?.dataValues?.total_qty) || 0;

    // 本月退租数量
    const monthReturns = await RentalReturn.findAll({
      where: {
        return_date: { [Op.gte]: monthStart }
      },
      attributes: [[sequelize.fn('SUM', sequelize.col('return_quantity')), 'total_qty']]
    });
    const monthReturnCount = parseInt(monthReturns[0]?.dataValues?.total_qty) || 0;

    // 本月退还押金总额
    const monthRefunds = await RentalReturn.findAll({
      where: {
        return_date: { [Op.gte]: monthStart }
      },
      attributes: [[sequelize.fn('SUM', sequelize.col('deposit_refund')), 'total_refund']]
    });
    const monthReturnAmount = parseFloat(monthRefunds[0]?.dataValues?.total_refund) || 0;

    // 今日退还押金
    const todayRefunds = await RentalReturn.findAll({
      where: { return_date: todayStr },
      attributes: [[sequelize.fn('SUM', sequelize.col('deposit_refund')), 'total_refund']]
    });
    const todayReturnAmount = parseFloat(todayRefunds[0]?.dataValues?.total_refund) || 0;

    res.json({
      code: 200,
      message: 'success',
      data: {
        today_return_count: todayReturnCount,
        today_return_amount: todayReturnAmount,
        month_return_count: monthReturnCount,
        month_return_amount: monthReturnAmount
      }
    });
  } catch (error) {
    console.error('获取退租统计失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试' });
  }
};
