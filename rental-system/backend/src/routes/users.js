const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, checkRole } = require('../middleware/auth');

// 所有路由都需要认证
router.use(authMiddleware);

// 获取用户列表
router.get('/', userController.getUsers);

// 获取单个用户
router.get('/:id', userController.getUser);

// 创建用户（仅管理员）
router.post('/', checkRole('admin'), userController.createUser);

// 更新用户（仅管理员）
router.put('/:id', checkRole('admin'), userController.updateUser);

// 删除用户（仅管理员）
router.delete('/:id', checkRole('admin'), userController.deleteUser);

// 重置密码（仅管理员）
router.put('/:id/reset-password', checkRole('admin'), userController.resetPassword);

module.exports = router;

