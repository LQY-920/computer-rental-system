<template>
  <div class="assemblies-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>装机管理</span>
          <el-button type="primary" @click="handleAdd">新增装机</el-button>
        </div>
      </template>
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="型号">
          <el-input v-model="searchForm.assembly_code" placeholder="请输入型号" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchData">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="assembly_code" label="型号" width="120" />
        <el-table-column label="配件清单" min-width="300">
          <template #default="{ row }">
            <div v-if="row.parts && row.parts.length">
              <el-tag v-for="p in row.parts" :key="p.id" size="small" style="margin: 2px;">
                {{ p.part_type }}: {{ p.part_name }} x{{ p.quantity }}
              </el-tag>
            </div>
            <span v-else class="text-muted">暂无配件</span>
          </template>
        </el-table-column>
        <el-table-column prop="total_cost" label="总成本" width="100">
          <template #default="{ row }">¥{{ row.total_cost || 0 }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize"
        :total="pagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next"
        @size-change="fetchData" @current-change="fetchData" style="margin-top: 20px; justify-content: flex-end;" />
    </el-card>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑装机' : '新增装机'" width="900px" @open="loadAvailableParts">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="型号" prop="assembly_code">
              <el-input v-model="form.assembly_code" placeholder="请输入型号" />
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 配件选择区域 -->
        <el-divider content-position="left">选择配件（从库存中选择）</el-divider>
        <div v-for="(partType, index) in partTypes" :key="partType.key" class="part-row">
          <el-row :gutter="10" align="middle">
            <el-col :span="4"><span class="part-label">{{ partType.label }}</span></el-col>
            <el-col :span="12">
              <el-select v-model="form.selectedParts[partType.key]" placeholder="请选择配件" clearable filterable style="width: 100%;">
                <el-option v-for="p in getPartsByType(partType.key)" :key="p.part_name" :label="`${p.part_name} (库存: ${p.stock_qty})`" :value="p.part_name" :disabled="p.stock_qty <= 0" />
              </el-select>
            </el-col>
            <el-col :span="4">
              <el-input-number v-model="form.quantities[partType.key]" :min="1" :max="getMaxQty(partType.key)" size="small" />
            </el-col>
            <el-col :span="4">
              <span v-if="form.selectedParts[partType.key]" class="part-price">
                单价: ¥{{ getPartPrice(partType.key) }}
              </span>
            </el-col>
          </el-row>
        </div>

        <el-row :gutter="20" style="margin-top: 20px;">
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="24">
            <el-form-item label="预估总成本">
              <span class="total-cost">¥{{ calculateTotalCost() }}</span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAssemblies, createAssembly, updateAssembly, deleteAssembly, getAvailableParts } from '../../api'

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

const searchForm = reactive({ assembly_code: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

const initFormData = () => ({
  id: null,
  assembly_code: '',
  remark: '',
  selectedParts: { CPU: '', 主板: '', 内存: '', 显卡: '', 硬盘: '', 电源: '', 机箱: '', 散热器: '', 显示器: '' },
  quantities: { CPU: 1, 主板: 1, 内存: 1, 显卡: 1, 硬盘: 1, 电源: 1, 机箱: 1, 散热器: 1, 显示器: 1 }
})

const form = reactive(initFormData())

const rules = {
  assembly_code: [{ required: true, message: '请输入装机编码', trigger: 'blur' }]
}

// 根据类型获取可用配件（不区分大小写）
const getPartsByType = (type) => {
  const targetType = type.toUpperCase()
  return availableParts.value.filter(p => p.part_type && p.part_type.toUpperCase() === targetType)
}

// 获取配件最大可用数量
const getMaxQty = (type) => {
  const partName = form.selectedParts[type]
  if (!partName) return 1
  const part = availableParts.value.find(p => p.part_name === partName)
  return part ? part.stock_qty : 1
}

// 获取配件单价
const getPartPrice = (type) => {
  const partName = form.selectedParts[type]
  if (!partName) return 0
  const part = availableParts.value.find(p => p.part_name === partName)
  return part ? part.avg_price : 0
}

// 计算总成本
const calculateTotalCost = () => {
  let total = 0
  for (const type of partTypes) {
    const partName = form.selectedParts[type.key]
    if (partName) {
      total += getPartPrice(type.key) * (form.quantities[type.key] || 1)
    }
  }
  return total.toFixed(2)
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

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getAssemblies({ ...searchForm, page: pagination.page, pageSize: pagination.pageSize })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } finally { loading.value = false }
}

const resetSearch = () => { searchForm.assembly_code = ''; pagination.page = 1; fetchData() }

const handleAdd = () => {
  isEdit.value = false
  Object.assign(form, initFormData())
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(form, initFormData())
  form.id = row.id
  form.assembly_code = row.assembly_code
  form.remark = row.remark
  // 还原配件选择
  if (row.parts) {
    for (const p of row.parts) {
      form.selectedParts[p.part_type] = p.part_name
      form.quantities[p.part_type] = p.quantity
    }
  }
  dialogVisible.value = true
}

// 构建提交数据
const buildSubmitData = () => {
  const parts = []
  for (const type of partTypes) {
    const partName = form.selectedParts[type.key]
    if (partName) {
      parts.push({
        part_name: partName,
        part_type: type.key,
        quantity: form.quantities[type.key] || 1,
        unit_price: getPartPrice(type.key)
      })
    }
  }
  return {
    assembly_code: form.assembly_code,
    remark: form.remark,
    parts
  }
}

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    const data = buildSubmitData()
    if (isEdit.value) { await updateAssembly(form.id, data); ElMessage.success('更新成功') }
    else { await createAssembly(data); ElMessage.success('创建成功') }
    dialogVisible.value = false; fetchData()
  } catch (e) {
    if (e.response?.data?.errors) {
      ElMessage.error(e.response.data.errors.map(err => err.message).join(', '))
    }
  } finally { submitLoading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该装机记录吗？删除后将恢复相关配件库存', '提示', { type: 'warning' })
  await deleteAssembly(row.id); ElMessage.success('删除成功'); fetchData()
}

onMounted(() => fetchData())
</script>

<style scoped>
.card-header { display: flex; justify-content: space-between; align-items: center; }
.search-form { margin-bottom: 20px; }
.part-row { margin-bottom: 12px; }
.part-label { font-weight: 500; color: #606266; }
.part-price { color: #67c23a; font-size: 12px; }
.total-cost { font-size: 18px; font-weight: bold; color: #409eff; }
.text-muted { color: #909399; font-size: 12px; }
</style>

