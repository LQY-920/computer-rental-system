const Customer = require('../models/Customer');
const { Op } = require('sequelize');

// 获取客户列表
exports.getCustomers = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, customer_name, customer_type, status, rental_type, contact_person } = req.query;

    const where = {};
    if (customer_name) where.customer_name = { [Op.like]: `%${customer_name}%` };
    if (contact_person) where.contact_person = { [Op.like]: `%${contact_person}%` };
    if (customer_type) where.customer_type = customer_type;
    if (status) where.status = status;
    if (rental_type) where.rental_type = rental_type;

    const { count, rows } = await Customer.findAndCountAll({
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
    console.error('Get customers error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取单个客户
exports.getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);

    if (!customer) {
      return res.status(404).json({ code: 404, message: '客户不存在' });
    }

    res.json({ code: 200, message: 'success', data: customer });
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建客户
exports.createCustomer = async (req, res) => {
  try {
    const data = req.body;

    if (!data.customer_name) {
      return res.status(400).json({ code: 400, message: '客户名称不能为空' });
    }

    const customer = await Customer.create(data);
    res.json({ code: 200, message: '创建成功', data: customer });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新客户
exports.updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const customer = await Customer.findByPk(id);
    
    if (!customer) {
      return res.status(404).json({ code: 404, message: '客户不存在' });
    }

    await customer.update(req.body);
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除客户
exports.deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const customer = await Customer.findByPk(id);
    
    if (!customer) {
      return res.status(404).json({ code: 404, message: '客户不存在' });
    }

    await customer.destroy();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取所有客户（下拉选择用）
exports.getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.findAll({
      where: { status: 'active' },
      attributes: ['id', 'customer_name', 'short_name', 'contact_person', 'phone', 'address'],
      order: [['customer_name', 'ASC']]
    });

    res.json({ code: 200, message: 'success', data: customers });
  } catch (error) {
    console.error('Get all customers error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

