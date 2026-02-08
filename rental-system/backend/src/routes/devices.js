const express = require('express');
const router = express.Router();
const deviceController = require('../controllers/deviceController');
const { authMiddleware, checkRole } = require('../middleware/auth');

router.use(authMiddleware);

// 扫码追溯（放在 /:id 前面避免路由冲突）
router.get('/by-barcode/:barcode', deviceController.getDeviceByBarcode);

// 设备列表
router.get('/', deviceController.getDevices);

// 获取单个设备
router.get('/:id', deviceController.getDevice);

// 创建设备
router.post('/', checkRole('admin', 'stockman'), deviceController.createDevice);

// 更新设备
router.put('/:id', checkRole('admin', 'stockman'), deviceController.updateDevice);

// 更新设备状态
router.put('/:id/status', checkRole('admin', 'stockman'), deviceController.updateDeviceStatus);

// 添加售后记录
router.post('/:id/after-sale', deviceController.addAfterSale);

// 删除设备
router.delete('/:id', checkRole('admin', 'stockman'), deviceController.deleteDevice);

module.exports = router;

