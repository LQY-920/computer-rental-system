const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, checkRole } = require('../middleware/auth');

// 所有路由都需要认证且仅管理员可访问
router.use(authMiddleware);
router.use(checkRole('admin'));

// 获取用户列表
router.get('/', userController.getUsers);

// 获取单个用户
router.get('/:id', userController.getUser);

// 创建用户
router.post('/', userController.createUser);

// 更新用户
router.put('/:id', userController.updateUser);

// 启用/禁用用户
router.put('/:id/status', userController.toggleStatus);

// 删除用户
router.delete('/:id', userController.deleteUser);

// 重置密码
router.put('/:id/reset-password', userController.resetPassword);

module.exports = router;

