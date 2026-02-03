const { PartsInventory } = require('../models/Part');
const sequelize = require('../config/sequelize');

/**
 * 库存服务 - 处理配件库存的增减
 */
class InventoryService {
  /**
   * 增加配件使用数量（装机、租赁等场景）
   * @param {string} partName - 配件名称
   * @param {number} quantity - 使用数量
   * @param {object} transaction - 事务对象
   * @returns {Promise<{success: boolean, message: string, inventory?: object}>}
   */
  static async increaseUsedQty(partName, quantity, transaction = null) {
    const options = transaction ? { transaction } : {};
    
    const inventory = await PartsInventory.findOne({ 
      where: { part_name: partName },
      ...options
    });

    if (!inventory) {
      return { success: false, message: `配件 "${partName}" 不存在于库存中` };
    }

    // 计算当前库存余量
    const currentStock = inventory.initial_qty + inventory.inbound_qty 
      - inventory.used_qty - inventory.sold_qty - inventory.scrap_qty;

    if (currentStock < quantity) {
      return { 
        success: false, 
        message: `配件 "${partName}" 库存不足，当前库存: ${currentStock}，需要: ${quantity}` 
      };
    }

    await inventory.update(
      { used_qty: inventory.used_qty + quantity },
      options
    );

    return { success: true, message: '库存更新成功', inventory };
  }

  /**
   * 减少配件使用数量（取消装机、退租等场景，恢复库存）
   * @param {string} partName - 配件名称
   * @param {number} quantity - 恢复数量
   * @param {object} transaction - 事务对象
   * @returns {Promise<{success: boolean, message: string, inventory?: object}>}
   */
  static async decreaseUsedQty(partName, quantity, transaction = null) {
    const options = transaction ? { transaction } : {};
    
    const inventory = await PartsInventory.findOne({ 
      where: { part_name: partName },
      ...options
    });

    if (!inventory) {
      return { success: false, message: `配件 "${partName}" 不存在于库存中` };
    }

    const newUsedQty = Math.max(0, inventory.used_qty - quantity);
    await inventory.update({ used_qty: newUsedQty }, options);

    return { success: true, message: '库存恢复成功', inventory };
  }

  /**
   * 批量更新配件库存（用于装机场景）
   * @param {Array<{partName: string, quantity: number}>} parts - 配件列表
   * @param {string} action - 操作类型: 'use' 使用 | 'restore' 恢复
   * @param {object} transaction - 事务对象
   * @returns {Promise<{success: boolean, message: string, errors: Array}>}
   */
  static async batchUpdateInventory(parts, action = 'use', transaction = null) {
    const errors = [];

    for (const part of parts) {
      const result = action === 'use' 
        ? await this.increaseUsedQty(part.partName, part.quantity, transaction)
        : await this.decreaseUsedQty(part.partName, part.quantity, transaction);
      
      if (!result.success) {
        errors.push({ partName: part.partName, message: result.message });
      }
    }

    if (errors.length > 0) {
      return { success: false, message: '部分配件库存更新失败', errors };
    }

    return { success: true, message: '库存更新成功', errors: [] };
  }

  /**
   * 检查配件库存是否充足
   * @param {Array<{partName: string, quantity: number}>} parts - 配件列表
   * @returns {Promise<{sufficient: boolean, errors: Array}>}
   */
  static async checkInventory(parts) {
    const errors = [];

    for (const part of parts) {
      const inventory = await PartsInventory.findOne({
        where: { part_name: part.partName }
      });

      if (!inventory) {
        errors.push({ partName: part.partName, message: '配件不存在' });
        continue;
      }

      const currentStock = inventory.initial_qty + inventory.inbound_qty
        - inventory.used_qty - inventory.sold_qty - inventory.scrap_qty;

      if (currentStock < part.quantity) {
        errors.push({
          partName: part.partName,
          message: `库存不足，当前: ${currentStock}，需要: ${part.quantity}`
        });
      }
    }

    return { sufficient: errors.length === 0, errors };
  }

