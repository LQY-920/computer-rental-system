const crypto = require('crypto');

// nonce 去重存储（TTL 内自动清理）
const nonceStore = new Map();
const nonceCleanTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, expireAt] of nonceStore) {
    if (now > expireAt) nonceStore.delete(key);
  }
}, 60 * 1000);
nonceCleanTimer.unref();

/**
 * 小程序开放接口认证中间件
 *
 * 必需 header:
 *   X-Mini-AppId     - 应用ID
 *   X-Mini-Timestamp - Unix 秒级时间戳
 *   X-Mini-Nonce     - 随机字符串（TTL 内不可重复）
 *   X-Mini-Sign      - HMAC-SHA256 签名
 *
 * 签名算法:
 *   HMAC-SHA256(key=secret, data=method + path + timestamp + nonce + secret)
 *   其中 method 大写，path 为 req.originalUrl（含 query）
 */
const miniAuth = (req, res, next) => {
  const appId = req.headers['x-mini-appid'];
  const timestamp = req.headers['x-mini-timestamp'];
  const nonce = req.headers['x-mini-nonce'];
  const sign = req.headers['x-mini-sign'];

  if (!appId || !timestamp || !nonce || !sign) {
    return res.status(401).json({ code: 401, message: '缺少认证参数' });
  }

  const expectedAppId = process.env.MINI_APP_ID;
  const secret = process.env.MINI_APP_SECRET;

  if (!expectedAppId || !secret) {
    console.error('小程序认证配置缺失: MINI_APP_ID / MINI_APP_SECRET');
    return res.status(500).json({ code: 500, message: '服务端认证配置缺失' });
  }

  if (appId !== expectedAppId) {
    return res.status(401).json({ code: 401, message: 'AppId 无效' });
  }

  // 校验时间戳有效期
  const ttlSec = parseInt(process.env.MINI_SIGN_TTL_SEC) || 300;
  const now = Math.floor(Date.now() / 1000);
  const ts = parseInt(timestamp);
  if (isNaN(ts) || Math.abs(now - ts) > ttlSec) {
    return res.status(401).json({ code: 401, message: '签名已过期' });
  }

  // nonce 去重（防重放）
  const nonceKey = `${appId}:${nonce}`;
  if (nonceStore.has(nonceKey)) {
    return res.status(401).json({ code: 401, message: 'nonce 已使用，拒绝重放' });
  }
  nonceStore.set(nonceKey, Date.now() + ttlSec * 1000);

  // 构造签名串：method + originalUrl + timestamp + nonce + secret
  const method = req.method.toUpperCase();
  const path = req.originalUrl;
  const signPayload = method + path + timestamp + nonce + secret;

  const expectedSign = crypto
    .createHmac('sha256', secret)
    .update(signPayload)
    .digest('hex');

  // 使用 timingSafeEqual 防止时序攻击
  const signBuf = Buffer.from(sign, 'utf8');
  const expectedBuf = Buffer.from(expectedSign, 'utf8');
  if (signBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(signBuf, expectedBuf)) {
    return res.status(401).json({ code: 401, message: '签名校验失败' });
  }

  next();
};

module.exports = { miniAuth };
