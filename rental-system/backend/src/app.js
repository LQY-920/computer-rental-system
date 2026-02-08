require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sequelize = require('./config/sequelize');
const routes = require('./routes');
const User = require('./models/User');
const PartType = require('./models/PartType');
// 导入模型以初始化关联关系
require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

// 信任反向代理（Nginx），确保 req.ip 获取真实客户端 IP
app.set('trust proxy', 1);

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// API路由
app.use('/api/v1', routes);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    code: 500,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 初始化数据库并启动服务器
async function startServer() {
  try {
    // 测试数据库连接
    await sequelize.authenticate();
    console.log('数据库连接成功');

    // 不自动同步数据库表结构，避免重复索引问题
    // 如果需要修改表结构，请手动执行 SQL 语句
    console.log('数据库连接就绪（不自动同步表结构）');

    // 创建默认管理员账户
    const adminUser = await User.findOne({ where: { username: 'admin' } });
    if (!adminUser) {
      const isDev = process.env.NODE_ENV !== 'production';
      const initPassword = isDev ? 'admin' : process.env.INIT_ADMIN_PASSWORD;
      if (initPassword) {
        await User.create({
          username: 'admin',
          password: initPassword,
          real_name: '系统管理员',
          role: 'admin',
          status: 'active'
        });
        console.log(isDev
          ? '默认管理员账户创建成功 (admin/admin)'
          : '管理员账户已创建，请尽快修改初始密码');
      } else {
        console.log('生产环境未配置 INIT_ADMIN_PASSWORD，跳过管理员账户创建');
      }
    } else if (process.env.NODE_ENV === 'production') {
      // 生产环境检测弱密码警告
      const bcrypt = require('bcryptjs');
      const isWeakPwd = await bcrypt.compare('admin', adminUser.password);
      if (isWeakPwd) {
        console.warn('⚠️  警告：admin 账户仍在使用默认密码，请尽快修改！');
      }
    }

    // 创建默认二级用户账户
    const defaultUsers = [
      { username: 'stockman', real_name: '入库员', role: 'stockman' },
      { username: 'salesman', real_name: '销售员', role: 'salesman' }
    ];
    for (const u of defaultUsers) {
      const exists = await User.findOne({ where: { username: u.username } });
      if (!exists) {
        await User.create({
          username: u.username,
          password: 'admin',
          real_name: u.real_name,
          role: u.role,
          status: 'active'
        });
        console.log(`默认${u.real_name}账户创建成功 (${u.username}/admin)`);
      }
    }

    // 初始化默认配件类型
    const defaultPartTypes = ['CPU', '主板', '内存', '显卡', '硬盘', '电源', '机箱', '散热器', '显示器'];
    for (const typeName of defaultPartTypes) {
      const existingType = await PartType.findOne({ where: { type_name: typeName } });
      if (!existingType) {
        await PartType.create({ type_name: typeName });
      }
    }
    console.log('默认配件类型初始化完成');

    // 启动服务器
    app.listen(PORT, () => {
      console.log(`服务器运行在 http://localhost:${PORT}`);
      console.log(`API地址: http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    console.error('启动失败:', error);
    process.exit(1);
  }
}

startServer();