  /**
   * 增加配件零售数量
   * @param {string} partName - 配件名称
   * @param {number} quantity - 零售数量
   * @param {object} transaction - 事务对象
   * @returns {Promise<{success: boolean, message: string, inventory?: object, stockBefore?: number, stockAfter?: number}>}
   */
  static async increaseSoldQty(partName, quantity, transaction = null) {
    const options = transaction ? { transaction } : {};

    const inventory = await PartsInventory.findOne({
      where: { part_name: partName },
      ...options
    });

    if (!inventory) {
      return { success: false, message: `配件 "${partName}" 不存在于库存中` };
    }

    const stockBefore = inventory.initial_qty + inventory.inbound_qty
      - inventory.used_qty - inventory.sold_qty - inventory.scrap_qty;

    if (stockBefore < quantity) {
      return {
        success: false,
        message: `配件 "${partName}" 库存不足，当前库存: ${stockBefore}，需要: ${quantity}`
      };
    }

    await inventory.update(
      { sold_qty: inventory.sold_qty + quantity },
      options
    );

    const stockAfter = stockBefore - quantity;

    return {
      success: true,
      message: '零售库存更新成功',
      inventory,
      stockBefore,
      stockAfter,
      costPrice: inventory.avg_price
    };
  }

  /**
   * 减少配件零售数量（退货场景，恢复库存）
   * @param {string} partName - 配件名称
   * @param {number} quantity - 恢复数量
   * @param {object} transaction - 事务对象
   * @returns {Promise<{success: boolean, message: string, inventory?: object}>}
   */
  static async decreaseSoldQty(partName, quantity, transaction = null) {
    const options = transaction ? { transaction } : {};

    const inventory = await PartsInventory.findOne({
      where: { part_name: partName },
      ...options
    });

    if (!inventory) {
      return { success: false, message: `配件 "${partName}" 不存在于库存中` };
    }

    const newSoldQty = Math.max(0, inventory.sold_qty - quantity);
    await inventory.update({ sold_qty: newSoldQty }, options);

    return { success: true, message: '零售库存恢复成功', inventory };
  }

  /**
   * 增加配件报废数量
   * @param {string} partName - 配件名称
   * @param {number} quantity - 报废数量
   * @param {object} transaction - 事务对象
   * @returns {Promise<{success: boolean, message: string, inventory?: object, stockBefore?: number, stockAfter?: number}>}
   */
  static async increaseScrapQty(partName, quantity, transaction = null) {
    const options = transaction ? { transaction } : {};

    const inventory = await PartsInventory.findOne({
      where: { part_name: partName },
      ...options
    });

    if (!inventory) {
      return { success: false, message: `配件 "${partName}" 不存在于库存中` };
    }

    const stockBefore = inventory.initial_qty + inventory.inbound_qty
      - inventory.used_qty - inventory.sold_qty - inventory.scrap_qty;

    if (stockBefore < quantity) {
      return {
        success: false,
        message: `配件 "${partName}" 库存不足，当前库存: ${stockBefore}，需要: ${quantity}`
      };
    }

    await inventory.update(
      { scrap_qty: inventory.scrap_qty + quantity },
      options
    );

    const stockAfter = stockBefore - quantity;

    return {
      success: true,
      message: '报废库存更新成功',
      inventory,
      stockBefore,
      stockAfter
    };
  }

  /**
   * 减少配件报废数量（取消报废场景，恢复库存）
   * @param {string} partName - 配件名称
   * @param {number} quantity - 恢复数量
   * @param {object} transaction - 事务对象
   * @returns {Promise<{success: boolean, message: string, inventory?: object}>}
   */
  static async decreaseScrapQty(partName, quantity, transaction = null) {
    const options = transaction ? { transaction } : {};

    const inventory = await PartsInventory.findOne({
      where: { part_name: partName },
      ...options
    });

    if (!inventory) {
      return { success: false, message: `配件 "${partName}" 不存在于库存中` };
    }

    const newScrapQty = Math.max(0, inventory.scrap_qty - quantity);
    await inventory.update({ scrap_qty: newScrapQty }, options);

    return { success: true, message: '报废库存恢复成功', inventory };
  }
}

module.exports = InventoryService;

