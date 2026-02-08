-- ============================================================
-- 合同管理改造 - 数据库变更脚本
-- 说明：给 rental_orders 增加 contract_id，建立合同与租赁订单的关联
-- ============================================================

-- 1) rental_orders 表增加 contract_id 字段
ALTER TABLE `rental_orders`
  ADD COLUMN `contract_id` INT NULL COMMENT '关联合同ID' AFTER `customer_name`;

-- 2) 增加索引
ALTER TABLE `rental_orders`
  ADD INDEX `idx_rental_orders_contract_id` (`contract_id`);

-- 3) 增加外键约束（删除合同时置空，更新合同时级联）
ALTER TABLE `rental_orders`
  ADD CONSTRAINT `fk_rental_orders_contract_id`
    FOREIGN KEY (`contract_id`) REFERENCES `contracts` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE;

-- 4) contracts 表增加复合查询索引
ALTER TABLE `contracts`
  ADD INDEX `idx_contracts_customer_type_status` (`customer_id`, `contract_type`, `status`);
