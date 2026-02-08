-- ============================================
-- 用户角色体系迁移脚本
-- 将 role 枚举从 admin/manager/staff 改为 admin/stockman/salesman
-- ============================================

-- 1. 先迁移旧角色数据（在旧枚举下执行，避免数据丢失）
-- 注意：必须在修改 ENUM 之前执行，否则旧值会被截断为空
UPDATE `users` SET `role` = 'admin' WHERE `role` = 'manager';
UPDATE `users` SET `role` = 'admin' WHERE `role` = 'staff';

-- 2. 修改 users 表的 role 字段枚举值
ALTER TABLE `users`
  MODIFY COLUMN `role` ENUM('admin', 'stockman', 'salesman')
  DEFAULT 'salesman'
  COMMENT '角色：admin-管理员, stockman-入库员, salesman-销售员';

-- 3. 确保默认管理员账户存在（如果 admin 账户已存在则跳过）
INSERT IGNORE INTO `users` (`username`, `password`, `real_name`, `role`, `status`, `created_at`, `updated_at`)
VALUES ('admin',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
        '管理员', 'admin', 'active', NOW(), NOW());
