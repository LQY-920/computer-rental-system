<template>
  <div class="products-page">
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 成品入库 Tab -->
      <el-tab-pane label="成品入库" name="inbound">
        <div class="tab-header">
          <el-button type="primary" @click="handleAdd">成品入库</el-button>
        </div>
        <el-form :inline="true" :model="searchForm" class="search-form">
          <el-form-item label="型号">
            <el-input v-model="searchForm.product_code" placeholder="请输入型号" clearable />
          </el-form-item>
          <el-form-item label="类型">
            <el-select v-model="searchForm.product_type" placeholder="请选择类型" clearable style="width: 120px;">
              <el-option label="成品" value="成品" />
              <el-option label="自建" value="自建" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchData">搜索</el-button>
            <el-button @click="resetSearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="tableData" v-loading="loading" stripe>
          <el-table-column prop="inbound_date" label="入库时间" width="160">
            <template #default="{ row }">
              {{ row.inbound_date ? new Date(row.inbound_date).toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
              }).replace(/\//g, '-') : '' }}
            </template>
          </el-table-column>
          <el-table-column prop="product_code" label="型号" width="100" />
          <el-table-column prop="product_type" label="类型" width="70" />
          <el-table-column prop="config" label="成品配置" min-width="200" show-overflow-tooltip />
          <el-table-column prop="unit_price" label="实际单价" width="90" />
          <el-table-column prop="shipping_fee" label="运输成本" width="90" />
          <el-table-column prop="handling_fee" label="手续费" width="80" />
          <el-table-column prop="other_fee" label="其他费用" width="90" />
          <el-table-column prop="summary" label="摘要" width="100" show-overflow-tooltip />
          <el-table-column prop="total_amount" label="总金额" width="100" />
          <el-table-column prop="initial_qty" label="期初数量" width="80" />
          <el-table-column prop="inbound_qty" label="入库数量" width="80" />
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="warning" link @click="handleBindBarcode(row)">赋码</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchData" @current-change="fetchData" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>

      <!-- 成品汇总明细 Tab -->
      <el-tab-pane label="成品汇总明细" name="inventory">
        <el-form :inline="true" :model="inventorySearch" class="search-form">
          <el-form-item label="型号">
            <el-input v-model="inventorySearch.product_code" placeholder="请输入型号" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchInventory">搜索</el-button>
            <el-button @click="resetInventorySearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="inventoryData" v-loading="inventoryLoading" stripe>
          <el-table-column prop="Product.product_code" label="型号" width="100" />
          <el-table-column label="详细配置" min-width="250" show-overflow-tooltip>
            <template #default="{ row }">{{ row.Product?.config }}</template>
          </el-table-column>
          <el-table-column prop="initial_qty" label="期初数量" width="80" />
          <el-table-column prop="inbound_qty" label="入库数量" width="80" />
          <el-table-column prop="amount" label="金额" width="100" />
          <el-table-column prop="long_rent_qty" label="长租使用" width="80" />
          <el-table-column prop="sold_qty" label="出售" width="80" />
          <el-table-column prop="stock_qty" label="库存余量" width="80">
            <template #default="{ row }">
              <el-tag :type="row.stock_qty <= 0 ? 'danger' : 'success'">{{ row.stock_qty }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="avg_price" label="平均单价" width="100" />
        </el-table>
        <el-pagination v-model:current-page="inventoryPagination.page" v-model:page-size="inventoryPagination.pageSize" :total="inventoryPagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchInventory" @current-change="fetchInventory" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>

      <!-- 赋码明细 Tab -->
      <el-tab-pane label="赋码明细" name="barcode">
        <!-- 赋码汇总 -->
        <h4 style="margin: 0 0 12px 0;">按型号汇总</h4>
        <el-form :inline="true" :model="barcodeSearch" class="search-form">
          <el-form-item label="型号">
            <el-input v-model="barcodeSearch.product_code" placeholder="请输入型号" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchBarcodeSummary">搜索</el-button>
            <el-button @click="barcodeSearch.product_code = ''; fetchBarcodeSummary()">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="barcodeSummaryData" v-loading="barcodeSummaryLoading" stripe style="margin-bottom: 30px;">
          <el-table-column prop="product_code" label="型号" width="120" />
          <el-table-column prop="config" label="配置" min-width="250" show-overflow-tooltip />
          <el-table-column prop="stock_qty" label="在库数量" width="100" />
          <el-table-column prop="coded_qty" label="已赋码" width="100">
            <template #default="{ row }">
              <el-tag type="success">{{ row.coded_qty }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="uncoded_qty" label="未赋码" width="100">
            <template #default="{ row }">
              <el-tag :type="row.uncoded_qty > 0 ? 'warning' : 'info'">{{ row.uncoded_qty }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button type="primary" link @click="viewBarcodeDetails(row.product_code)">查看明细</el-button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 已赋码明细 -->
        <h4 style="margin: 0 0 12px 0;">已赋码明细</h4>
        <el-form :inline="true" :model="barcodeDetailSearch" class="search-form">
          <el-form-item label="型号">
            <el-input v-model="barcodeDetailSearch.product_code" placeholder="请输入型号" clearable />
          </el-form-item>
          <el-form-item label="条码">
            <el-input v-model="barcodeDetailSearch.barcode" placeholder="请输入条码" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchBarcodeDetails">搜索</el-button>
            <el-button @click="barcodeDetailSearch.product_code = ''; barcodeDetailSearch.barcode = ''; barcodeDetailPagination.page = 1; fetchBarcodeDetails()">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="barcodeDetailData" v-loading="barcodeDetailLoading" stripe>
          <el-table-column prop="device_no" label="设备编号" width="140" />
          <el-table-column prop="product_code" label="型号" width="120" />
          <el-table-column label="配置" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">{{ row.product?.config }}</template>
          </el-table-column>
          <el-table-column prop="barcode" label="条码" width="180" />
          <el-table-column prop="barcode_bound_at" label="绑定时间" width="170">
            <template #default="{ row }">
              {{ row.barcode_bound_at ? new Date(row.barcode_bound_at).toLocaleString('zh-CN', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
              }).replace(/\//g, '-') : '' }}
            </template>
          </el-table-column>
          <el-table-column prop="barcode_bound_by" label="操作人" width="100" />
          <el-table-column prop="status" label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === 'in_stock' ? 'success' : row.status === 'rented' ? 'warning' : 'info'">
                {{ statusMap[row.status] || row.status }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="barcodeDetailPagination.page" v-model:page-size="barcodeDetailPagination.pageSize" :total="barcodeDetailPagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchBarcodeDetails" @current-change="fetchBarcodeDetails" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑成品' : '成品入库'" width="800px" @open="loadAvailableParts">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="型号" prop="product_code">
              <el-input v-model="form.product_code" placeholder="请输入型号" @input="handleProductCodeInput" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="类型" prop="product_type">
              <el-select v-model="form.product_type" placeholder="请选择类型" style="width: 100%;">
                <el-option label="成品" value="成品" />
                <el-option label="自建" value="自建" />
              </el-select>
            </el-form-item>
          </el-col>

          <!-- 成品类型：显示成品配置输入框 -->
          <el-col :span="24" v-if="form.product_type === '成品'">
            <el-form-item label="成品配置">
              <el-input v-model="form.config" placeholder="请输入成品配置" />
            </el-form-item>
          </el-col>

          <!-- 自建类型：显示配件选择区域 -->
          <template v-if="form.product_type === '自建'">
            <el-col :span="24">
              <el-divider content-position="left">选择配件（从库存中选择）</el-divider>
            </el-col>
            <el-col :span="24">
              <div v-for="(partType, index) in partTypes" :key="partType.key" class="part-row">
                <el-row :gutter="20" align="middle">
                  <el-col :span="4"><span class="part-label">{{ partType.label }}</span></el-col>
                  <el-col :span="11">
                    <el-select v-model="form.selectedParts[partType.key]" placeholder="请选择配件" clearable filterable style="width: 100%;">
                      <el-option v-for="p in getPartsByType(partType.key)" :key="p.part_name" :label="`${p.part_name} (库存: ${p.stock_qty})`" :value="p.part_name" :disabled="p.stock_qty <= 0" />
                    </el-select>
                  </el-col>
                  <el-col :span="4">
                    <el-input-number v-model="form.quantities[partType.key]" :min="1" :max="getMaxQty(partType.key)" style="width: 100%;" />
                  </el-col>
                  <el-col :span="5">
                    <span v-if="form.selectedParts[partType.key]" class="part-price">
                      单价: ¥{{ getPartPrice(partType.key) }}
                    </span>
                  </el-col>
                </el-row>
              </div>
            </el-col>
          </template>
          <el-col :span="12">
            <el-form-item label="实际单价">
              <el-input-number v-model="form.unit_price" :min="0" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="运输成本">
              <el-input-number v-model="form.shipping_fee" :min="0" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手续费">
              <el-input-number v-model="form.handling_fee" :min="0" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="其他费用">
              <el-input-number v-model="form.other_fee" :min="0" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="摘要">
              <el-input v-model="form.summary" placeholder="请输入摘要" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="总金额">
              <el-input-number v-model="form.total_amount" :min="0" :precision="2" style="width: 100%;" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="期初数量">
              <el-input-number v-model="form.initial_qty" :min="0" :disabled="isEdit" style="width: 100%;" />
              <div v-if="isEdit" style="color:#909399;font-size:12px;">期初数量由系统自动计算，不可手动修改</div>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入库数量">
              <el-input-number v-model="form.inbound_qty" :min="0" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>

    <!-- 赋码弹窗 -->
    <el-dialog v-model="barcodeDialogVisible" title="赋码 - 绑定条码" width="500px" @opened="focusBarcodeInput">
      <div style="margin-bottom: 16px;">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="型号">{{ barcodeForm.product_code }}</el-descriptions-item>
          <el-descriptions-item label="配置">{{ barcodeForm.config }}</el-descriptions-item>
          <el-descriptions-item label="可赋码数量">
            <el-tag :type="barcodeForm.available_count > 0 ? 'success' : 'danger'">{{ barcodeForm.available_count }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </div>
      <el-form @submit.prevent>
        <el-form-item label="扫描条码">
          <el-input
            ref="barcodeInputRef"
            v-model="barcodeForm.barcode"
            placeholder="请扫描或输入条码"
            clearable
            @input="handleBarcodeInput"
            @keyup.enter="handleBarcodeEnter"
            :disabled="barcodeForm.available_count <= 0 || barcodeSubmitting"
          />
        </el-form-item>
        <div style="display: flex; align-items: center; justify-content: space-between; margin-top: -8px; margin-bottom: 8px;">
          <div v-if="!scannerMode && inputSource === 'manual' && barcodeForm.barcode" style="color: #e6a23c; font-size: 12px;">
            检测到手工输入，请点击下方"确认绑定"按钮提交
          </div>
          <div v-else></div>
          <el-switch v-model="scannerMode" active-text="扫码枪模式" inactive-text="" size="small" style="flex-shrink: 0;" />
        </div>
      </el-form>
      <div v-if="barcodeHistory.length > 0" style="margin-top: 12px;">
        <h4 style="margin: 0 0 8px 0;">本次已绑定：</h4>
        <el-table :data="barcodeHistory" size="small" max-height="200">
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="barcode" label="条码" />
          <el-table-column prop="device_no" label="设备编号" width="150" />
        </el-table>
      </div>
      <template #footer>
        <el-button @click="barcodeDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="submitBarcode" :loading="barcodeSubmitting" :disabled="!barcodeForm.barcode || barcodeForm.available_count <= 0">确认绑定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch, computed, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getProducts, createProduct, updateProduct, deleteProduct, getProductsInventory, getAssemblyByCode, getAvailableParts, getLastInboundByCode, bindProductBarcode, getProductBarcodeSummary, getProductBarcodeDetails } from '../../api'

// Tab状态
const activeTab = ref('inbound')

// 成品入库相关
const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const tableData = ref([])
const formRef = ref()
const availableParts = ref([])

// 配件类型定义
const partTypes = [
  { key: 'CPU', label: 'CPU（处理器）' },
  { key: '主板', label: '主板' },
  { key: '内存', label: '内存' },
  { key: '显卡', label: '显卡' },
  { key: '硬盘', label: '硬盘' },
  { key: '电源', label: '电源' },
  { key: '机箱', label: '机箱' },
  { key: '散热器', label: '散热器' },
  { key: '显示器', label: '显示器' }
]

const searchForm = reactive({ product_code: '', product_type: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

const initFormData = () => ({
  id: null, product_code: '', product_type: '成品', config: '',
  unit_price: 0, shipping_fee: 0, handling_fee: 0, other_fee: 0,
  summary: '', total_amount: 0, initial_qty: 0, inbound_qty: 0, remark: '',
  selectedParts: { CPU: '', 主板: '', 内存: '', 显卡: '', 硬盘: '', 电源: '', 机箱: '', 散热器: '', 显示器: '' },
  quantities: { CPU: 1, 主板: 1, 内存: 1, 显卡: 1, 硬盘: 1, 电源: 1, 机箱: 1, 散热器: 1, 显示器: 1 }
})

const form = reactive(initFormData())

const rules = {
  product_code: [{ required: true, message: '请输入型号', trigger: 'blur' }],
  product_type: [{ required: true, message: '请选择类型', trigger: 'change' }]
}

// 根据类型获取可用配件（不区分大小写）
const getPartsByType = (type) => {
  const targetType = type.toUpperCase()
  return availableParts.value.filter(p => p.part_type && p.part_type.toUpperCase() === targetType)
}

// 获取配件最大可用数量
const getMaxQty = (type) => {
  const partName = form.selectedParts[type]
  if (!partName) return 99
  const part = availableParts.value.find(p => p.part_name === partName)
  return part ? part.stock_qty : 99
}

// 获取配件单价
const getPartPrice = (type) => {
  const partName = form.selectedParts[type]
  if (!partName) return 0
  const part = availableParts.value.find(p => p.part_name === partName)
  return part ? part.avg_price : 0
}

// 加载可用配件
const loadAvailableParts = async () => {
  try {
    const res = await getAvailableParts()
    availableParts.value = res.data || []
  } catch (e) {
    console.error('Load available parts error:', e)
  }
}

// 根据选择的配件生成自建配置字符串
const generateCustomConfig = () => {
  const parts = []
  for (const type of partTypes) {
    const partName = form.selectedParts[type.key]
    if (partName) {
      parts.push(`${type.key}:${partName} x${form.quantities[type.key] || 1}`)
    }
  }
  return parts.join('; ')
}

// 自动计算总金额: 实际单价 + 运输成本 + 手续费 + 其他费用
const calculateTotalAmount = () => {
  const unitPrice = parseFloat(form.unit_price) || 0
  const shippingFee = parseFloat(form.shipping_fee) || 0
  const handlingFee = parseFloat(form.handling_fee) || 0
  const otherFee = parseFloat(form.other_fee) || 0
  form.total_amount = parseFloat((unitPrice + shippingFee + handlingFee + otherFee).toFixed(2))
}

// 计算自建类型的实际单价（配件数量 × 平均单价之和）
const calculateSelfBuiltUnitPrice = () => {
  if (form.product_type !== '自建') return

  let totalCost = 0
  for (const type of partTypes) {
    const partName = form.selectedParts[type.key]
    if (partName) {
      const part = availableParts.value.find(p => p.part_name === partName)
      if (part) {
        const price = parseFloat(part.avg_price) || 0
        const qty = form.quantities[type.key] || 1
        totalCost += price * qty
      }
    }
  }
  form.unit_price = parseFloat(totalCost.toFixed(2))
}

// 监听相关字段变化，自动计算总金额
watch(() => [form.unit_price, form.shipping_fee, form.handling_fee, form.other_fee], calculateTotalAmount)

// 监听类型变化，重置相关字段并触发查询
watch(() => form.product_type, (newType) => {
  if (newType === '自建') {
    // 切换到自建时，清空成品配置，重置实际单价
    form.config = ''
    form.unit_price = 0
    // 如果有型号，触发查询
    if (form.product_code) {
      handleProductCodeInput()
    } else {
      calculateSelfBuiltUnitPrice()
    }
  } else if (newType === '成品') {
    // 切换到成品时，重置配件选择
    Object.keys(form.selectedParts).forEach(key => form.selectedParts[key] = '')
    Object.keys(form.quantities).forEach(key => form.quantities[key] = 1)
    // 如果有型号，触发查询
    if (form.product_code) {
      handleProductCodeInput()
    }
  }
})

// 监听自建配件选择和数量变化，自动计算实际单价
watch(() => [form.selectedParts, form.quantities], calculateSelfBuiltUnitPrice, { deep: true })

// 防抖定时器
let debounceTimer = null

// 根据型号自动查询装机配件清单和总成本（带防抖）
const handleProductCodeInput = () => {
  // 成品和自建类型都自动查询
  if (!form.product_code) return

  // 清除之前的定时器
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }

  // 设置新的定时器，500ms 后执行查询
  debounceTimer = setTimeout(async () => {
    try {
      // 查询成品入库记录，计算期初数量
      const inboundRes = await getLastInboundByCode(form.product_code)
      if (inboundRes.code === 200 && inboundRes.data) {
        const lastInbound = inboundRes.data
        // 新期初数量 = 上一次期初数量 + 上一次入库数量
        const newInitialQty = (parseFloat(lastInbound.initial_qty) || 0) + (parseFloat(lastInbound.inbound_qty) || 0)
        form.initial_qty = newInitialQty
      } else {
        // 没有入库记录，期初数量为0
        form.initial_qty = 0
      }

      // 查询装机记录
      const res = await getAssemblyByCode(form.product_code)
      if (res.code === 200 && res.data) {
        const assembly = res.data

        // 成品类型：填入实际单价和配置字符串
        if (form.product_type === '成品') {
          if (assembly.total_cost) {
            form.unit_price = parseFloat(assembly.total_cost) || 0
          }
          if (assembly.parts && assembly.parts.length > 0) {
            const partsList = assembly.parts.map(p => `${p.part_type}:${p.part_name} x${p.quantity}`).join('; ')
            form.config = partsList
          }
        }
        // 自建类型：填入实际单价和各个配件选择框
        else if (form.product_type === '自建') {
          if (assembly.total_cost) {
            form.unit_price = parseFloat(assembly.total_cost) || 0
          }
          if (assembly.parts && assembly.parts.length > 0) {
            // 清空现有选择
            Object.keys(form.selectedParts).forEach(key => form.selectedParts[key] = '')
            Object.keys(form.quantities).forEach(key => form.quantities[key] = 1)
            // 填入配件信息
            assembly.parts.forEach(p => {
              const partTypeKey = partTypes.find(pt => pt.key.toUpperCase() === p.part_type?.toUpperCase())?.key
              if (partTypeKey) {
                form.selectedParts[partTypeKey] = p.part_name
                form.quantities[partTypeKey] = p.quantity || 1
              }
            })
          }
        }
      }
    } catch (e) {
      // 如果查询不到不报错，只是不自动填充
      console.log('未找到该型号的记录')
    }
  }, 500)
}

// 成品汇总明细相关
const inventoryLoading = ref(false)
const inventoryData = ref([])
const inventorySearch = reactive({ product_code: '' })
const inventoryPagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 赋码相关
const statusMap = { in_stock: '在库', rented: '已租', repairing: '维修中', scrapped: '报废' }
const barcodeDialogVisible = ref(false)
const barcodeInputRef = ref()
const barcodeForm = reactive({ product_id: null, product_code: '', config: '', available_count: 0, barcode: '' })
const barcodeHistory = ref([])
const barcodeSubmitting = ref(false)

// 扫码枪 vs 手工输入检测
const inputSource = ref('manual') // 'scanner' | 'manual'
const lastKeyTime = ref(0)
const keyCount = ref(0)
const inputStartTime = ref(0) // 首次输入时间戳
const scannerMode = ref(false) // 扫码枪模式开关（开启后 Enter 始终自动提交）

// 赋码汇总
const barcodeSummaryLoading = ref(false)
const barcodeSummaryData = ref([])
const barcodeSearch = reactive({ product_code: '' })

// 赋码明细
const barcodeDetailLoading = ref(false)
const barcodeDetailData = ref([])
const barcodeDetailSearch = reactive({ product_code: '', barcode: '' })
const barcodeDetailPagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 获取成品入库列表
const fetchData = async () => {
  loading.value = true
  try {
    const res = await getProducts({ ...searchForm, page: pagination.page, pageSize: pagination.pageSize })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } finally { loading.value = false }
}

// 获取成品汇总明细
const fetchInventory = async () => {
  inventoryLoading.value = true
  try {
    const res = await getProductsInventory({ ...inventorySearch, page: inventoryPagination.page, pageSize: inventoryPagination.pageSize })
    inventoryData.value = res.data.list
    inventoryPagination.total = res.data.total
  } finally { inventoryLoading.value = false }
}

const resetSearch = () => { searchForm.product_code = ''; searchForm.product_type = ''; pagination.page = 1; fetchData() }
const resetInventorySearch = () => { inventorySearch.product_code = ''; inventoryPagination.page = 1; fetchInventory() }

const handleAdd = () => {
  isEdit.value = false
  Object.assign(form, initFormData())
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(form, initFormData())
  form.id = row.id
  form.product_code = row.product_code
  form.product_type = row.product_type
  form.config = row.config || ''
  form.unit_price = row.unit_price || 0
  form.shipping_fee = row.shipping_fee || 0
  form.handling_fee = row.handling_fee || 0
  form.other_fee = row.other_fee || 0
  form.summary = row.summary || ''
  form.total_amount = row.total_amount || 0
  form.remark = row.remark || ''

  // 编辑时：期初数量 = 该记录当前的库存余量（initial_qty + inbound_qty）
  // 入库数量清空为0，让用户输入本次新增的入库数量
  const currentStock = (parseFloat(row.initial_qty) || 0) + (parseFloat(row.inbound_qty) || 0)
  form.initial_qty = currentStock
  form.inbound_qty = 0

  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  // 如果是自建类型，生成自建配置字符串到config字段
  if (form.product_type === '自建') {
    form.config = generateCustomConfig()
  }

  submitLoading.value = true
  try {
    if (isEdit.value) {
      await updateProduct(form.id, form)
      ElMessage.success('更新成功')
    }
    else { await createProduct(form); ElMessage.success('入库成功') }
    dialogVisible.value = false; fetchData()
    // 如果汇总Tab已加载过，同步刷新
    if (activeTab.value === 'inventory' || inventoryData.value.length > 0) {
      fetchInventory()
    }
  } finally { submitLoading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该成品吗？', '提示', { type: 'warning' })
  await deleteProduct(row.id); ElMessage.success('删除成功'); fetchData()
}

// ========== 赋码功能 ==========

// 打开赋码弹窗
const handleBindBarcode = async (row) => {
  barcodeForm.product_id = row.id
  barcodeForm.product_code = row.product_code
  barcodeForm.config = row.config || ''
  barcodeForm.barcode = ''
  barcodeHistory.value = []

  // 重置输入来源检测状态
  inputSource.value = 'manual'
  lastKeyTime.value = 0
  keyCount.value = 0
  inputStartTime.value = 0

  // 获取可赋码数量
  try {
    const res = await getProductBarcodeSummary({ product_code: row.product_code })
    const summary = res.data?.find(s => s.product_code === row.product_code)
    barcodeForm.available_count = summary ? summary.uncoded_qty : 0
  } catch (e) {
    barcodeForm.available_count = 0
  }

  barcodeDialogVisible.value = true
}

// 聚焦条码输入框
const focusBarcodeInput = () => {
  nextTick(() => {
    barcodeInputRef.value?.focus()
  })
}

// 检测输入来源（扫码枪 vs 手工输入）
const handleBarcodeInput = () => {
  const now = Date.now()

  // 记录首次输入时间
  if (inputStartTime.value === 0) {
    inputStartTime.value = now
  }

  const interval = now - lastKeyTime.value

  if (lastKeyTime.value > 0 && interval < 50) {
    keyCount.value++
  } else {
    keyCount.value = 1
  }
  lastKeyTime.value = now

  // 连续快速按键 >= 4 次判定为扫码枪
  if (keyCount.value >= 4) {
    inputSource.value = 'scanner'
  } else {
    inputSource.value = 'manual'
  }
}

// Enter 键处理
const handleBarcodeEnter = () => {
  // 扫码枪模式开关：开启后 Enter 始终自动提交
  if (scannerMode.value) {
    submitBarcode()
    return
  }

  // 自动检测模式
  if (inputSource.value === 'scanner') {
    submitBarcode()
    return
  }

  // fallback：长度 >= 6 且从首次输入到 Enter 总耗时 < 500ms，视为扫码枪
  const barcode = (barcodeForm.barcode || '').trim()
  const totalElapsed = Date.now() - inputStartTime.value
  if (barcode.length >= 6 && inputStartTime.value > 0 && totalElapsed < 500) {
    submitBarcode()
    return
  }

  if (barcode) {
    ElMessage.info('手工输入请点击"确认绑定"按钮')
  }
}

// 提交赋码
const submitBarcode = async () => {
  if (barcodeSubmitting.value) return
  if (!barcodeForm.barcode || !barcodeForm.barcode.trim()) return
  if (barcodeForm.available_count <= 0) {
    ElMessage.warning('该型号当前无可赋码设备')
    return
  }

  barcodeSubmitting.value = true
  try {
    const res = await bindProductBarcode(barcodeForm.product_id, { barcode: barcodeForm.barcode.trim() })
    ElMessage.success('赋码成功')
    barcodeHistory.value.unshift({
      barcode: barcodeForm.barcode.trim(),
      device_no: res.data?.device_no || ''
    })
    barcodeForm.available_count = Math.max(barcodeForm.available_count - 1, 0)
    barcodeForm.barcode = ''
    inputSource.value = 'manual'
    lastKeyTime.value = 0
    keyCount.value = 0
    inputStartTime.value = 0
    nextTick(() => barcodeInputRef.value?.focus())
  } catch (e) {
    const msg = e.response?.data?.message || '赋码失败'
    ElMessage.error(msg)
    barcodeForm.barcode = ''
    inputSource.value = 'manual'
    lastKeyTime.value = 0
    keyCount.value = 0
    inputStartTime.value = 0
    nextTick(() => barcodeInputRef.value?.focus())
  } finally {
    barcodeSubmitting.value = false
  }
}

// 获取赋码汇总
const fetchBarcodeSummary = async () => {
  barcodeSummaryLoading.value = true
  try {
    const res = await getProductBarcodeSummary({ product_code: barcodeSearch.product_code })
    barcodeSummaryData.value = res.data || []
  } finally { barcodeSummaryLoading.value = false }
}

// 获取赋码明细
const fetchBarcodeDetails = async () => {
  barcodeDetailLoading.value = true
  try {
    const res = await getProductBarcodeDetails({
      ...barcodeDetailSearch,
      page: barcodeDetailPagination.page,
      pageSize: barcodeDetailPagination.pageSize
    })
    barcodeDetailData.value = res.data.list
    barcodeDetailPagination.total = res.data.total
  } finally { barcodeDetailLoading.value = false }
}

// 从汇总跳转到明细
const viewBarcodeDetails = (productCode) => {
  barcodeDetailSearch.product_code = productCode
  barcodeDetailSearch.barcode = ''
  barcodeDetailPagination.page = 1
  fetchBarcodeDetails()
}

// Tab切换时加载对应数据
watch(activeTab, (val) => {
  if (val === 'inbound') fetchData()
  else if (val === 'inventory') fetchInventory()
  else if (val === 'barcode') { fetchBarcodeSummary(); fetchBarcodeDetails() }
})

onMounted(() => fetchData())
</script>

<style scoped>
.tab-header { display: flex; justify-content: flex-end; margin-bottom: 15px; }
.search-form { margin-bottom: 20px; }
.part-row { margin-bottom: 16px; }
.part-label { font-weight: 500; color: #606266; display: inline-block; padding-top: 8px; }
.part-price { color: #67c23a; font-size: 13px; display: inline-block; padding-top: 8px; }
</style>