const express = require('express');
const router = express.Router();
const { miniAuth } = require('../middleware/miniAuth');
const { rateLimit } = require('../middleware/rateLimit');
const { queryDeviceByBarcode } = require('../controllers/deviceController');

// 所有开放接口统一限流 + 小程序签名认证
router.use(rateLimit(60, 60 * 1000));
router.use(miniAuth);

// 扫码追溯（返回最小字段集）
router.get('/devices/by-barcode/:barcode', async (req, res) => {
  try {
    const { barcode } = req.params;
    const data = await queryDeviceByBarcode(barcode, true);

    if (!data) {
      return res.status(404).json({ code: 404, message: '未找到该条码对应的设备' });
    }

    res.json({ code: 200, message: 'success', data });
  } catch (error) {
    console.error('Open mini get device by barcode error:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

module.exports = router;
