const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authMiddleware, checkRole } = require('../middleware/auth');

router.use(authMiddleware);

// 获取所有型号列表（去重）
router.get('/codes/all', productController.getAllProductCodes);

// 赋码汇总
router.get('/barcode-summary', productController.getBarcodeSummary);

// 赋码明细
router.get('/barcode-details', productController.getBarcodeDetails);

// 成品列表
router.get('/', productController.getProducts);

// 成品库存
router.get('/inventory', productController.getProductsInventory);

// 根据型号查询最后一次入库记录
router.get('/code/:code/last-inbound', productController.getLastInboundByCode);

// 获取单个成品
router.get('/:id', productController.getProduct);

// 创建成品/入库
router.post('/', productController.createProduct);

// 赋码：绑定条码
router.post('/:id/bind-barcode', checkRole('admin', 'stockman'), productController.bindBarcode);

// 更新成品
router.put('/:id', productController.updateProduct);

// 删除成品
router.delete('/:id', productController.deleteProduct);

module.exports = router;

