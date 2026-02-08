/**
 * 基于内存的简单限流中间件
 * 每次调用 rateLimit() 创建独立的计数器实例，各路由互不干扰
 * key = routePrefix + ip，避免不同路由抢额度
 *
 * @param {number} maxRequests - 窗口期内最大请求数，默认60
 * @param {number} windowMs - 窗口期毫秒数，默认60000（1分钟）
 * @param {string} [prefix] - 可选前缀，用于区分同路由不同场景
 */
const rateLimit = (maxRequests = 60, windowMs = 60 * 1000, prefix) => {
  // 每个实例独立 store
  const store = new Map();

  // 定期清理过期记录（每5分钟）
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (now > entry.resetTime) store.delete(key);
    }
  }, 5 * 60 * 1000);
  timer.unref(); // 不阻止进程退出

  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const routeKey = prefix || req.baseUrl || req.originalUrl;
    const key = `${routeKey}:${ip}`;
    const now = Date.now();
    let entry = store.get(key);

    if (!entry || now > entry.resetTime) {
      entry = { count: 1, resetTime: now + windowMs };
      store.set(key, entry);
      return next();
    }

    entry.count++;
    if (entry.count > maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        code: 429,
        message: '请求过于频繁，请稍后再试'
      });
    }

    next();
  };
};

module.exports = { rateLimit };
