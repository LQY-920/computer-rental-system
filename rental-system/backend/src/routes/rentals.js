const express = require('express');
const router = express.Router();
const rentalController = require('../controllers/rentalController');
const rentalReturnController = require('../controllers/rentalReturnController');
const { authMiddleware } = require('../middleware/auth');

// 所有路由需要认证
router.use(authMiddleware);

// 获取长租订单
router.get('/long-term', rentalController.getLongTermOrders);

// 获取短租订单
router.get('/short-term', rentalController.getShortTermOrders);

// 获取所有订单
router.get('/', rentalController.getOrders);

// 获取单个订单
router.get('/:id', rentalController.getOrder);

// 创建订单
router.post('/', rentalController.createOrder);

// 更新订单
router.put('/:id', rentalController.updateOrder);

// 部分退租（新增）
router.post('/:id/partial-return', rentalReturnController.partialReturn);

// 获取某订单的退租记录
router.get('/:id/returns', rentalReturnController.getReturnsByOrderId);

// 退租（保留原有整单退租，内部调用部分退租逻辑）
router.post('/:id/return', rentalController.returnRental);

// 删除订单
router.delete('/:id', rentalController.deleteOrder);

module.exports = router;
