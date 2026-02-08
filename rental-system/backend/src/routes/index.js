const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole } = require('../middleware/auth');

const authRoutes = require('./auth');
const userRoutes = require('./users');
const partRoutes = require('./parts');
const productRoutes = require('./products');
const customerRoutes = require('./customers');
const deviceRoutes = require('./devices');
const assemblyRoutes = require('./assemblies');
const contractRoutes = require('./contract');
const rentalRoutes = require('./rentals');
const rentalStrategyRoutes = require('./rentalStrategies');
const rentalReturnRoutes = require('./rentalReturns');
const openMiniRoutes = require('./openMini');

// 开放接口（不走 JWT 认证，使用独立签名认证）
router.use('/open/mini', openMiniRoutes);

// 公开路由（无需角色限制）
router.use('/auth', authRoutes);

// 用户管理 - 仅管理员（路由内部已有 authMiddleware 和 checkRole）
router.use('/users', userRoutes);

// 配件管理 - 管理员、库管
router.use('/parts', authMiddleware, checkRole('admin', 'stockman'), partRoutes);

// 装机管理 - 管理员、库管
router.use('/assemblies', authMiddleware, checkRole('admin', 'stockman'), assemblyRoutes);

// 成品管理 - 管理员、库管
router.use('/products', authMiddleware, checkRole('admin', 'stockman'), productRoutes);

// 客户管理 - 管理员、业务员
router.use('/customers', authMiddleware, checkRole('admin', 'salesman'), customerRoutes);

// 订单管理 - 管理员、业务员
router.use('/rentals', authMiddleware, checkRole('admin', 'salesman'), rentalRoutes);

// 合同管理 - 管理员、业务员
router.use('/contracts', authMiddleware, checkRole('admin', 'salesman'), contractRoutes);

// 退租管理 - 管理员、业务员
router.use('/rental-returns', authMiddleware, checkRole('admin', 'salesman'), rentalReturnRoutes);

// 设备管理 - 所有角色
router.use('/devices', deviceRoutes);

// 租赁策略 - 所有角色
router.use('/rental-strategies', rentalStrategyRoutes);

module.exports = router;

