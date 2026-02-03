const express = require('express');
const router = express.Router();
const rentalStrategyController = require('../controllers/rentalStrategyController');
const { authMiddleware } = require('../middleware/auth');

// 获取启用的租金策略（放在前面，避免被 /:id 匹配）
router.get('/active', authMiddleware, rentalStrategyController.getActiveStrategies);

// 获取租金策略列表
router.get('/', authMiddleware, rentalStrategyController.getStrategies);

// 创建租金策略
router.post('/', authMiddleware, rentalStrategyController.createStrategy);

// 更新租金策略
router.put('/:id', authMiddleware, rentalStrategyController.updateStrategy);

// 删除租金策略
router.delete('/:id', authMiddleware, rentalStrategyController.deleteStrategy);

module.exports = router;
