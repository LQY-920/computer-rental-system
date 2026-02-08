const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');

// 登录（限流：60次/分钟/IP）
router.post('/login', rateLimit(60, 60 * 1000), authController.login);

// 获取当前用户信息（需要认证）
router.get('/me', authMiddleware, authController.getCurrentUser);

// 修改密码（需要认证）
router.put('/password', authMiddleware, authController.changePassword);

module.exports = router;

