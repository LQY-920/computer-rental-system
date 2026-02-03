const express = require('express');
const router = express.Router();
const deviceController = require('../controllers/deviceController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// 设备列表
router.get('/', deviceController.getDevices);

// 获取单个设备
router.get('/:id', deviceController.getDevice);

// 创建设备
router.post('/', deviceController.createDevice);

// 更新设备
router.put('/:id', deviceController.updateDevice);

// 更新设备状态
router.put('/:id/status', deviceController.updateDeviceStatus);

// 添加售后记录
router.post('/:id/after-sale', deviceController.addAfterSale);

// 删除设备
router.delete('/:id', deviceController.deleteDevice);

module.exports = router;

