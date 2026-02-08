const User = require('../models/User');
const { Op } = require('sequelize');

// 获取用户列表
exports.getUsers = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, username, real_name, role, status } = req.query;
    
    const where = {};
    if (username) where.username = { [Op.like]: `%${username}%` };
    if (real_name) where.real_name = { [Op.like]: `%${real_name}%` };
    if (role) where.role = role;
    if (status) where.status = status;

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['created_at', 'DESC']]
    });

    res.json({
      code: 200,
      message: 'success',
      data: {
        list: rows,
        total: count,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取单个用户
exports.getUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    res.json({ code: 200, message: 'success', data: user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建用户
exports.createUser = async (req, res) => {
  try {
    const { username, password, real_name, phone, email, role } = req.body;

    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
    }

    const exists = await User.findOne({ where: { username } });
    if (exists) {
      return res.status(400).json({ code: 400, message: '用户名已存在' });
    }

    const user = await User.create({
      username,
      password,
      real_name,
      phone,
      email,
      role: role || 'salesman'
    });

    res.json({
      code: 200,
      message: '创建成功',
      data: {
        id: user.id,
        username: user.username,
        real_name: user.real_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新用户
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { real_name, phone, email, role, status } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    await user.update({ real_name, phone, email, role, status });

    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 启用/禁用用户
exports.toggleStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({ code: 400, message: 'status 必须为 active 或 inactive' });
    }

    if (req.user.id === parseInt(id)) {
      return res.status(400).json({ code: 400, message: '不能修改自己的状态' });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    await user.update({ status });
    res.json({ code: 200, message: status === 'active' ? '已启用' : '已禁用' });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除用户
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.id === parseInt(id)) {
      return res.status(400).json({ code: 400, message: '不能删除自己' });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    await user.destroy();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 重置密码
exports.resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    await user.update({ password: password || 'admin' });
    res.json({ code: 200, message: '密码重置成功' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

