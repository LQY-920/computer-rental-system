const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// 获取所有客户（下拉用）
router.get('/all', customerController.getAllCustomers);

// 客户列表
router.get('/', customerController.getCustomers);

// 获取单个客户
router.get('/:id', customerController.getCustomer);

// 创建客户
router.post('/', customerController.createCustomer);

// 更新客户
router.put('/:id', customerController.updateCustomer);

// 删除客户
router.delete('/:id', customerController.deleteCustomer);

module.exports = router;

