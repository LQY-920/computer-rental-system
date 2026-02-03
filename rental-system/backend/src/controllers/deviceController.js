const Device = require('../models/Device');
const { Product } = require('../models/Product');
const { Op } = require('sequelize');

// 生成设备编号
const generateDeviceNo = async () => {
  const lastDevice = await Device.findOne({
    order: [['id', 'DESC']]
  });
  
  if (!lastDevice) {
    return 'CD001';
  }
  
  const lastNo = parseInt(lastDevice.device_no.replace('CD', ''));
  return `CD${String(lastNo + 1).padStart(3, '0')}`;
};

// 获取设备列表
exports.getDevices = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, device_no, product_code, status } = req.query;
    
    const where = {};
    if (device_no) where.device_no = { [Op.like]: `%${device_no}%` };
    if (product_code) where.product_code = { [Op.like]: `%${product_code}%` };
    if (status) where.status = status;

    const { count, rows } = await Device.findAndCountAll({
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
    console.error('Get devices error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 创建设备
exports.createDevice = async (req, res) => {
  try {
    const data = req.body;
    
    // 自动生成设备编号
    data.device_no = await generateDeviceNo();
    data.assemble_date = data.assemble_date || new Date();

    // 获取成品信息
    if (data.product_id) {
      const product = await Product.findByPk(data.product_id);
      if (product) {
        data.product_code = product.product_code;
      }
    }

    const device = await Device.create(data);
    res.json({ code: 200, message: '创建成功', data: device });
  } catch (error) {
    console.error('Create device error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取单个设备
exports.getDevice = async (req, res) => {
  try {
    const device = await Device.findByPk(req.params.id);

    if (!device) {
      return res.status(404).json({ code: 404, message: '设备不存在' });
    }

    res.json({ code: 200, message: 'success', data: device });
  } catch (error) {
    console.error('Get device error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新设备
exports.updateDevice = async (req, res) => {
  try {
    const { id } = req.params;
    const device = await Device.findByPk(id);
    
    if (!device) {
      return res.status(404).json({ code: 404, message: '设备不存在' });
    }

    await device.update(req.body);
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('Update device error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 更新设备状态
exports.updateDeviceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const device = await Device.findByPk(id);
    
    if (!device) {
      return res.status(404).json({ code: 404, message: '设备不存在' });
    }

    await device.update({ status });
    res.json({ code: 200, message: '状态更新成功' });
  } catch (error) {
    console.error('Update device status error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 添加售后记录
exports.addAfterSale = async (req, res) => {
  try {
    const { id } = req.params;
    const { after_sale_desc } = req.body;
    
    const device = await Device.findByPk(id);
    
    if (!device) {
      return res.status(404).json({ code: 404, message: '设备不存在' });
    }

    await device.update({
      after_sale_count: device.after_sale_count + 1,
      last_after_sale_date: new Date(),
      after_sale_desc: after_sale_desc
    });

    res.json({ code: 200, message: '售后记录添加成功' });
  } catch (error) {
    console.error('Add after sale error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 删除设备
exports.deleteDevice = async (req, res) => {
  try {
    const { id } = req.params;
    const device = await Device.findByPk(id);
    
    if (!device) {
      return res.status(404).json({ code: 404, message: '设备不存在' });
    }

    await device.destroy();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    console.error('Delete device error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

