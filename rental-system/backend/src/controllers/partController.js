const { Part, PartsInventory } = require('../models/Part');
const { PartSale, Customer, PartScrap } = require('../models');
const InventoryService = require('../services/inventoryService');
const sequelize = require('../config/sequelize');
const { Op } = require('sequelize');

// 配件入库
exports.createPart = async (req, res) => {
  try {
    const data = req.body;

    // 计算金额（包含所有费用）
    const amount = (parseFloat(data.inbound_qty) || 0) * (parseFloat(data.unit_price) || 0) +
                   (parseFloat(data.shipping_fee) || 0) +
                   (parseFloat(data.handling_fee) || 0) +
                   (parseFloat(data.other_fee) || 0);

    data.amount = amount;
    data.inbound_date = data.inbound_date || new Date();
    // 统一将配件类型转换为大写
    if (data.part_type) {
      data.part_type = data.part_type.toUpperCase();
    }

    const part = await Part.create(data);

    // 更新库存汇总
    let inventory = await PartsInventory.findOne({ where: { part_name: data.part_name } });

    if (inventory) {
      const newInitialQty = inventory.initial_qty + (parseFloat(data.initial_qty) || 0);
      const newInboundQty = inventory.inbound_qty + (parseFloat(data.inbound_qty) || 0);
      const newTotalAmount = parseFloat(inventory.total_amount) + amount;

      // 查询该配件的所有入库记录，重新计算加权平均单价（包含运费、手续费、其他费用）
      const allParts = await Part.findAll({ where: { part_name: data.part_name } });
      let totalProductValue = 0;
      let totalInboundQty = 0;

      allParts.forEach(p => {
        const qty = parseFloat(p.inbound_qty) || 0;
        const price = parseFloat(p.unit_price) || 0;
        const shipping = parseFloat(p.shipping_fee) || 0;
        const handling = parseFloat(p.handling_fee) || 0;
        const other = parseFloat(p.other_fee) || 0;
        // 包含所有费用
        totalProductValue += (qty * price) + shipping + handling + other;
        totalInboundQty += qty;
      });

      await inventory.update({
        part_type: data.part_type || inventory.part_type,
        initial_qty: newInitialQty,
        inbound_qty: newInboundQty,
        total_amount: newTotalAmount,
        unit_price: parseFloat(data.unit_price) || 0,
        avg_price: totalInboundQty > 0 ? parseFloat((totalProductValue / totalInboundQty).toFixed(2)) : 0
      });
    } else {
      const inboundQty = parseFloat(data.inbound_qty) || 0;
      const shipping = parseFloat(data.shipping_fee) || 0;
      const handling = parseFloat(data.handling_fee) || 0;
      const other = parseFloat(data.other_fee) || 0;
      // 包含所有费用
      const totalValue = (inboundQty * (parseFloat(data.unit_price) || 0)) + shipping + handling + other;

      await PartsInventory.create({
        part_name: data.part_name,
        part_type: data.part_type,
        initial_qty: parseFloat(data.initial_qty) || 0,
        inbound_qty: inboundQty,
        total_amount: amount,
        unit_price: parseFloat(data.unit_price) || 0,
        avg_price: inboundQty > 0 ? parseFloat((totalValue / inboundQty).toFixed(2)) : 0
      });
    }

    res.json({ code: 200, message: '入库成功', data: part });
  } catch (error) {
    console.error('Create part error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取配件入库列表
exports.getParts = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, part_name, part_type, supplier } = req.query;
    
    const where = {};
    if (part_name) where.part_name = { [Op.like]: `%${part_name}%` };
    if (part_type) where.part_type = part_type;
    if (supplier) where.supplier = { [Op.like]: `%${supplier}%` };

    const { count, rows } = await Part.findAndCountAll({
      where,
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['inbound_date', 'DESC']]
    });

    res.json({
      code: 200,
      message: 'success',
      data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('Get parts error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取配件库存列表
exports.getPartsInventory = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, part_name, part_type } = req.query;
    
    const where = {};
    if (part_name) where.part_name = { [Op.like]: `%${part_name}%` };
    if (part_type) where.part_type = part_type;

    const { count, rows } = await PartsInventory.findAndCountAll({
      where,
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['updated_at', 'DESC']]
    });

    // 计算库存余量并添加预警标志
    const list = rows.map(item => {
      const stockQty = item.stock_qty;
      return {
        ...item.toJSON(),
        stock_qty: stockQty,
        is_warning: stockQty <= item.warning_threshold
      };
    });

    res.json({
      code: 200,
      message: 'success',
      data: { list, total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('Get parts inventory error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新配件
exports.updatePart = async (req, res) => {
  try {
    const { id } = req.params;
    const part = await Part.findByPk(id);
    
    if (!part) {
      return res.status(404).json({ code: 404, message: '配件不存在' });
    }

    await part.update(req.body);
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('Update part error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除配件
exports.deletePart = async (req, res) => {
  try {
    const { id } = req.params;
    const part = await Part.findByPk(id);

    if (!part) {
      return res.status(404).json({ code: 404, message: '配件不存在' });
    }

    const partName = part.part_name;
    await part.destroy();

    // 删除后重新计算该配件的库存汇总
    const remainingParts = await Part.findAll({
      where: { part_name: partName }
    });

    if (remainingParts.length > 0) {
      // 还有其他入库记录，重新计算汇总
      let totalInitialQty = 0;
      let totalInboundQty = 0;
      let totalAmount = 0;
      let totalProductValue = 0;
      let lastUnitPrice = 0;

      remainingParts.forEach(p => {
        totalInitialQty += parseFloat(p.initial_qty) || 0;
        const inboundQty = parseFloat(p.inbound_qty) || 0;
        totalInboundQty += inboundQty;
        totalAmount += parseFloat(p.amount) || 0;
        const shipping = parseFloat(p.shipping_fee) || 0;
        const handling = parseFloat(p.handling_fee) || 0;
        const other = parseFloat(p.other_fee) || 0;
        // 包含所有费用
        totalProductValue += (inboundQty * (parseFloat(p.unit_price) || 0)) + shipping + handling + other;
        if (p.unit_price) {
          lastUnitPrice = parseFloat(p.unit_price);
        }
      });

      const inventory = await PartsInventory.findOne({ where: { part_name: partName } });
      if (inventory) {
        await inventory.update({
          initial_qty: totalInitialQty,
          inbound_qty: totalInboundQty,
          total_amount: totalAmount,
          unit_price: lastUnitPrice,
          avg_price: totalInboundQty > 0 ? parseFloat((totalProductValue / totalInboundQty).toFixed(2)) : 0
        });
      }
    } else {
      // 没有其他入库记录了，删除库存汇总
      await PartsInventory.destroy({
        where: { part_name: partName }
      });
    }

    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('Delete part error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// ==================== 配件零售相关接口 ====================

/**
 * 生成零售单号
 * 格式：LS + 年月日 + 3位序号
 */
async function generateSaleNo() {
  const today = new Date();
  const dateStr = today.getFullYear().toString() +
    (today.getMonth() + 1).toString().padStart(2, '0') +
    today.getDate().toString().padStart(2, '0');

  // 查询今天已有的零售单数量（使用日期字符串比较，避免时区问题）
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  const count = await PartSale.count({
    where: {
      sale_no: { [Op.like]: `LS${dateStr}%` }
    }
  });

  const serial = (count + 1).toString().padStart(3, '0');
  return `LS${dateStr}${serial}`;
}

// 获取配件零售列表
exports.getPartSales = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, part_name, part_type, customer_name, startDate, endDate } = req.query;

    const where = {};
    if (part_name) where.part_name = { [Op.like]: `%${part_name}%` };
    if (part_type) where.part_type = part_type;
    if (customer_name) where.customer_name = { [Op.like]: `%${customer_name}%` };
    if (startDate && endDate) {
      where.sale_date = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const { count, rows } = await PartSale.findAndCountAll({
      where,
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['sale_date', 'DESC']],
      include: [{ model: Customer, as: 'customer', attributes: ['id', 'customer_name'] }]
    });

    res.json({
      code: 200,
      message: 'success',
      data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('Get part sales error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建配件零售订单
exports.createPartSale = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const data = req.body;

    // 生成零售单号
    const saleNo = await generateSaleNo();

    // 获取配件信息用于验证和计算
    const inventory = await PartsInventory.findOne({
      where: { part_name: data.part_name },
      transaction
    });

    if (!inventory) {
      await transaction.rollback();
      return res.status(400).json({ code: 400, message: `配件 "${data.part_name}" 不存在` });
    }

    // 更新零售库存
    const stockResult = await InventoryService.increaseSoldQty(
      data.part_name,
      data.quantity,
      transaction
    );

    if (!stockResult.success) {
      await transaction.rollback();
      return res.status(400).json({ code: 400, message: stockResult.message });
    }

    // 计算利润
    const totalAmount = parseFloat(data.quantity) * parseFloat(data.unit_price);
    const costPrice = stockResult.costPrice || 0;
    const profit = totalAmount - (costPrice * parseFloat(data.quantity));

    // 创建零售记录
    const partSale = await PartSale.create({
      sale_no: saleNo,
      sale_date: new Date(),
      part_name: data.part_name,
      part_type: inventory.part_type,
      quantity: data.quantity,
      unit_price: data.unit_price,
      total_amount: totalAmount,
      stock_before: stockResult.stockBefore,
      stock_after: stockResult.stockAfter,
      customer_id: data.customer_id || null,
      customer_name: data.customer_name,
      payment_method: data.payment_method,
      handler: data.handler,
      cost_price: costPrice,
      profit: profit,
      remark: data.remark
    }, { transaction });

    await transaction.commit();
    res.json({ code: 200, message: '零售订单创建成功', data: partSale });
  } catch (error) {
    await transaction.rollback();
    console.error('Create part sale error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取可零售配件列表（库存 >= 1）
exports.getAvailablePartsForSale = async (req, res) => {
  try {
    const { part_name, part_type } = req.query;
    const where = {};

    if (part_name) where.part_name = { [Op.like]: `%${part_name}%` };
    if (part_type) where.part_type = part_type;

    const inventories = await PartsInventory.findAll({
      where,
      order: [['part_name', 'ASC']]
    });

    // 过滤出库存 >= 1 的配件
    const availableParts = inventories
      .filter(item => {
        const stockQty = item.initial_qty + item.inbound_qty - item.used_qty - item.sold_qty - item.scrap_qty;
        return stockQty >= 1;
      })
      .map(item => {
        const stockQty = item.initial_qty + item.inbound_qty - item.used_qty - item.sold_qty - item.scrap_qty;
        return {
          part_name: item.part_name,
          part_type: item.part_type,
          stock_qty: stockQty,
          avg_price: item.avg_price
        };
      });

    res.json({ code: 200, message: 'success', data: availableParts });
  } catch (error) {
    console.error('Get available parts for sale error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除配件零售订单（退货）
exports.deletePartSale = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const partSale = await PartSale.findByPk(id, { transaction });

    if (!partSale) {
      await transaction.rollback();
      return res.status(404).json({ code: 404, message: '零售订单不存在' });
    }

    // 恢复库存
    const restoreResult = await InventoryService.decreaseSoldQty(
      partSale.part_name,
      partSale.quantity,
      transaction
    );

    if (!restoreResult.success) {
      await transaction.rollback();
      return res.status(400).json({ code: 400, message: restoreResult.message });
    }

    // 删除零售记录
    await partSale.destroy({ transaction });

    await transaction.commit();
    res.json({ code: 200, message: '退货成功，库存已恢复' });
  } catch (error) {
    await transaction.rollback();
    console.error('Delete part sale error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// ==================== 配件报废相关接口 ====================

/**
 * 生成报废单号
 * 格式：BF + 年月日 + 3位序号
 */
async function generateScrapNo() {
  const today = new Date();
  const dateStr = today.getFullYear().toString() +
    (today.getMonth() + 1).toString().padStart(2, '0') +
    today.getDate().toString().padStart(2, '0');

  // 查询今天已有的报废单数量
  const count = await PartScrap.count({
    where: {
      scrap_no: { [Op.like]: `BF${dateStr}%` }
    }
  });

  const serial = (count + 1).toString().padStart(3, '0');
  return `BF${dateStr}${serial}`;
}

// 获取配件报废列表
exports.getPartScraps = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, part_name, part_type, startDate, endDate } = req.query;

    const where = {};
    if (part_name) where.part_name = { [Op.like]: `%${part_name}%` };
    if (part_type) where.part_type = part_type;
    if (startDate && endDate) {
      where.scrap_date = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const { count, rows } = await PartScrap.findAndCountAll({
      where,
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['scrap_date', 'DESC']]
    });

    res.json({
      code: 200,
      message: 'success',
      data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('Get part scraps error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取可报废配件列表（库存 >= 1）
exports.getAvailablePartsForScrap = async (req, res) => {
  try {
    const { part_name, part_type } = req.query;
    const where = {};

    if (part_name) where.part_name = { [Op.like]: `%${part_name}%` };
    if (part_type) where.part_type = part_type;

    const inventories = await PartsInventory.findAll({
      where,
      order: [['part_name', 'ASC']]
    });

    // 过滤出库存 >= 1 的配件
    const availableParts = inventories
      .filter(item => {
        const stockQty = item.initial_qty + item.inbound_qty - item.used_qty - item.sold_qty - item.scrap_qty;
        return stockQty >= 1;
      })
      .map(item => {
        const stockQty = item.initial_qty + item.inbound_qty - item.used_qty - item.sold_qty - item.scrap_qty;
        return {
          part_name: item.part_name,
          part_type: item.part_type,
          stock_qty: stockQty
        };
      });

    res.json({ code: 200, message: 'success', data: availableParts });
  } catch (error) {
    console.error('Get available parts for scrap error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建配件报废记录
exports.createPartScrap = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const data = req.body;

    // 生成报废单号
    const scrapNo = await generateScrapNo();

    // 获取配件信息
    const inventory = await PartsInventory.findOne({
      where: { part_name: data.part_name },
      transaction
    });

    if (!inventory) {
      await transaction.rollback();
      return res.status(400).json({ code: 400, message: `配件 "${data.part_name}" 不存在` });
    }

    // 验证报废数量
    if (data.quantity <= 0) {
      await transaction.rollback();
      return res.status(400).json({ code: 400, message: '报废数量必须大于0' });
    }

    // 更新报废库存
    const stockResult = await InventoryService.increaseScrapQty(
      data.part_name,
      data.quantity,
      transaction
    );

    if (!stockResult.success) {
      await transaction.rollback();
      return res.status(400).json({ code: 400, message: stockResult.message });
    }

    // 创建报废记录
    const partScrap = await PartScrap.create({
      scrap_no: scrapNo,
      scrap_date: new Date(),
      part_name: data.part_name,
      part_type: inventory.part_type,
      quantity: data.quantity,
      stock_before: stockResult.stockBefore,
      stock_after: stockResult.stockAfter,
      handler: data.handler,
      reason: data.reason,
      remark: data.remark
    }, { transaction });

    await transaction.commit();
    res.json({ code: 200, message: '报废记录创建成功', data: partScrap });
  } catch (error) {
    await transaction.rollback();
    console.error('Create part scrap error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除配件报废记录（取消报废）
exports.deletePartScrap = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const partScrap = await PartScrap.findByPk(id, { transaction });

    if (!partScrap) {
      await transaction.rollback();
      return res.status(404).json({ code: 404, message: '报废记录不存在' });
    }

    // 恢复库存
    const restoreResult = await InventoryService.decreaseScrapQty(
      partScrap.part_name,
      partScrap.quantity,
      transaction
    );

    if (!restoreResult.success) {
      await transaction.rollback();
      return res.status(400).json({ code: 400, message: restoreResult.message });
    }

    // 删除报废记录
    await partScrap.destroy({ transaction });

    await transaction.commit();
    res.json({ code: 200, message: '取消报废成功，库存已恢复' });
  } catch (error) {
    await transaction.rollback();
    console.error('Delete part scrap error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};
