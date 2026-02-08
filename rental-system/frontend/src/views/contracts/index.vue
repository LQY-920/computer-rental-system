<template>
  <div class="contract-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>合同管理</span>
          <el-button type="primary" @click="handleAdd">新增合同</el-button>
        </div>
      </template>

      <!-- 搜索表单 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="合同编号">
          <el-input v-model="searchForm.contract_no" placeholder="请输入合同编号" clearable />
        </el-form-item>
        <el-form-item label="甲方名称">
          <el-input v-model="searchForm.party_a_name" placeholder="请输入甲方名称" clearable />
        </el-form-item>
        <el-form-item label="合同类型">
          <el-select v-model="searchForm.contract_type" placeholder="全部" clearable style="width: 120px;">
            <el-option label="长租" value="long_term" />
            <el-option label="短租" value="short_term" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 120px;">
            <el-option label="草稿" value="draft" />
            <el-option label="生效" value="active" />
            <el-option label="到期" value="expired" />
            <el-option label="终止" value="terminated" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchData">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 合同列表 -->
      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="contract_no" label="合同编号" width="150" />
        <el-table-column prop="contract_type" label="合同类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.contract_type === 'long_term' ? 'primary' : 'success'">
              {{ row.contract_type === 'long_term' ? '长租' : '短租' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="party_a_name" label="甲方（承租方）" min-width="180" show-overflow-tooltip />
        <el-table-column prop="party_a_contact" label="经办人" width="100" />
        <el-table-column prop="party_a_phone" label="联系电话" width="130" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sign_date" label="签订日期" width="120" />
        <el-table-column label="关联订单" width="100" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.rentalOrders && row.rentalOrders.length" type="primary">{{ row.rentalOrders.length }}单</el-tag>
            <span v-else style="color: #909399;">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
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

    <!-- 新增/编辑合同弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑合同' : '新增合同'" width="800px">
      <div style="color: #909399; font-size: 12px; margin-bottom: 8px;">* 为必填项</div>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" scroll-to-error>
        <el-divider content-position="left">基本信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="合同编号" prop="contract_no">
              <el-input v-model="form.contract_no" placeholder="自动生成" :disabled="isEdit" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="客户" prop="customer_id">
              <el-select v-model="form.customer_id" placeholder="请选择客户" filterable clearable style="width: 100%;" @change="handleCustomerChange">
                <el-option v-for="c in customerList" :key="c.id" :label="c.customer_name" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="合同类型" prop="contract_type">
              <el-select v-model="form.contract_type" style="width: 100%;" @change="handleContractTypeChange">
                <el-option label="长租合同" value="long_term" />
                <el-option label="短租合同" value="short_term" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">甲方（承租方）信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="甲方名称" prop="party_a_name">
              <el-input v-model="form.party_a_name" placeholder="请输入甲方名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="信用代码">
              <el-input v-model="form.party_a_credit_code" placeholder="请输入信用代码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="经办人">
              <el-input v-model="form.party_a_contact" placeholder="请输入经办人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话">
              <el-input v-model="form.party_a_phone" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="身份证号" prop="party_a_id_card">
              <el-input v-model="form.party_a_id_card" placeholder="请输入身份证号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="签订日期">
              <el-date-picker v-model="form.sign_date" type="date" value-format="YYYY-MM-DD" placeholder="请选择签订日期" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="甲方地址">
              <el-input v-model="form.party_a_address" placeholder="请输入甲方地址" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">乙方（出租方）信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="乙方名称">
              <el-input v-model="form.party_b_name" placeholder="成都可易租科技有限公司" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="开户银行">
              <el-input v-model="form.bank_name" placeholder="招商银行成都分行双楠支行" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="银行账号">
              <el-input v-model="form.bank_account" placeholder="128908645610301" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-select v-model="form.status" style="width: 100%;">
                <el-option label="草稿" value="draft" />
                <el-option label="生效" value="active" />
                <el-option label="到期" value="expired" />
                <el-option label="终止" value="terminated" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">关联租赁订单</el-divider>
        <el-form-item label="租赁订单">
          <el-select v-model="form.order_ids" multiple placeholder="请先选择客户和合同类型" style="width: 100%;" :disabled="!form.customer_id || !form.contract_type" :loading="ordersLoading">
            <el-option v-for="o in availableOrders" :key="o.id" :label="`${o.order_no} - ${o.model || ''} (${o.quantity}台)`" :value="o.id" />
          </el-select>
          <div style="color: #909399; font-size: 12px; margin-top: 4px;">仅显示同客户、同类型且未绑定其他合同的订单</div>
        </el-form-item>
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
import { contractApi } from '../../api/contract'
import { getAllCustomers } from '../../api/index'

// 状态映射
const statusMap = {
  draft: { label: '草稿', type: 'info' },
  active: { label: '生效', type: 'success' },
  expired: { label: '到期', type: 'warning' },
  terminated: { label: '终止', type: 'danger' }
}

// 列表数据
const loading = ref(false)
const tableData = ref([])
const searchForm = reactive({ contract_no: '', party_a_name: '', contract_type: '', status: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 客户列表
const customerList = ref([])

// 可关联订单
const availableOrders = ref([])
const ordersLoading = ref(false)

// 表单数据
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitLoading = ref(false)
const formRef = ref()

const defaultForm = {
  id: null, contract_no: '', contract_type: 'long_term', status: 'draft',
  customer_id: null, order_ids: [],
  party_a_name: '', party_a_credit_code: '', party_a_contact: '', party_a_phone: '',
  party_a_id_card: '', party_a_address: '', party_b_name: '成都可易租科技有限公司',
  bank_name: '招商银行成都分行双楠支行', bank_account: '128908645610301', sign_date: ''
}
const form = reactive({ ...defaultForm })

const rules = {
  customer_id: [{ required: true, message: '请选择客户', trigger: 'change' }],
  party_a_name: [{ required: true, message: '请输入甲方名称', trigger: 'blur' }],
  contract_type: [{ required: true, message: '请选择合同类型', trigger: 'change' }],
  party_a_id_card: [{ required: true, message: '请输入身份证号', trigger: 'blur' }]
}

// 获取客户列表
const fetchCustomers = async () => {
  try {
    const res = await getAllCustomers()
    customerList.value = res.data || []
  } catch (e) { console.error(e) }
}

// 获取可关联订单
const fetchAvailableOrders = async () => {
  if (!form.customer_id || !form.contract_type) {
    availableOrders.value = []
    return
  }
  ordersLoading.value = true
  try {
    const params = { customer_id: form.customer_id, contract_type: form.contract_type }
    if (isEdit.value && form.id) params.contract_id = form.id
    const res = await contractApi.getAvailableOrders(params)
    availableOrders.value = res.data || []
  } catch (e) { console.error(e) }
  finally { ordersLoading.value = false }
}

// 客户变更时自动填充甲方名称并刷新可选订单
const handleCustomerChange = (val) => {
  const customer = customerList.value.find(c => c.id === val)
  if (customer) {
    form.party_a_name = customer.customer_name
    form.party_a_phone = customer.phone || ''
    form.party_a_contact = customer.contact_person || ''
    form.party_a_address = customer.address || ''
  }
  form.order_ids = []
  fetchAvailableOrders()
}

// 合同类型变更时刷新可选订单
const handleContractTypeChange = () => {
  form.order_ids = []
  fetchAvailableOrders()
}

// 获取列表
const fetchData = async () => {
  loading.value = true
  try {
    const res = await contractApi.getList({ ...searchForm, page: pagination.page, pageSize: pagination.pageSize })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } finally { loading.value = false }
}

const resetSearch = () => {
  Object.assign(searchForm, { contract_no: '', party_a_name: '', contract_type: '', status: '' })
  pagination.page = 1
  fetchData()
}

const handleAdd = () => {
  isEdit.value = false
  Object.assign(form, { ...defaultForm, order_ids: [] })
  availableOrders.value = []
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  isEdit.value = true
  Object.assign(form, {
    ...defaultForm,
    ...row,
    order_ids: (row.rentalOrders || []).map(o => o.id)
  })
  await fetchAvailableOrders()
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    ElMessage.warning('请先完善必填项')
    return
  }
  submitLoading.value = true
  try {
    const submitData = { ...form }
    // sign_date 清洗：空字符串 / Invalid date 标准化为 null，避免 MySQL 日期错误
    if (!submitData.sign_date || submitData.sign_date === 'Invalid date' || submitData.sign_date === 'Invalid Date') {
      submitData.sign_date = null
    }
    if (isEdit.value) {
      await contractApi.update(form.id, submitData)
      ElMessage.success('更新成功')
    } else {
      await contractApi.create(submitData)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    fetchData()
  } catch (e) {
    // 后端返回的业务错误提示
    const msg = e?.response?.data?.message || e?.data?.message || '操作失败'
    ElMessage.error(msg)
  } finally { submitLoading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该合同吗？关联的租赁订单将被解绑（不会删除订单）。', '提示', { type: 'warning' })
  await contractApi.delete(row.id)
  ElMessage.success('删除成功')
  fetchData()
}

const handleExport = async (row) => {
  try {
    const res = await contractApi.export(row.id)
    const blob = new Blob([res], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `合同_${row.contract_no}.docx`
    a.click()
    window.URL.revokeObjectURL(url)
  } catch (e) { ElMessage.error('导出失败') }
}

onMounted(() => {
  fetchData()
  fetchCustomers()
})
</script>

<style scoped>
.card-header { display: flex; justify-content: space-between; align-items: center; }
.search-form { margin-bottom: 20px; }
</style>

