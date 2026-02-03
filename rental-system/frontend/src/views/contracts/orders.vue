<template>
  <div class="orders-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>合同订单管理 {{ contractNo ? `- 合同: ${contractNo}` : '' }}</span>
          <div>
            <el-button @click="goBack">返回合同列表</el-button>
            <el-button type="primary" @click="handleAdd">新增订单</el-button>
          </div>
        </div>
      </template>

      <!-- 搜索表单 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="订单编号">
          <el-input v-model="searchForm.order_no" placeholder="请输入订单编号" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 120px;">
            <el-option label="待确认" value="pending" />
            <el-option label="已确认" value="confirmed" />
            <el-option label="已完成" value="completed" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchData">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 订单列表 -->
      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="order_no" label="订单编号" width="150" />
        <el-table-column prop="receiver_name" label="收货主体" min-width="150" show-overflow-tooltip />
        <el-table-column prop="delivery_address" label="交付地址" min-width="180" show-overflow-tooltip />
        <el-table-column prop="contact_person" label="联系人" width="100" />
        <el-table-column prop="contact_phone" label="联系电话" width="130" />
        <el-table-column prop="total_rent" label="租金合计" width="100">
          <template #default="{ row }">¥{{ row.total_rent || 0 }}</template>
        </el-table-column>
        <el-table-column prop="total_deposit" label="押金合计" width="100">
          <template #default="{ row }">¥{{ row.total_deposit || 0 }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="success" link @click="handleExport(row)">导出</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination 
        v-model:current-page="pagination.page" 
        v-model:page-size="pagination.pageSize" 
        :total="pagination.total" 
        :page-sizes="[10, 20, 50]" 
        layout="total, sizes, prev, pager, next" 
        @size-change="fetchData" 
        @current-change="fetchData" 
        style="margin-top: 20px; justify-content: flex-end;" 
      />
    </el-card>

    <!-- 新增/编辑订单弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑订单' : '新增订单'" width="900px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="订单编号">
              <el-input v-model="form.order_no" placeholder="自动生成" :disabled="isEdit" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="关联合同" prop="contract_id">
              <el-select v-model="form.contract_id" style="width: 100%;" :disabled="!!contractId">
                <el-option v-for="c in contractList" :key="c.id" :label="c.contract_no" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="收货主体" prop="receiver_name">
              <el-input v-model="form.receiver_name" placeholder="请输入收货主体" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系人">
              <el-input v-model="form.contact_person" placeholder="请输入联系人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话">
              <el-input v-model="form.contact_phone" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="租赁期限">
              <el-input v-model="form.rental_period" placeholder="请输入租赁期限" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="交付地址">
              <el-input v-model="form.delivery_address" placeholder="请输入交付地址" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否含税">
              <el-switch v-model="form.is_tax_included" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="税率(%)">
              <el-input-number v-model="form.tax_rate" :min="0" :max="100" :precision="2" />
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 商品明细 -->
        <el-divider content-position="left">商品明细</el-divider>
        <el-button type="primary" size="small" @click="addItem" style="margin-bottom: 10px;">添加商品</el-button>
        <el-table :data="form.items" border size="small">
          <el-table-column label="类型及价值" min-width="150">
            <template #default="{ row }">
              <el-input v-model="row.device_type" size="small" placeholder="如: sr125,价值5000元" />
            </template>
          </el-table-column>
          <el-table-column label="数量" width="80">
            <template #default="{ row }">
              <el-input-number v-model="row.quantity" size="small" :min="1" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="单价(元/月)" width="120">
            <template #default="{ row }">
              <el-input-number v-model="row.unit_price" size="small" :min="0" :precision="2" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="付款方式" width="100">
            <template #default="{ row }">
              <el-select v-model="row.payment_type" size="small">
                <el-option label="月付" value="月付" />
                <el-option label="季付" value="季付" />
                <el-option label="半年付" value="半年付" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="租金" width="100">
            <template #default="{ row }">
              <el-input-number v-model="row.rent" size="small" :min="0" :precision="2" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="押金" width="100">
            <template #default="{ row }">
              <el-input-number v-model="row.deposit" size="small" :min="0" :precision="2" controls-position="right" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="60">
            <template #default="{ $index }">
              <el-button type="danger" link size="small" @click="removeItem($index)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { contractApi, contractOrderApi } from '../../api/contract'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

