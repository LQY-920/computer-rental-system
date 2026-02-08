const express = require('express');
const router = express.Router();
const contractController = require('../controllers/contractController');
const { authMiddleware } = require('../middleware/auth');

// 所有路由都需要认证
router.use(authMiddleware);

// 可关联订单查询 - 放在最前面，避免被动态路由匹配
router.get('/available-orders', contractController.getAvailableOrders);

// 订单相关路由 - 放在动态路由之前，避免被 /:id 匹配
// 保留只读接口，禁用写入接口（合同订单已停用，改为关联租赁订单）
router.get('/orders/list', contractController.getOrders);
router.get('/orders/:id/export', contractController.exportOrder);
router.get('/orders/:id', contractController.getOrder);
// router.post('/orders', contractController.createOrder);       // 已停用
// router.put('/orders/:id', contractController.updateOrder);     // 已停用
// router.delete('/orders/:id', contractController.deleteOrder);  // 已停用

// 合同CRUD - 导出路由放在 /:id 之前
router.get('/', contractController.getContracts);
router.get('/:id/export', contractController.exportContract);
router.get('/:id', contractController.getContract);
router.post('/', contractController.createContract);
router.put('/:id', contractController.updateContract);
router.delete('/:id', contractController.deleteContract);

module.exports = router;

