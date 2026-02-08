# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Computer Rental Management System** (电脑租赁管理系统) - a full-stack web application for managing computer rental operations, including inventory, customer relationships, rentals, and financial tracking.

**Tech Stack:**
- **Backend**: Node.js + Express + Sequelize ORM
- **Frontend**: Vue 3 + Element Plus + Vite
- **Database**: MySQL 8.0
- **Authentication**: JWT (jsonwebtoken)
- **PDF Generation**: pdfkit

## Architecture

The project is split into two main applications:

### Backend (`rental-system/backend/`)
- **Entry point**: `src/app.js`
- **Database config**: `src/config/database.js` and `src/config/sequelize.js`
- **Models**: `src/models/` - Sequelize models with relationships defined in `index.js`
- **Controllers**: `src/controllers/` - Business logic handlers
- **Routes**: `src/routes/` - Express routes, consolidated in `routes/index.js`
- **Services**: `src/services/` - Reusable business logic (e.g., inventory management)

### Frontend (`rental-system/frontend/`)
- **Entry point**: `src/main.js`
- **Router**: `src/router/index.js` - Vue Router with authentication guard
- **Views**: `src/views/` - Page components organized by feature
- **API layer**: `src/api/` - Axios-based API clients with interceptors
- **Store**: `src/stores/` - Pinia state management
- **Layout**: `src/layout/index.vue` - Main app layout with sidebar navigation

## Key Business Concepts

### Data Flow
1. **Parts (配件)** → **Products (成品)** via **Assembly (装机)**
2. **Products (成品)** → **Devices (设备实例)** - individual trackable units
3. **Devices (设备)** → **Rental Orders (租赁订单)** - long-term or short-term rentals
4. **Orders (订单)** → **Receivables (应收账款)** - Auto-generated payment schedules
5. **Payments (回款)** → **Receivables (应收账款)** - Payment application

### Inventory Management
- **Parts Inventory**: Uses computed `stock_qty` = initial_qty + inbound_qty - used_qty - sold_qty - scrap_qty
- **InventoryService**: `src/services/inventoryService.js` handles all inventory updates with validation
- Inventory is automatically adjusted during assembly and rental operations

### Device Lifecycle
```
in_stock (在库) → rented (已租) → returned (returned status)
                              ↓
                         repairing (维修中) / scrapped (报废) / sold (出售)
```

### Product Naming Convention
Products are auto-coded based on configuration (defined in PRD):
- Office series: `b41`, `b43` (i3/i5 CPUs)
- Design series: `SR125`, `SG125` (with GPU)
- All-in-one: `y35`
- Laptop: `lap_t420`, `lap_dell5490`

## Development Commands

### Backend
```bash
cd rental-system/backend
npm install
npm run dev      # Development server (uses .env)
npm start        # Production server (uses .env.production if NODE_ENV=production)
```

### Frontend
```bash
cd rental-system/frontend
npm install
npm run dev      # Development server (Vite)
npm run build    # Production build to dist/
```

### Database
- **重要**: 数据库变更不要依赖 Sequelize 的 auto-sync，必须输出 SQL 脚本供手动执行
- Default admin account: `admin/admin` (auto-created on first run)
- Default part types are auto-initialized: CPU, 主板, 内存, 显卡, 硬盘, 电源, 机箱, 散热器, 显示器

## API Structure

Base path: `/api/v1`

Route groups:
- `/auth` - Login/logout
- `/users` - User management
- `/parts` - Parts CRUD and inventory
- `/products` - Product/finished goods management
- `/customers` - Customer management
- `/devices` - Device instance management
- `/rentals` - Rental order management (long-term/short-term)
- `/assemblies` - Product assembly (BOM)
- `/contracts` - Contract management

