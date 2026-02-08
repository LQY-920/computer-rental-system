const express = require('express');
const router = express.Router();
const rentalReturnController = require('../controllers/rentalReturnController');
const { authMiddleware } = require('../middleware/auth');

// 所有路由需要认证
router.use(authMiddleware);

// 获取退租统计数据
router.get('/statistics', rentalReturnController.getStatistics);

// 获取退租记录列表
router.get('/', rentalReturnController.getReturns);

// 获取单条退租记录
router.get('/:id', rentalReturnController.getReturnById);

// 更新退租记录
router.put('/:id', rentalReturnController.updateReturn);

// 删除退租记录
router.delete('/:id', rentalReturnController.deleteReturn);

module.exports = router;
