-- ============================================
-- 赋码功能：devices 表新增条码绑定字段
-- ============================================

-- 新增条码字段（允许 NULL，已有设备不受影响）
ALTER TABLE `devices`
  ADD COLUMN `barcode` VARCHAR(64) NULL COMMENT '绑定条码' AFTER `product_code`,
  ADD COLUMN `barcode_bound_at` DATETIME NULL COMMENT '绑码时间' AFTER `barcode`,
  ADD COLUMN `barcode_bound_by` VARCHAR(50) NULL COMMENT '绑码操作人' AFTER `barcode_bound_at`;

-- 条码唯一索引（保证同一条码不会绑定两次）
CREATE UNIQUE INDEX `uk_devices_barcode` ON `devices`(`barcode`);

-- product_id + status 普通索引（加速赋码汇总查询）
CREATE INDEX `idx_devices_product_status` ON `devices`(`product_id`, `status`);