All responses follow the format:
```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

## Important Implementation Details

### Authentication
- JWT-based authentication
- Middleware: `src/middleware/auth.js`
- Token stored in localStorage as `token`
- API interceptor in `src/api/request.js` adds Authorization header

### Inventory Operations
- **Always use InventoryService** for inventory updates
- Checks stock availability before updates
- Supports batch operations with transaction support
- Returns detailed error messages for insufficient stock

### Assembly (装机) Process
When assembling products from parts:
1. Create assembly record with selected parts
2. InventoryService validates and deducts parts
3. Product is created with BOM (bill of materials)
4. Devices can be created from the product

### Rental Order Flow
1. Create order with customer, products, rental period
2. System generates device selections
3. Device status changes to "rented"
4. Auto-generate receivable bills based on payment terms (monthly/quarterly/half-yearly)
5. Return process restores device status and updates inventory

### Model Relationships
- Contract → ContractOrder → ContractOrderItem (1:N:N)
- Customer ↔ Contract (N:1)
- RentalOrder ↔ Customer (N:1)
- Product → Device (1:N via product_id)

## Frontend Routing

Protected routes require authentication (token in localStorage).
Route meta:
- `public: true` - No auth required (login page)
- `title: string` - Page title

## Environment Variables

Backend `.env`:
```
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_NAME=rental_system
DB_USER=root
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h
```

Frontend uses Vite's `import.meta.env.VITE_*` for env vars.

## Deployment

See `rental-system/deploy/宝塔部署指南.md` for detailed deployment instructions using BT Panel (宝塔面板).

Key points:
- Backend runs on PM2
- Frontend built to `dist/` served by Nginx
- Nginx proxies `/api` to backend port
- Vue Router history mode requires `try_files $uri $uri/ /index.html;`

## Documentation

Project requirements and specifications are in:
- `md/电脑租赁系统.md` - Complete system overview
- `md/PRD-Web后台管理端.md` - Detailed PRD with field mappings and database schemas

## Common Tasks

### Adding a New Model
1. Create model file in `backend/src/models/`
2. Export in `backend/src/models/index.js`
3. Create controller in `backend/src/controllers/`
4. Create routes in `backend/src/routes/`
5. Register routes in `backend/src/routes/index.js`
6. **输出 SQL 脚本** - 提供 CREATE TABLE 语句供用户手动执行

### Adding a Frontend Page
1. Create view component in `frontend/src/views/`
2. Add route in `frontend/src/router/index.js`
3. Create API client in `frontend/src/api/` if needed
4. Add sidebar menu item in `frontend/src/layout/index.vue`

### Database Changes
- **重要**: 不要依赖 `sequelize.sync({ alter: true })` 自动同步数据库结构
- 所有数据库变更必须输出完整的 SQL 脚本，由用户手动执行
- SQL 脚本应包含：
  1. 新建表的 `CREATE TABLE` 语句
  2. 修改表的 `ALTER TABLE` 语句（添加字段、修改字段等）
  3. 现有数据的迁移脚本（如需要）
- 示例格式：
```sql
-- 新增表
CREATE TABLE IF NOT EXISTS `table_name` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  ...
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 修改现有表
ALTER TABLE `existing_table` ADD COLUMN `new_field` VARCHAR(50) COMMENT '字段说明';

-- 数据迁移
UPDATE `existing_table` SET `new_field` = `old_field` WHERE `new_field` IS NULL;
```
- Foreign key relationships are defined in `models/index.js`


## Status

### 已完成
 - 配件入库-->成品装机-->成品入库-->成品打码
 - 已完成配件入库/配件明细汇总/配件零售/配件报废
 - 已完成装机管理
 - 已完成成品管理-->成品入库

### 待完成
 - 成品管理-->操作列，新增“赋码” 。说明：赋码：先生成唯一码数字（客户先自己打印条码，然后贴上机器，然后扫码枪扫描录入，点击操作列绑码），就完成将数字与条码与机器绑定
 - 成品管理-->新增tab页，赋码明细

- 客户-->
-       订单-->合同-->长租/短租
                        -->续租/归还
                        -->应收账单-->应收账单管理
- 装机-->机器/成品笔记本


请始终使用中文回复。


GET /devices/by-barcode/:barcode
    扫码追溯入口（后续小程序可直接复用）