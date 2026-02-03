<template>
  <div class="customers-page">
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 长租客户 Tab -->
      <el-tab-pane label="长租客户" name="long">
        <div class="tab-header">
          <el-button type="primary" @click="handleAdd('long')">新增长租客户</el-button>
        </div>
        <el-form :inline="true" :model="searchForm" class="search-form">
          <el-form-item label="客户名称">
            <el-input v-model="searchForm.customer_name" placeholder="请输入客户名称" clearable />
          </el-form-item>
          <el-form-item label="对接人">
            <el-input v-model="searchForm.contact_person" placeholder="请输入对接人" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchData">搜索</el-button>
            <el-button @click="resetSearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="tableData" v-loading="loading" stripe>
          <el-table-column prop="customer_name" label="客户名称" min-width="150" />
          <el-table-column prop="contact_person" label="对接人" width="100" />
          <el-table-column prop="phone" label="联系电话" width="130" />
          <el-table-column prop="address" label="地址" min-width="180" show-overflow-tooltip />
          <el-table-column prop="contract_no" label="合同编号" width="130" />
          <el-table-column prop="tax_no" label="税号" width="180" show-overflow-tooltip />
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchData" @current-change="fetchData" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>

      <!-- 短租客户 Tab -->
      <el-tab-pane label="短租客户" name="short">
        <div class="tab-header">
          <el-button type="primary" @click="handleAdd('short')">新增短租客户</el-button>
        </div>
        <el-form :inline="true" :model="shortSearchForm" class="search-form">
          <el-form-item label="客户名称">
            <el-input v-model="shortSearchForm.customer_name" placeholder="请输入客户名称" clearable />
          </el-form-item>
          <el-form-item label="对接人">
            <el-input v-model="shortSearchForm.contact_person" placeholder="请输入对接人" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchShortData">搜索</el-button>
            <el-button @click="resetShortSearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="shortTableData" v-loading="shortLoading" stripe>
          <el-table-column prop="customer_name" label="客户名称" min-width="150" />
          <el-table-column prop="contact_person" label="对接人" width="100" />
          <el-table-column prop="phone" label="联系电话" width="130" />
          <el-table-column prop="address" label="地址" min-width="180" show-overflow-tooltip />
          <el-table-column prop="contract_no" label="合同编号" width="130" />
          <el-table-column prop="tax_no" label="税号" width="180" show-overflow-tooltip />
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="shortPagination.page" v-model:page-size="shortPagination.pageSize" :total="shortPagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchShortData" @current-change="fetchShortData" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="客户名称" prop="customer_name">
              <el-input v-model="form.customer_name" placeholder="请输入客户名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="对接人" prop="contact_person">
              <el-input v-model="form.contact_person" placeholder="请输入对接人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="phone">
              <el-input v-model="form.phone" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="合同编号">
              <el-input v-model="form.contract_no" placeholder="请输入合同编号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="税号">
              <el-input v-model="form.tax_no" placeholder="请输入税号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-select v-model="form.status" style="width: 100%;">
                <el-option label="正常" value="active" />
                <el-option label="停用" value="inactive" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="地址">
              <el-input v-model="form.address" placeholder="请输入地址" />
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../../api'

// Tab状态
const activeTab = ref('long')

// 长租客户相关
const loading = ref(false)
const tableData = ref([])
const searchForm = reactive({ customer_name: '', contact_person: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 短租客户相关
const shortLoading = ref(false)
const shortTableData = ref([])
const shortSearchForm = reactive({ customer_name: '', contact_person: '' })
const shortPagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 表单相关
const submitLoading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()

const form = reactive({
  id: null, customer_name: '', contact_person: '', phone: '', address: '',
  contract_no: '', tax_no: '', remark: '', status: 'active', rental_type: 'long'
})

const rules = {
  customer_name: [{ required: true, message: '请输入客户名称', trigger: 'blur' }]
}

// 弹窗标题
const dialogTitle = computed(() => {
  if (isEdit.value) return '编辑客户'
  return form.rental_type === 'long' ? '新增长租客户' : '新增短租客户'
})

// 获取长租客户列表
const fetchData = async () => {
  loading.value = true
  try {
    const res = await getCustomers({ ...searchForm, rental_type: 'long', page: pagination.page, pageSize: pagination.pageSize })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } finally { loading.value = false }
}

// 获取短租客户列表
const fetchShortData = async () => {
  shortLoading.value = true
  try {
    const res = await getCustomers({ ...shortSearchForm, rental_type: 'short', page: shortPagination.page, pageSize: shortPagination.pageSize })
    shortTableData.value = res.data.list
    shortPagination.total = res.data.total
  } finally { shortLoading.value = false }
}

const resetSearch = () => { searchForm.customer_name = ''; searchForm.contact_person = ''; pagination.page = 1; fetchData() }
const resetShortSearch = () => { shortSearchForm.customer_name = ''; shortSearchForm.contact_person = ''; shortPagination.page = 1; fetchShortData() }

const handleAdd = (type) => {
  isEdit.value = false
  Object.assign(form, {
    id: null, customer_name: '', contact_person: '', phone: '', address: '',
    contract_no: '', tax_no: '', remark: '', status: 'active', rental_type: type
  })
  dialogVisible.value = true
}

const handleEdit = (row) => { isEdit.value = true; Object.assign(form, row); dialogVisible.value = true }

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    if (isEdit.value) {
      await updateCustomer(form.id, form); ElMessage.success('更新成功')
    } else {
      await createCustomer(form); ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    if (form.rental_type === 'long') fetchData()
    else fetchShortData()
  } finally { submitLoading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该客户吗？', '提示', { type: 'warning' })
  await deleteCustomer(row.id); ElMessage.success('删除成功')
  if (activeTab.value === 'long') fetchData()
  else fetchShortData()
}

// Tab切换时加载对应数据
watch(activeTab, (val) => {
  if (val === 'long') fetchData()
  else if (val === 'short') fetchShortData()
})

onMounted(() => fetchData())
</script>

<style scoped>
.tab-header { display: flex; justify-content: flex-end; margin-bottom: 15px; }
.search-form { margin-bottom: 20px; }
</style>