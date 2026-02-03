const { Op } = require('sequelize');
const RentalStrategy = require('../models/RentalStrategy');

// 获取租金策略列表（分页）
exports.getStrategies = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, name, is_active } = req.query;
    const where = {};

    if (name) {
      where.name = { [Op.like]: `%${name}%` };
    }
    if (is_active !== undefined && is_active !== '') {
      where.is_active = is_active === 'true';
    }

    const { count, rows } = await RentalStrategy.findAndCountAll({
      where,
      order: [['sort_order', 'ASC'], ['created_at', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({ code: 200, message: 'success', data: { list: rows, total: count } });
  } catch (error) {
    console.error('获取租金策略列表失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 获取启用的租金策略
exports.getActiveStrategies = async (req, res) => {
  try {
    const strategies = await RentalStrategy.findAll({
      where: { is_active: true },
      order: [['sort_order', 'ASC']]
    });

    res.json({ code: 200, message: 'success', data: strategies });
  } catch (error) {
    console.error('获取启用的租金策略失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 创建租金策略
exports.createStrategy = async (req, res) => {
  try {
    const { name, total_days, billing_months, rental_months, description, is_active, sort_order } = req.body;

    if (!name) {
      return res.status(400).json({ code: 400, message: '请输入策略名称' });
    }
    if (!total_days) {
      return res.status(400).json({ code: 400, message: '请输入总天数' });
    }
    if (!billing_months) {
      return res.status(400).json({ code: 400, message: '请输入计费月数' });
    }

    const strategy = await RentalStrategy.create({
      name,
      total_days,
      billing_months,
      rental_months: rental_months || billing_months,
      description,
      is_system: false,
      is_active: is_active !== false,
      sort_order: sort_order || 0
    });

    res.json({ code: 200, message: '创建成功', data: strategy });
  } catch (error) {
    console.error('创建租金策略失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 更新租金策略
exports.updateStrategy = async (req, res) => {
  try {
    const strategy = await RentalStrategy.findByPk(req.params.id);
    if (!strategy) {
      return res.status(404).json({ code: 404, message: '策略不存在' });
    }

    const { name, total_days, billing_months, rental_months, description, is_active, sort_order } = req.body;

    // 系统预设策略只能修改排序和启用状态
    if (strategy.is_system) {
      await strategy.update({
        is_active,
        sort_order
      });
    } else {
      await strategy.update({
        name,
        total_days,
        billing_months,
        rental_months,
        description,
        is_active,
        sort_order
      });
    }

    res.json({ code: 200, message: '更新成功', data: strategy });
  } catch (error) {
    console.error('更新租金策略失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};

// 删除租金策略
exports.deleteStrategy = async (req, res) => {
  try {
    const strategy = await RentalStrategy.findByPk(req.params.id);
    if (!strategy) {
      return res.status(404).json({ code: 404, message: '策略不存在' });
    }

    if (strategy.is_system) {
      return res.status(400).json({ code: 400, message: '系统预设策略不可删除' });
    }

    await strategy.destroy();

    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('删除租金策略失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
};
