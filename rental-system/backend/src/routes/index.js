const express = require('express');
const router = express.Router();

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

// 注册所有路由
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/parts', partRoutes);
router.use('/products', productRoutes);
router.use('/customers', customerRoutes);
router.use('/devices', deviceRoutes);
router.use('/assemblies', assemblyRoutes);
router.use('/contracts', contractRoutes);
router.use('/rentals', rentalRoutes);
router.use('/rental-strategies', rentalStrategyRoutes);
router.use('/rental-returns', rentalReturnRoutes);

module.exports = router;

