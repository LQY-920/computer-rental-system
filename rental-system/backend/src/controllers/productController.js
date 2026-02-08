const { Product, ProductsInventory } = require('../models/Product');
const Device = require('../models/Device');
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
      where,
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
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id, { transaction: t });

    if (!product) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '成品不存在' });
    }

    // 更新 Product 表
    await product.update(req.body, { transaction: t });

    // 同步更新 ProductsInventory 表
    const inventory = await ProductsInventory.findOne({
      where: { product_id: id },
      transaction: t
    });

    if (inventory) {
      const updateData = {};
      if (req.body.initial_qty !== undefined) updateData.initial_qty = parseFloat(req.body.initial_qty) || 0;
      if (req.body.inbound_qty !== undefined) updateData.inbound_qty = parseFloat(req.body.inbound_qty) || 0;

      // 重新计算金额和平均单价
      const newInitial = updateData.initial_qty !== undefined ? updateData.initial_qty : inventory.initial_qty;
      const newInbound = updateData.inbound_qty !== undefined ? updateData.inbound_qty : inventory.inbound_qty;
      const totalQty = newInitial + newInbound;

      if (req.body.total_amount !== undefined) {
        updateData.amount = parseFloat(req.body.total_amount) || 0;
      }
      const amount = updateData.amount !== undefined ? updateData.amount : (inventory.amount || 0);
      if (totalQty > 0) {
        updateData.avg_price = parseFloat((amount / totalQty).toFixed(2));
      }

      if (Object.keys(updateData).length > 0) {
        await inventory.update(updateData, { transaction: t });
      }
    }

    await t.commit();
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    await t.rollback();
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

    // 获取每个型号的最新配置和汇总库存
    const result = [];
    for (const p of products) {
      if (p.product_code) {
        const latest = await Product.findOne({
          where: { product_code: p.product_code },
          order: [['created_at', 'DESC']],
          attributes: ['product_code', 'config'],
          raw: true
        });

        // 汇总该型号所有入库批次的库存
        const stockData = await ProductsInventory.findAll({
          include: [{
            model: Product,
            where: { product_code: p.product_code },
            attributes: []
          }],
          attributes: [
            [sequelize.fn('SUM', sequelize.col('ProductsInventory.initial_qty')), 'total_initial'],
            [sequelize.fn('SUM', sequelize.col('ProductsInventory.inbound_qty')), 'total_inbound'],
            [sequelize.fn('SUM', sequelize.col('ProductsInventory.long_rent_qty')), 'total_long_rent'],
            [sequelize.fn('SUM', sequelize.col('ProductsInventory.short_rent_qty')), 'total_short_rent'],
            [sequelize.fn('SUM', sequelize.col('ProductsInventory.sold_qty')), 'total_sold']
          ],
          raw: true
        });

        let stock_qty = 0;
        if (stockData && stockData[0]) {
          const s = stockData[0];
          stock_qty = (parseInt(s.total_initial) || 0) + (parseInt(s.total_inbound) || 0)
            - (parseInt(s.total_long_rent) || 0) - (parseInt(s.total_short_rent) || 0)
            - (parseInt(s.total_sold) || 0);
        }

        if (latest) {
          result.push({
            product_code: latest.product_code,
            config: latest.config,
            stock_qty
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

// 赋码：为成品绑定条码
exports.bindBarcode = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { barcode } = req.body;

    // 条码校验：非空、去首尾空格、长度、格式
    if (!barcode || !barcode.trim()) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '条码不能为空' });
    }
    const trimmedBarcode = barcode.trim();
    if (trimmedBarcode.length > 64) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '条码长度不能超过64位' });
    }
    if (!/^[A-Za-z0-9_-]+$/.test(trimmedBarcode)) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '条码只能包含字母、数字、下划线和短横线' });
    }

    // 校验条码唯一
    const existDevice = await Device.findOne({
      where: { barcode: trimmedBarcode },
      transaction: t
    });
    if (existDevice) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '该条码已被绑定' });
    }

    // 校验成品存在
    const product = await Product.findByPk(id, { transaction: t });
    if (!product) {
      await t.rollback();
      return res.status(404).json({ code: 404, message: '成品不存在' });
    }

    // 汇总该型号所有批次的库存余量（加行锁防止并发超赋）
    const stockData = await ProductsInventory.findAll({
      include: [{
        model: Product,
        where: { product_code: product.product_code },
        attributes: []
      }],
      attributes: [
        [sequelize.fn('SUM', sequelize.col('ProductsInventory.initial_qty')), 'total_initial'],
        [sequelize.fn('SUM', sequelize.col('ProductsInventory.inbound_qty')), 'total_inbound'],
        [sequelize.fn('SUM', sequelize.col('ProductsInventory.long_rent_qty')), 'total_long_rent'],
        [sequelize.fn('SUM', sequelize.col('ProductsInventory.short_rent_qty')), 'total_short_rent'],
        [sequelize.fn('SUM', sequelize.col('ProductsInventory.sold_qty')), 'total_sold']
      ],
      raw: true,
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    let stockQty = 0;
    if (stockData && stockData[0]) {
      const s = stockData[0];
      stockQty = (parseInt(s.total_initial) || 0) + (parseInt(s.total_inbound) || 0)
        - (parseInt(s.total_long_rent) || 0) - (parseInt(s.total_short_rent) || 0)
        - (parseInt(s.total_sold) || 0);
    }

    // 统计该型号已赋码在库数量（口径与汇总一致：仅统计 in_stock）
    const codedCount = await Device.count({
      where: {
        product_id: { [Op.in]: sequelize.literal(
          `(SELECT id FROM products WHERE product_code = ${sequelize.escape(product.product_code)})`
        ) },
        barcode: { [Op.ne]: null },
        status: 'in_stock'
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    const availableCount = stockQty - codedCount;
    if (availableCount <= 0) {
      await t.rollback();
      return res.status(400).json({ code: 400, message: '该型号当前无可赋码设备' });
    }

    // 生成设备编号（复用 CD 前缀，避免与 deviceController 冲突）
    const lastDevice = await Device.findOne({
      where: { device_no: { [Op.like]: 'CD%' } },
      order: [['id', 'DESC']],
      transaction: t
    });
    let nextNo = 1;
    if (lastDevice) {
      const parsed = parseInt(lastDevice.device_no.replace('CD', ''));
      if (!isNaN(parsed)) nextNo = parsed + 1;
    }
    const deviceNo = `CD${String(nextNo).padStart(3, '0')}`;

    // 创建设备记录并绑定条码
    const device = await Device.create({
      device_no: deviceNo,
      product_id: id,
      product_code: product.product_code,
      barcode: trimmedBarcode,
      barcode_bound_at: new Date(),
      barcode_bound_by: req.user?.username || 'system',
      status: 'in_stock'
    }, { transaction: t });

    await t.commit();
    res.json({ code: 200, message: '赋码成功', data: device });
  } catch (error) {
    await t.rollback();
    console.error('Bind barcode error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ code: 400, message: '该条码已被绑定' });
    }
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 赋码汇总：按型号汇总已赋码/未赋码数量
exports.getBarcodeSummary = async (req, res) => {
  try {
    const { product_code } = req.query;

    // 获取所有不重复型号
    const whereClause = {};
    if (product_code) whereClause.product_code = { [Op.like]: `%${product_code}%` };

    const products = await Product.findAll({
      attributes: [[sequelize.fn('DISTINCT', sequelize.col('product_code')), 'product_code']],
      where: whereClause,
      order: [['product_code', 'ASC']],
      raw: true
    });

    const result = [];
    for (const p of products) {
      if (!p.product_code) continue;

      // 获取最新配置
      const latest = await Product.findOne({
        where: { product_code: p.product_code },
        order: [['created_at', 'DESC']],
        attributes: ['id', 'product_code', 'config'],
        raw: true
      });

      // 汇总库存
      const stockData = await ProductsInventory.findAll({
        include: [{
          model: Product,
          where: { product_code: p.product_code },
          attributes: []
        }],
        attributes: [
          [sequelize.fn('SUM', sequelize.col('ProductsInventory.initial_qty')), 'total_initial'],
          [sequelize.fn('SUM', sequelize.col('ProductsInventory.inbound_qty')), 'total_inbound'],
          [sequelize.fn('SUM', sequelize.col('ProductsInventory.long_rent_qty')), 'total_long_rent'],
          [sequelize.fn('SUM', sequelize.col('ProductsInventory.short_rent_qty')), 'total_short_rent'],
          [sequelize.fn('SUM', sequelize.col('ProductsInventory.sold_qty')), 'total_sold']
        ],
        raw: true
      });

      let stockQty = 0;
      if (stockData && stockData[0]) {
        const s = stockData[0];
        stockQty = (parseInt(s.total_initial) || 0) + (parseInt(s.total_inbound) || 0)
          - (parseInt(s.total_long_rent) || 0) - (parseInt(s.total_short_rent) || 0)
          - (parseInt(s.total_sold) || 0);
      }

      // 统计已赋码在库数量（口径与绑定接口一致：仅统计 in_stock）
      const codedCount = await Device.count({
        where: {
          product_id: { [Op.in]: sequelize.literal(
            `(SELECT id FROM products WHERE product_code = ${sequelize.escape(p.product_code)})`
          ) },
          barcode: { [Op.ne]: null },
          status: 'in_stock'
        }
      });

      if (latest) {
        result.push({
          product_id: latest.id,
          product_code: latest.product_code,
          config: latest.config,
          stock_qty: stockQty,
          coded_qty: codedCount,
          uncoded_qty: Math.max(stockQty - codedCount, 0)
        });
      }
    }

    res.json({ code: 200, message: 'success', data: result });
  } catch (error) {
    console.error('Get barcode summary error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 赋码明细：已绑定条码的设备列表
exports.getBarcodeDetails = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, product_code, barcode } = req.query;

    const where = { barcode: { [Op.ne]: null } };
    if (product_code) where.product_code = { [Op.like]: `%${product_code}%` };
    if (barcode) where.barcode = { [Op.like]: `%${barcode}%` };

    const { count, rows } = await Device.findAndCountAll({
      where,
      include: [{ model: Product, as: 'product', attributes: ['config'] }],
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      order: [['barcode_bound_at', 'DESC']]
    });

    res.json({
      code: 200,
      message: 'success',
      data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (error) {
    console.error('Get barcode details error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

