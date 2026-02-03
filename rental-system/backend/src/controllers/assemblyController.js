const { Assembly, AssemblyPart } = require('../models/Assembly');
const { PartsInventory } = require('../models/Part');
const InventoryService = require('../services/inventoryService');
const sequelize = require('../config/sequelize');
const { Op } = require('sequelize');

// 获取装机列表
exports.getAssemblies = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, assembly_code } = req.query;

    const where = {};
    if (assembly_code) where.assembly_code = { [Op.like]: `%${assembly_code}%` };

    const { count, rows } = await Assembly.findAndCountAll({
      where,
      include: [{ model: AssemblyPart, as: 'parts' }],
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['created_at', 'DESC']]
    });

    res.json({
      code: 200,
      message: 'success',
      data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('Get assemblies error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取单个装机记录
exports.getAssembly = async (req, res) => {
  try {
    const assembly = await Assembly.findByPk(req.params.id, {
      include: [{ model: AssemblyPart, as: 'parts' }]
    });

    if (!assembly) {
      return res.status(404).json({ code: 404, message: '装机记录不存在' });
    }

    res.json({ code: 200, message: 'success', data: assembly });
  } catch (error) {
    console.error('Get assembly error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建装机记录
exports.createAssembly = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { parts = [], ...assemblyData } = req.body;

    if (!assemblyData.assembly_code) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '装机编码不能为空' });
    }

    // 检查库存是否充足
    if (parts.length > 0) {
      const partsToCheck = parts.map(p => ({ partName: p.part_name, quantity: p.quantity || 1 }));
      const checkResult = await InventoryService.checkInventory(partsToCheck);
      if (!checkResult.sufficient) {
        await t.rollback();
        return res.status(400).json({
          code: 400,
          message: '库存不足',
          errors: checkResult.errors
        });
      }
    }

    // 创建装机记录
    const assembly = await Assembly.create(assemblyData, { transaction: t });

    // 创建配件关联并扣减库存
    let totalCost = 0;
    for (const part of parts) {
      await AssemblyPart.create({
        assembly_id: assembly.id,
        part_name: part.part_name,
        part_type: part.part_type,
        quantity: part.quantity || 1,
        unit_price: part.unit_price || 0
      }, { transaction: t });

      // 扣减库存
      await InventoryService.increaseUsedQty(part.part_name, part.quantity || 1, t);
      totalCost += (part.unit_price || 0) * (part.quantity || 1);
    }

    // 更新总成本
    if (totalCost > 0) {
      await assembly.update({ total_cost: totalCost }, { transaction: t });
    }

    await t.commit();
    res.json({ code: 200, message: '创建成功', data: assembly });
  } catch (error) {
    await t.rollback();
    console.error('Create assembly error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ code: 400, message: '装机编码已存在' });
    }
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新装机记录
exports.updateAssembly = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { parts = [], ...assemblyData } = req.body;

    const assembly = await Assembly.findByPk(id, {
      include: [{ model: AssemblyPart, as: 'parts' }],
      transaction: t
    });

    if (!assembly) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '装机记录不存在' });
    }

    // 获取旧配件列表
    const oldParts = assembly.parts || [];

    // 恢复旧配件的库存
    for (const oldPart of oldParts) {
      await InventoryService.decreaseUsedQty(oldPart.part_name, oldPart.quantity, t);
    }

    // 删除旧的配件关联
    await AssemblyPart.destroy({ where: { assembly_id: id }, transaction: t });

    // 检查新配件库存
    if (parts.length > 0) {
      const partsToCheck = parts.map(p => ({ partName: p.part_name, quantity: p.quantity || 1 }));
      const checkResult = await InventoryService.checkInventory(partsToCheck);
      if (!checkResult.sufficient) {
        await t.rollback();
        return res.status(400).json({ code: 400, message: '库存不足', errors: checkResult.errors });
      }
    }

    // 创建新配件关联并扣减库存
    let totalCost = 0;
    for (const part of parts) {
      await AssemblyPart.create({
        assembly_id: id,
        part_name: part.part_name,
        part_type: part.part_type,
        quantity: part.quantity || 1,
        unit_price: part.unit_price || 0
      }, { transaction: t });

      await InventoryService.increaseUsedQty(part.part_name, part.quantity || 1, t);
      totalCost += (part.unit_price || 0) * (part.quantity || 1);
    }

    // 更新装机记录
    await assembly.update({ ...assemblyData, total_cost: totalCost }, { transaction: t });

    await t.commit();
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    await t.rollback();
    console.error('Update assembly error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除装机记录
exports.deleteAssembly = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const assembly = await Assembly.findByPk(id, {
      include: [{ model: AssemblyPart, as: 'parts' }],
      transaction: t
    });

    if (!assembly) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '装机记录不存在' });
    }

    // 恢复所有配件库存
    const parts = assembly.parts || [];
    for (const part of parts) {
      await InventoryService.decreaseUsedQty(part.part_name, part.quantity, t);
    }

    // 删除配件关联
    await AssemblyPart.destroy({ where: { assembly_id: id }, transaction: t });

    // 删除装机记录
    await assembly.destroy({ transaction: t });

    await t.commit();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    await t.rollback();
    console.error('Delete assembly error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 根据型号查询装机记录
exports.getAssemblyByCode = async (req, res) => {
  try {
    const { code } = req.params;

    const assembly = await Assembly.findOne({
      where: { assembly_code: code },
      include: [{ model: AssemblyPart, as: 'parts' }]
    });

    // 找不到记录时返回 null，不报错
    res.json({ code: 200, message: 'success', data: assembly || null });
  } catch (error) {
    console.error('Get assembly by code error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取可用配件库存列表（用于装机选择）
exports.getAvailableParts = async (req, res) => {
  try {
    const { part_type } = req.query;

    const where = {};
    if (part_type) where.part_type = part_type;

    const inventories = await PartsInventory.findAll({ where });

    // 计算每个配件的可用库存，并将 part_type 转换为大写
    const availableParts = inventories.map(inv => {
      const stockQty = inv.initial_qty + inv.inbound_qty - inv.used_qty - inv.sold_qty - inv.scrap_qty;
      return {
        id: inv.id,
        part_name: inv.part_name,
        part_type: inv.part_type ? inv.part_type.toUpperCase() : '',
        stock_qty: stockQty,
        avg_price: inv.avg_price
      };
    }).filter(p => p.stock_qty > 0);

    res.json({ code: 200, message: 'success', data: availableParts });
  } catch (error) {
    console.error('Get available parts error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

