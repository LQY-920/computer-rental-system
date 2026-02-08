-- ============================================================
-- 退租功能 - 数据库变更脚本
-- 说明：
--   1. rental_orders 表增加退租数量跟踪字段
--   2. 新建 rental_returns 退租记录表
-- ============================================================

-- 1) rental_orders 表增加退租数量跟踪字段
ALTER TABLE `rental_orders`
  ADD COLUMN `original_quantity` INT NOT NULL DEFAULT 0 COMMENT '原始租赁数量' AFTER `quantity`,
  ADD COLUMN `returned_quantity` INT NOT NULL DEFAULT 0 COMMENT '已退租数量' AFTER `original_quantity`,
  ADD COLUMN `current_quantity` INT NOT NULL DEFAULT 0 COMMENT '当前在租数量' AFTER `returned_quantity`;

-- 2) 初始化现有订单的数量字段（将 quantity 同步到 original_quantity 和 current_quantity）
UPDATE `rental_orders`
SET `original_quantity` = `quantity`,
    `current_quantity` = `quantity`
WHERE `original_quantity` = 0 AND `status` = 'active';

-- 已归还的订单，current_quantity 设为 0
UPDATE `rental_orders`
SET `original_quantity` = `quantity`,
    `returned_quantity` = `quantity`,
    `current_quantity` = 0
WHERE `original_quantity` = 0 AND `status` = 'returned';

-- 3) 新建退租记录表
CREATE TABLE IF NOT EXISTS `rental_returns` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `return_no` VARCHAR(50) NOT NULL UNIQUE COMMENT '退租单号',
  `order_id` INT NOT NULL COMMENT '关联订单ID',
  `customer_id` INT NOT NULL COMMENT '客户ID',
  `return_quantity` INT NOT NULL COMMENT '退租数量',
  `return_date` DATE NOT NULL COMMENT '退租日期',
  `return_reason` VARCHAR(500) DEFAULT NULL COMMENT '退租原因',
  `device_condition` ENUM('good','damaged','lost') DEFAULT 'good' COMMENT '设备状况',
  `deposit_refund` DECIMAL(10,2) DEFAULT 0.00 COMMENT '退还押金',
  `rent_settlement` DECIMAL(10,2) DEFAULT 0.00 COMMENT '租金结算',
  `deduction_amount` DECIMAL(10,2) DEFAULT 0.00 COMMENT '扣款金额',
  `deduction_reason` VARCHAR(500) DEFAULT NULL COMMENT '扣款原因',
  `actual_refund` DECIMAL(10,2) DEFAULT 0.00 COMMENT '实际退款',
  `operator` VARCHAR(50) DEFAULT NULL COMMENT '操作人',
  `remark` TEXT DEFAULT NULL COMMENT '备注',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_rental_returns_order_id` (`order_id`),
  INDEX `idx_rental_returns_customer_id` (`customer_id`),
  INDEX `idx_rental_returns_return_date` (`return_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='退租记录表';
