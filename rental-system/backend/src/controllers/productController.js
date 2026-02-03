const { Product, ProductsInventory } = require('../models/Product');
const { Op } = require('sequelize');
const sequelize = require('../config/sequelize');

// 创建成品/入库
exports.createProduct = async (req, res) => {
  try {
    const data = req.body;
    
    // 计算总金额
    const totalAmount = (parseFloat(data.inbound_qty) || 0) * (parseFloat(data.unit_price) || 0) +
                        (parseFloat(data.shipping_fee) || 0) +
                        (parseFloat(data.handling_fee) || 0) +
                        (parseFloat(data.other_fee) || 0);
    
    data.total_amount = totalAmount;
    data.inbound_date = data.inbound_date || new Date();

    const product = await Product.create(data);

    // 创建库存记录
    const totalQty = (parseFloat(data.initial_qty) || 0) + (parseFloat(data.inbound_qty) || 0);
    await ProductsInventory.create({
      product_id: product.id,
      initial_qty: parseFloat(data.initial_qty) || 0,
      inbound_qty: parseFloat(data.inbound_qty) || 0,
      amount: totalAmount,
      avg_price: totalQty > 0 ? totalAmount / totalQty : 0
    });

    res.json({ code: 200, message: '创建成功', data: product });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取成品列表
exports.getProducts = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, product_code, product_type } = req.query;
    
    const where = {};
    if (product_code) where.product_code = { [Op.like]: `%${product_code}%` };
    if (product_type) where.product_type = product_type;

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [{ model: ProductsInventory, as: 'inventory' }],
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
    console.error('Get products error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取成品库存
exports.getProductsInventory = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, product_code } = req.query;
    
    const where = {};
    if (product_code) where['$Product.product_code$'] = { [Op.like]: `%${product_code}%` };

    const { count, rows } = await ProductsInventory.findAndCountAll({
      include: [{
        model: Product,
        attributes: ['product_code', 'config', 'product_type']
      }],
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['updated_at', 'DESC']]
    });

    const list = rows.map(item => ({
      ...item.toJSON(),
      stock_qty: item.stock_qty
    }));

    res.json({
      code: 200,
      message: 'success',
      data: { list, total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('Get products inventory error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取单个成品
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: ProductsInventory, as: 'inventory' }]
    });

    if (!product) {
      return res.status(404).json({ code: 404, message: '成品不存在' });
    }

    res.json({ code: 200, message: 'success', data: product });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 根据型号查询最后一次入库记录
exports.getLastInboundByCode = async (req, res) => {
  try {
    const { code } = req.params;

    const lastProduct = await Product.findOne({
      where: { product_code: code },
      order: [['created_at', 'DESC']]
    });

    if (!lastProduct) {
      return res.json({ code: 200, message: 'success', data: null });
    }

    res.json({ code: 200, message: 'success', data: lastProduct });
  } catch (error) {
    console.error('Get last inbound by code error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新成品
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);
    
    if (!product) {
      return res.status(404).json({ code: 404, message: '成品不存在' });
    }

    await product.update(req.body);
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除成品
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);

    if (!product) {
      return res.status(404).json({ code: 404, message: '成品不存在' });
    }

    await ProductsInventory.destroy({ where: { product_id: id } });
    await product.destroy();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取所有型号列表（去重）
exports.getAllProductCodes = async (req, res) => {
  try {
    // 使用DISTINCT获取所有不重复的型号
    const products = await Product.findAll({
      attributes: [[sequelize.fn('DISTINCT', sequelize.col('product_code')), 'product_code']],
      order: [['product_code', 'ASC']],
      raw: true
    });

    // 获取每个型号的最新配置
    const result = [];
    for (const p of products) {
      if (p.product_code) {
        const latest = await Product.findOne({
          where: { product_code: p.product_code },
          order: [['created_at', 'DESC']],
          attributes: ['product_code', 'config'],
          raw: true
        });
        if (latest) {
          result.push({
            product_code: latest.product_code,
            config: latest.config
          });
        }
      }
    }

    res.json({ code: 200, message: 'success', data: result });
  } catch (error) {
    console.error('Get all product codes error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

