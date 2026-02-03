const express = require('express');
const router = express.Router();
const assemblyController = require('../controllers/assemblyController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// 获取可用配件库存
router.get('/available-parts', assemblyController.getAvailableParts);

// 根据型号查询装机记录
router.get('/code/:code', assemblyController.getAssemblyByCode);

// 装机列表
router.get('/', assemblyController.getAssemblies);

// 获取单个装机记录
router.get('/:id', assemblyController.getAssembly);

// 创建装机记录
router.post('/', assemblyController.createAssembly);

// 更新装机记录
router.put('/:id', assemblyController.updateAssembly);

// 删除装机记录
router.delete('/:id', assemblyController.deleteAssembly);

module.exports = router;