const contractId = computed(() => route.query.contract_id)
const contractNo = ref('')

// 状态映射
const statusMap = {
  pending: { label: '待确认', type: 'info' },
  confirmed: { label: '已确认', type: 'success' },
  completed: { label: '已完成', type: 'primary' }
}

// 合同列表（用于选择）
const contractList = ref([])

// 列表数据
const loading = ref(false)
const tableData = ref([])
const searchForm = reactive({ order_no: '', status: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 表单数据
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitLoading = ref(false)
const formRef = ref()

const defaultForm = {
  id: null, order_no: '', contract_id: null, receiver_name: '', delivery_address: '',
  contact_person: '', contact_phone: '', rental_period: '', is_tax_included: true,
  tax_rate: 1, items: []
}
const form = reactive({ ...defaultForm, items: [] })

const rules = {
  contract_id: [{ required: true, message: '请选择关联合同', trigger: 'change' }],
  receiver_name: [{ required: true, message: '请输入收货主体', trigger: 'blur' }]
}

// 获取列表
const fetchData = async () => {
  loading.value = true
  try {
    const params = { ...searchForm, page: pagination.page, pageSize: pagination.pageSize }
    if (contractId.value) params.contract_id = contractId.value
    const res = await contractOrderApi.getList(params)
    tableData.value = res.data.list
    pagination.total = res.data.total
  } finally { loading.value = false }
}

// 获取合同列表
const fetchContracts = async () => {
  try {
    const res = await contractApi.getList({ pageSize: 1000 })
    contractList.value = res.data.list
    if (contractId.value) {
      const contract = contractList.value.find(c => c.id == contractId.value)
      if (contract) contractNo.value = contract.contract_no
    }
  } catch (e) { console.error(e) }
}

const resetSearch = () => {
  Object.assign(searchForm, { order_no: '', status: '' })
  pagination.page = 1
  fetchData()
}

const goBack = () => router.push('/contracts')

const handleAdd = () => {
  isEdit.value = false
  Object.assign(form, { ...defaultForm, items: [], contract_id: contractId.value ? Number(contractId.value) : null })
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  isEdit.value = true
  try {
    const res = await contractOrderApi.getDetail(row.id)
    Object.assign(form, res.data)
    if (!form.items) form.items = []
  } catch (e) { ElMessage.error('获取详情失败') }
  dialogVisible.value = true
}

const addItem = () => {
  form.items.push({ device_type: '', quantity: 1, unit_price: 0, payment_type: '月付', rent: 0, deposit: 0 })
}

const removeItem = (index) => form.items.splice(index, 1)

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    if (isEdit.value) {
      await contractOrderApi.update(form.id, form)
      ElMessage.success('更新成功')
    } else {
      await contractOrderApi.create(form)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    fetchData()
  } finally { submitLoading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该订单吗？', '提示', { type: 'warning' })
  await contractOrderApi.delete(row.id)
  ElMessage.success('删除成功')
  fetchData()
}

const handleExport = async (row) => {
  try {
    const res = await contractOrderApi.export(row.id)
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `订单_${row.order_no}.docx`
    a.click()
    window.URL.revokeObjectURL(url)
  } catch (e) { ElMessage.error('导出失败') }
}

onMounted(() => { fetchContracts(); fetchData() })
</script>

<style scoped>
.card-header { display: flex; justify-content: space-between; align-items: center; }
.search-form { margin-bottom: 20px; }
</style>

