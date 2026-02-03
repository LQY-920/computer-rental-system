const jwt = require('jsonwebtoken');
const User = require('../models/User');

// 验证Token中间件
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        code: 401,
        message: '未提供认证令牌'
      });
    }

    const token = authHeader.split(' ')[1];
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      const user = await User.findByPk(decoded.userId);
      
      if (!user || user.status !== 'active') {
        return res.status(401).json({
          code: 401,
          message: '用户不存在或已被禁用'
        });
      }

      req.user = {
        id: user.id,
        username: user.username,
        role: user.role,
        real_name: user.real_name
      };

      next();
    } catch (err) {
      return res.status(401).json({
        code: 401,
        message: '令牌无效或已过期'
      });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
};

// 角色检查中间件
const checkRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        code: 401,
        message: '未认证'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        code: 403,
        message: '权限不足'
      });
    }

    next();
  };
};

module.exports = { authMiddleware, checkRole };

