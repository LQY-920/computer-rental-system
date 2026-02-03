const PartType = require('../models/PartType');
const { Op } = require('sequelize');

// 获取所有配件类型
exports.getPartTypes = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, type_name } = req.query;
    
    const where = {};
    if (type_name) where.type_name = { [Op.like]: `%${type_name}%` };

    const { count, rows } = await PartType.findAndCountAll({
      where,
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
    console.error('Get part types error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取所有配件类型（不分页）
exports.getAllPartTypes = async (req, res) => {
  try {
    const rows = await PartType.findAll({ order: [['type_name', 'ASC']] });
    res.json({ code: 200, message: 'success', data: rows });
  } catch (error) {
    console.error('Get all part types error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建配件类型
exports.createPartType = async (req, res) => {
  try {
    const { type_name } = req.body;
    
    if (!type_name) {
      return res.status(400).json({ code: 400, message: '类型名称不能为空' });
    }

    const existing = await PartType.findOne({ where: { type_name } });
    if (existing) {
      return res.status(400).json({ code: 400, message: '该类型名称已存在' });
    }

    const partType = await PartType.create({ type_name });
    res.json({ code: 200, message: '创建成功', data: partType });
  } catch (error) {
    console.error('Create part type error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新配件类型
exports.updatePartType = async (req, res) => {
  try {
    const { id } = req.params;
    const { type_name } = req.body;
    
    const partType = await PartType.findByPk(id);
    if (!partType) {
      return res.status(404).json({ code: 404, message: '配件类型不存在' });
    }

    if (type_name && type_name !== partType.type_name) {
      const existing = await PartType.findOne({ where: { type_name } });
      if (existing) {
        return res.status(400).json({ code: 400, message: '该类型名称已存在' });
      }
    }

    await partType.update({ type_name });
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('Update part type error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除配件类型
exports.deletePartType = async (req, res) => {
  try {
    const { id } = req.params;
    const partType = await PartType.findByPk(id);
    
    if (!partType) {
      return res.status(404).json({ code: 404, message: '配件类型不存在' });
    }

    await partType.destroy();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('Delete part type error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

