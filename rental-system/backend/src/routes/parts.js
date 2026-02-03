const express = require('express');
const router = express.Router();
const partController = require('../controllers/partController');
const partTypeController = require('../controllers/partTypeController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// 配件类型路由（放在前面，避免被 /:id 匹配）
router.get('/types/all', partTypeController.getAllPartTypes);
router.get('/types', partTypeController.getPartTypes);
router.post('/types', partTypeController.createPartType);
router.put('/types/:id', partTypeController.updatePartType);
router.delete('/types/:id', partTypeController.deletePartType);

// 配件库存（放在 /:id 前面）
router.get('/inventory', partController.getPartsInventory);

// 配件零售路由
router.get('/sales/available', partController.getAvailablePartsForSale);
router.get('/sales', partController.getPartSales);
router.post('/sales', partController.createPartSale);
router.delete('/sales/:id', partController.deletePartSale);

// 配件报废路由
router.get('/scraps/available', partController.getAvailablePartsForScrap);
router.get('/scraps', partController.getPartScraps);
router.post('/scraps', partController.createPartScrap);
router.delete('/scraps/:id', partController.deletePartScrap);

// 配件入库列表
router.get('/', partController.getParts);

// 配件入库
router.post('/', partController.createPart);

// 更新配件
router.put('/:id', partController.updatePart);

// 删除配件
router.delete('/:id', partController.deletePart);

module.exports = router;

