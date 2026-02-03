<template>
  <div class="parts-page">
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 配件入库 Tab -->
      <el-tab-pane label="配件入库" name="inbound">
        <div class="tab-header">
          <el-button type="primary" @click="handleAdd">配件入库</el-button>
        </div>
        <el-form :inline="true" :model="searchForm" class="search-form">
          <el-form-item label="配件名称">
            <el-input v-model="searchForm.part_name" placeholder="请输入配件名称" clearable />
          </el-form-item>
          <el-form-item label="配件类型">
            <el-select v-model="searchForm.part_type" placeholder="请选择类型" clearable style="width: 180px;">
              <el-option v-for="t in partTypes" :key="t.id" :label="t.type_name" :value="t.type_name" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchData">搜索</el-button>
            <el-button @click="resetSearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="tableData" v-loading="loading" stripe>
          <el-table-column prop="inbound_date" label="入库时间" width="170">
            <template #default="{ row }">{{ row.inbound_date ? new Date(row.inbound_date).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(/\//g, '-') : '' }}</template>
          </el-table-column>
          <el-table-column prop="part_name" label="配件名称" min-width="120" />
          <el-table-column prop="part_type" label="类型" width="80" />
          <el-table-column prop="initial_qty" label="期初数量" width="80" />
          <el-table-column prop="inbound_qty" label="入库数量" width="80" />
          <el-table-column prop="unit_price" label="单价" width="80" />
          <el-table-column prop="shipping_fee" label="运输成本" width="90" />
          <el-table-column prop="handling_fee" label="手续费" width="80" />
          <el-table-column prop="other_fee" label="其他费用" width="90" />
          <el-table-column prop="amount" label="金额" width="100" />
          <el-table-column prop="supplier" label="供应商" width="100" />
          <el-table-column prop="handler" label="经手人" width="80" />
          <el-table-column prop="payment_method" label="支付方式" width="80" />
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
              <el-button type="warning" link @click="handleScrap(row)">报废</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchData" @current-change="fetchData" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>

      <!-- 配件明细汇总 Tab -->
      <el-tab-pane label="配件明细汇总" name="inventory">
        <el-form :inline="true" :model="inventorySearch" class="search-form">
          <el-form-item label="配件名称">
            <el-input v-model="inventorySearch.part_name" placeholder="请输入配件名称" clearable />
          </el-form-item>
          <el-form-item label="配件类型">
            <el-select v-model="inventorySearch.part_type" placeholder="请选择类型" clearable style="width: 180px;">
              <el-option v-for="t in partTypes" :key="t.id" :label="t.type_name" :value="t.type_name" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchInventory">搜索</el-button>
            <el-button @click="resetInventorySearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="inventoryData" v-loading="inventoryLoading" stripe>
          <el-table-column prop="part_name" label="配件名称" min-width="120" />
          <el-table-column prop="part_type" label="类型" width="80" />
          <el-table-column prop="initial_qty" label="期初数量" width="80" />
          <el-table-column prop="inbound_qty" label="入库数量" width="80" />
          <el-table-column prop="used_qty" label="成品使用" width="80" />
          <el-table-column prop="sold_qty" label="出售使用" width="80" />
          <el-table-column prop="scrap_qty" label="报废配件" width="80" />
          <el-table-column prop="stock_qty" label="库存余量" width="80">
            <template #default="{ row }">
              <el-tag :type="row.is_warning ? 'danger' : 'success'">{{ row.stock_qty }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="total_amount" label="总金额" width="100" />
          <el-table-column prop="avg_price" label="平均单价" width="100" />
        </el-table>
        <el-pagination v-model:current-page="inventoryPagination.page" v-model:page-size="inventoryPagination.pageSize" :total="inventoryPagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchInventory" @current-change="fetchInventory" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>

      <!-- 配件类型 Tab -->
      <el-tab-pane label="配件类型" name="types">
        <div class="tab-header">
          <el-button type="primary" @click="handleAddType">新增类型</el-button>
        </div>
        <el-table :data="typeTableData" v-loading="typeLoading" stripe>
          <el-table-column prop="type_name" label="类型名称" />
          <el-table-column prop="created_at" label="创建时间" width="180">
            <template #default="{ row }">{{ row.created_at ? new Date(row.created_at).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(/\//g, '-') : '' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleEditType(row)">编辑</el-button>
              <el-button type="danger" link @click="handleDeleteType(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="typePagination.page" v-model:page-size="typePagination.pageSize" :total="typePagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchTypes" @current-change="fetchTypes" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>

      <!-- 配件零售 Tab -->
      <el-tab-pane label="配件零售" name="retail">
        <div class="tab-header">
          <el-button type="primary" @click="handleAddSale">新建零售订单</el-button>
        </div>
        <el-form :inline="true" :model="saleSearchForm" class="search-form">
          <el-form-item label="配件名称">
            <el-input v-model="saleSearchForm.part_name" placeholder="请输入配件名称" clearable />
          </el-form-item>
          <el-form-item label="配件类型">
            <el-select v-model="saleSearchForm.part_type" placeholder="请选择类型" clearable style="width: 180px;">
              <el-option v-for="t in partTypes" :key="t.id" :label="t.type_name" :value="t.type_name" />
            </el-select>
          </el-form-item>
          <el-form-item label="客户">
            <el-input v-model="saleSearchForm.customer_name" placeholder="请输入客户名称" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchSales">搜索</el-button>
            <el-button @click="resetSaleSearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="salesData" v-loading="salesLoading" stripe>
          <el-table-column prop="sale_no" label="零售单号" width="130" />
          <el-table-column prop="sale_date" label="售出时间" width="160">
            <template #default="{ row }">{{ row.sale_date ? new Date(row.sale_date).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(/\//g, '-') : '' }}</template>
          </el-table-column>
          <el-table-column prop="part_name" label="配件名称" min-width="120" />
          <el-table-column prop="part_type" label="类型" width="80" />
          <el-table-column prop="quantity" label="数量" width="70" />
          <el-table-column prop="unit_price" label="单价" width="80" />
          <el-table-column prop="total_amount" label="总金额" width="100" />
          <el-table-column prop="customer_name" label="客户" width="100" />
          <el-table-column prop="payment_method" label="支付方式" width="90" />
          <el-table-column prop="handler" label="经手人" width="80" />
          <el-table-column prop="profit" label="利润" width="80">
            <template #default="{ row }">
              <span :style="{ color: row.profit >= 0 ? '#67c23a' : '#f56c6c' }">{{ row.profit }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="备注" min-width="100" show-overflow-tooltip />
        </el-table>
        <el-pagination v-model:current-page="salesPagination.page" v-model:page-size="salesPagination.pageSize" :total="salesPagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchSales" @current-change="fetchSales" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>

      <!-- 配件报废明细 Tab -->
      <el-tab-pane label="配件报废明细" name="scraps">
        <div class="tab-header">
          <el-button type="primary" @click="handleAddScrap">新建报废</el-button>
        </div>
        <el-form :inline="true" :model="scrapSearchForm" class="search-form">
          <el-form-item label="配件名称">
            <el-input v-model="scrapSearchForm.part_name" placeholder="请输入配件名称" clearable />
          </el-form-item>
          <el-form-item label="配件类型">
            <el-select v-model="scrapSearchForm.part_type" placeholder="请选择类型" clearable style="width: 180px;">
              <el-option v-for="t in partTypes" :key="t.id" :label="t.type_name" :value="t.type_name" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="fetchScraps">搜索</el-button>
            <el-button @click="resetScrapSearch">重置</el-button>
          </el-form-item>
        </el-form>
        <el-table :data="scrapsData" v-loading="scrapsLoading" stripe>
          <el-table-column prop="scrap_no" label="报废单号" width="130" />
          <el-table-column prop="scrap_date" label="报废时间" width="160">
            <template #default="{ row }">{{ row.scrap_date ? new Date(row.scrap_date).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(/\//g, '-') : '' }}</template>
          </el-table-column>
          <el-table-column prop="part_name" label="配件名称" min-width="120" />
          <el-table-column prop="part_type" label="类型" width="80" />
          <el-table-column prop="stock_before" label="报废前库存" width="100" />
          <el-table-column prop="quantity" label="报废数量" width="100" />
          <el-table-column prop="stock_after" label="报废后库存" width="100" />
          <el-table-column prop="handler" label="经手人" width="80" />
          <el-table-column prop="reason" label="报废原因" min-width="120" show-overflow-tooltip />
          <el-table-column prop="remark" label="备注" min-width="100" show-overflow-tooltip />
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button type="danger" link @click="handleDeleteScrap(row)">取消报废</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="scrapsPagination.page" v-model:page-size="scrapsPagination.pageSize" :total="scrapsPagination.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" @size-change="fetchScraps" @current-change="fetchScraps" style="margin-top: 20px; justify-content: flex-end;" />
      </el-tab-pane>
    </el-tabs>

    <!-- 配件入库/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑配件' : '配件入库'" width="700px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="配件名称" prop="part_name">
              <el-input v-model="form.part_name" placeholder="请输入配件名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="配件类型" prop="part_type">
              <el-select v-model="form.part_type" placeholder="请选择类型" style="width: 100%;">
                <el-option v-for="t in partTypes" :key="t.id" :label="t.type_name" :value="t.type_name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="期初数量">
              <el-input-number v-model="form.initial_qty" :min="0" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入库数量" prop="inbound_qty">
              <el-input-number v-model="form.inbound_qty" :min="0" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单价" prop="unit_price">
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
            <el-form-item label="供应商">
              <el-input v-model="form.supplier" placeholder="请输入供应商" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="经手人">
              <el-input v-model="form.handler" placeholder="请输入经手人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="支付方式">
              <el-select v-model="form.payment_method" placeholder="请选择支付方式" style="width: 100%;">
                <el-option label="支付宝" value="支付宝" />
                <el-option label="微信" value="微信" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="摘要">
              <el-input v-model="form.summary" placeholder="请输入摘要" />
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

    <!-- 配件类型对话框 -->
    <el-dialog v-model="typeDialogVisible" :title="isEditType ? '编辑类型' : '新增类型'" width="400px">
      <el-form ref="typeFormRef" :model="typeForm" :rules="typeRules" label-width="80px">
        <el-form-item label="类型名称" prop="type_name">
          <el-input v-model="typeForm.type_name" placeholder="请输入类型名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="typeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleTypeSubmit" :loading="typeSubmitLoading">确定</el-button>
      </template>
    </el-dialog>

    <!-- 配件零售对话框 -->
    <el-dialog v-model="saleDialogVisible" title="新建零售订单" width="600px">
      <el-form ref="saleFormRef" :model="saleForm" :rules="saleRules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="配件" prop="part_name">
              <el-select v-model="saleForm.part_name" placeholder="请选择配件" filterable style="width: 100%;" @change="handlePartChange">
                <el-option v-for="p in availableParts" :key="p.part_name" :label="`${p.part_name} (库存:${p.stock_qty})`" :value="p.part_name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="类型">
              <el-input v-model="saleForm.part_type" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="库存余量">
              <el-input v-model="saleForm.stock_qty" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="平均成本">
              <el-input v-model="saleForm.avg_price" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="售出数量" prop="quantity">
              <el-input-number v-model="saleForm.quantity" :min="1" :max="saleForm.max_quantity" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="销售单价" prop="unit_price">
              <el-input-number v-model="saleForm.unit_price" :min="0" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="预计总金额">
              <el-input :value="`¥${(saleForm.quantity * saleForm.unit_price).toFixed(2)}`" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="预计利润">
              <el-input :value="`¥${((saleForm.quantity * saleForm.unit_price) - (saleForm.quantity * (parseFloat(saleForm.avg_price) || 0))).toFixed(2)} (利润率: ${saleForm.unit_price > 0 ? (((saleForm.unit_price - (parseFloat(saleForm.avg_price) || 0)) / saleForm.unit_price * 100).toFixed(1)) : 0}%)`" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="客户名称" prop="customer_name">
              <el-select v-model="saleForm.customer_name" placeholder="请选择或输入客户" filterable allow-create default-first-option style="width: 100%;">
                <el-option v-for="c in customers" :key="c.id" :label="c.customer_name" :value="c.customer_name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="支付方式" prop="payment_method">
              <el-select v-model="saleForm.payment_method" placeholder="请选择支付方式" style="width: 100%;">
                <el-option label="支付宝" value="支付宝" />
                <el-option label="微信" value="微信" />
                <el-option label="现金" value="现金" />
                <el-option label="银行转账" value="银行转账" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="经手人" prop="handler">
              <el-input v-model="saleForm.handler" placeholder="请输入经手人" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="saleForm.remark" type="textarea" :rows="2" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="saleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaleSubmit" :loading="saleSubmitLoading">确定</el-button>
      </template>
    </el-dialog>

    <!-- 配件报废对话框 -->
    <el-dialog v-model="scrapDialogVisible" title="配件报废" width="600px">
      <el-form ref="scrapFormRef" :model="scrapForm" :rules="scrapRules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="配件" prop="part_name">
              <el-select v-model="scrapForm.part_name" placeholder="请选择配件" filterable style="width: 100%;" @change="handleScrapPartChange">
                <el-option v-for="p in availablePartsForScrap" :key="p.part_name" :label="`${p.part_name} (库存:${p.stock_qty})`" :value="p.part_name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="类型">
              <el-input v-model="scrapForm.part_type" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="库存余量">
              <el-input v-model="scrapForm.stock_qty" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="报废数量" prop="quantity">
              <el-input-number v-model="scrapForm.quantity" :min="1" :max="scrapForm.max_quantity" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="报废原因" prop="reason">
              <el-input v-model="scrapForm.reason" type="textarea" :rows="3" placeholder="请输入报废原因" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="经手人" prop="handler">
              <el-input v-model="scrapForm.handler" placeholder="请输入经手人" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="scrapForm.remark" type="textarea" :rows="2" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="scrapDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleScrapSubmit" :loading="scrapSubmitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getParts, createPart, updatePart, deletePart, getPartsInventory, getPartTypes, getAllPartTypes, createPartType, updatePartType, deletePartType, getPartSales, createPartSale, getAvailablePartsForSale, deletePartSale, getAllCustomers, getPartScraps, createPartScrap, getAvailablePartsForScrap, deletePartScrap } from '../../api'

// Tab状态
const activeTab = ref('inbound')

// 配件类型列表
const partTypes = ref([])

// 配件入库相关
const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const tableData = ref([])
const formRef = ref()

const searchForm = reactive({ part_name: '', part_type: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

const form = reactive({
  id: null, part_name: '', part_type: '', initial_qty: 0, inbound_qty: 0,
  unit_price: 0, shipping_fee: 0, handling_fee: 0, other_fee: 0,
  supplier: '', handler: '', payment_method: '', summary: '', remark: ''
})

const rules = {
  part_name: [{ required: true, message: '请输入配件名称', trigger: 'blur' }],
  part_type: [{ required: true, message: '请选择配件类型', trigger: 'change' }]
}

// 配件明细汇总相关
const inventoryLoading = ref(false)
const inventoryData = ref([])
const inventorySearch = reactive({ part_name: '', part_type: '' })
const inventoryPagination = reactive({ page: 1, pageSize: 10, total: 0 })

// 配件类型相关
const typeLoading = ref(false)
const typeTableData = ref([])
const typePagination = reactive({ page: 1, pageSize: 10, total: 0 })
const typeDialogVisible = ref(false)
const isEditType = ref(false)
const typeSubmitLoading = ref(false)
const typeFormRef = ref()
const typeForm = reactive({ id: null, type_name: '' })
const typeRules = { type_name: [{ required: true, message: '请输入类型名称', trigger: 'blur' }] }

// 配件零售相关
const salesLoading = ref(false)
const salesData = ref([])
const salesPagination = reactive({ page: 1, pageSize: 10, total: 0 })
const saleSearchForm = reactive({ part_name: '', part_type: '', customer_name: '' })
const saleDialogVisible = ref(false)
const saleSubmitLoading = ref(false)
const saleFormRef = ref()
const availableParts = ref([])
const customers = ref([])

const saleForm = reactive({
  part_name: '',
  part_type: '',
  stock_qty: 0,
  avg_price: 0,
  quantity: 1,
  max_quantity: 999,
  unit_price: 0,
  customer_name: '',
  payment_method: '',
  handler: '',
  remark: ''
})

const saleRules = {
  part_name: [{ required: true, message: '请选择配件', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入售出数量', trigger: 'blur' }],
  unit_price: [{ required: true, message: '请输入销售单价', trigger: 'blur' }],
  customer_name: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  payment_method: [{ required: true, message: '请选择支付方式', trigger: 'change' }],
  handler: [{ required: true, message: '请输入经手人', trigger: 'blur' }]
}

// 配件报废相关
const scrapsLoading = ref(false)
const scrapsData = ref([])
const scrapsPagination = reactive({ page: 1, pageSize: 10, total: 0 })
const scrapSearchForm = reactive({ part_name: '', part_type: '' })
const scrapDialogVisible = ref(false)
const scrapSubmitLoading = ref(false)
const scrapFormRef = ref()
const availablePartsForScrap = ref([])

const scrapForm = reactive({
  part_name: '',
  part_type: '',
  stock_qty: 0,
  quantity: 1,
  max_quantity: 999,
  reason: '',
  handler: '',
  remark: ''
})

const scrapRules = {
  part_name: [{ required: true, message: '请选择配件', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入报废数量', trigger: 'blur' }],
  reason: [{ required: true, message: '请输入报废原因', trigger: 'blur' }],
  handler: [{ required: true, message: '请输入经手人', trigger: 'blur' }]
}

// 获取所有配件类型
const fetchAllPartTypes = async () => {
  try {
    const res = await getAllPartTypes()
    partTypes.value = res.data || []
  } catch (e) { console.error(e) }
}

// 获取配件入库列表
const fetchData = async () => {
  loading.value = true
  try {
    const res = await getParts({ ...searchForm, page: pagination.page, pageSize: pagination.pageSize })
    tableData.value = res.data.list
    pagination.total = res.data.total
  } finally { loading.value = false }
}

// 获取配件明细汇总
const fetchInventory = async () => {
  inventoryLoading.value = true
  try {
    const res = await getPartsInventory({ ...inventorySearch, page: inventoryPagination.page, pageSize: inventoryPagination.pageSize })
    inventoryData.value = res.data.list
    inventoryPagination.total = res.data.total
  } finally { inventoryLoading.value = false }
}

// 获取配件类型列表
const fetchTypes = async () => {
  typeLoading.value = true
  try {
    const res = await getPartTypes({ page: typePagination.page, pageSize: typePagination.pageSize })
    typeTableData.value = res.data.list
    typePagination.total = res.data.total
  } finally { typeLoading.value = false }
}

const resetSearch = () => { searchForm.part_name = ''; searchForm.part_type = ''; pagination.page = 1; fetchData() }
const resetInventorySearch = () => { inventorySearch.part_name = ''; inventorySearch.part_type = ''; inventoryPagination.page = 1; fetchInventory() }

const handleAdd = () => {
  isEdit.value = false
  Object.assign(form, { id: null, part_name: '', part_type: '', initial_qty: 0, inbound_qty: 0, unit_price: 0, shipping_fee: 0, handling_fee: 0, other_fee: 0, supplier: '', handler: '', payment_method: '', summary: '', remark: '' })
  dialogVisible.value = true
}

const handleEdit = (row) => { isEdit.value = true; Object.assign(form, row); dialogVisible.value = true }

const handleSubmit = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    if (isEdit.value) { await updatePart(form.id, form); ElMessage.success('更新成功') }
    else { await createPart(form); ElMessage.success('入库成功') }
    dialogVisible.value = false; fetchData()
  } finally { submitLoading.value = false }
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm('确定删除该配件吗？', '提示', { type: 'warning' })
  await deletePart(row.id); ElMessage.success('删除成功'); fetchData()
}

// 配件类型操作
const handleAddType = () => { isEditType.value = false; typeForm.id = null; typeForm.type_name = ''; typeDialogVisible.value = true }
const handleEditType = (row) => { isEditType.value = true; typeForm.id = row.id; typeForm.type_name = row.type_name; typeDialogVisible.value = true }

const handleTypeSubmit = async () => {
  const valid = await typeFormRef.value.validate().catch(() => false)
  if (!valid) return
  typeSubmitLoading.value = true
  try {
    if (isEditType.value) { await updatePartType(typeForm.id, typeForm); ElMessage.success('更新成功') }
    else { await createPartType(typeForm); ElMessage.success('创建成功') }
    typeDialogVisible.value = false; fetchTypes(); fetchAllPartTypes()
  } finally { typeSubmitLoading.value = false }
}

const handleDeleteType = async (row) => {
  await ElMessageBox.confirm('确定删除该类型吗？', '提示', { type: 'warning' })
  await deletePartType(row.id); ElMessage.success('删除成功'); fetchTypes(); fetchAllPartTypes()
}

// 配件零售操作
const fetchSales = async () => {
  salesLoading.value = true
  try {
    const res = await getPartSales({ ...saleSearchForm, page: salesPagination.page, pageSize: salesPagination.pageSize })
    salesData.value = res.data.list
    salesPagination.total = res.data.total
  } finally { salesLoading.value = false }
}

const resetSaleSearch = () => {
  saleSearchForm.part_name = ''
  saleSearchForm.part_type = ''
  saleSearchForm.customer_name = ''
  salesPagination.page = 1
  fetchSales()
}

const fetchAvailableParts = async () => {
  try {
    const res = await getAvailablePartsForSale()
    availableParts.value = res.data || []
  } catch (e) { console.error(e) }
}

const fetchAllCustomers = async () => {
  try {
    const res = await getAllCustomers()
    customers.value = res.data || []
  } catch (e) { console.error(e) }
}

const handlePartChange = (partName) => {
  const part = availableParts.value.find(p => p.part_name === partName)
  if (part) {
    saleForm.part_type = part.part_type || ''
    saleForm.stock_qty = part.stock_qty || 0
    saleForm.avg_price = part.avg_price || 0
    saleForm.max_quantity = part.stock_qty || 1
    saleForm.quantity = 1
  }
}

const handleAddSale = async () => {
  await fetchAvailableParts()
  await fetchAllCustomers()
  // Reset form
  Object.assign(saleForm, {
    part_name: '',
    part_type: '',
    stock_qty: 0,
    avg_price: 0,
    quantity: 1,
    max_quantity: 999,
    unit_price: 0,
    customer_name: '',
    payment_method: '',
    handler: '',
    remark: ''
  })
  saleDialogVisible.value = true
}

const handleSaleSubmit = async () => {
  const valid = await saleFormRef.value.validate().catch(() => false)
  if (!valid) return
  saleSubmitLoading.value = true
  try {
    // Find customer_id if existing customer
    let customerId = null
    const customer = customers.value.find(c => c.customer_name === saleForm.customer_name)
    if (customer) customerId = customer.id

    await createPartSale({
      part_name: saleForm.part_name,
      quantity: saleForm.quantity,
      unit_price: saleForm.unit_price,
      customer_id: customerId,
      customer_name: saleForm.customer_name,
      payment_method: saleForm.payment_method,
      handler: saleForm.handler,
      remark: saleForm.remark
    })
    ElMessage.success('零售订单创建成功')
    saleDialogVisible.value = false
    fetchSales()
    fetchInventory() // Update inventory display
  } catch (e) {
    ElMessage.error(e.response?.data?.message || '创建失败')
  } finally { saleSubmitLoading.value = false }
}

const handleDeleteSale = async (row) => {
  await ElMessageBox.confirm('确定要退货吗？库存将自动恢复。', '提示', { type: 'warning' })
  await deletePartSale(row.id)
  ElMessage.success('退货成功')
  fetchSales()
  fetchInventory() // Update inventory display
}

// 配件报废操作
const fetchScraps = async () => {
  scrapsLoading.value = true
  try {
    const res = await getPartScraps({ ...scrapSearchForm, page: scrapsPagination.page, pageSize: scrapsPagination.pageSize })
    scrapsData.value = res.data.list
    scrapsPagination.total = res.data.total
  } finally { scrapsLoading.value = false }
}

const resetScrapSearch = () => {
  scrapSearchForm.part_name = ''
  scrapSearchForm.part_type = ''
  scrapsPagination.page = 1
  fetchScraps()
}

const fetchAvailablePartsForScrap = async () => {
  try {
    const res = await getAvailablePartsForScrap()
    availablePartsForScrap.value = res.data || []
  } catch (e) { console.error(e) }
}

const handleScrapPartChange = (partName) => {
  const part = availablePartsForScrap.value.find(p => p.part_name === partName)
  if (part) {
    scrapForm.part_type = part.part_type || ''
    scrapForm.stock_qty = part.stock_qty || 0
    scrapForm.max_quantity = part.stock_qty || 1
    scrapForm.quantity = 1
  }
}

const handleScrap = async (row) => {
  await fetchAvailablePartsForScrap()
  // Pre-fill with the selected part
  const part = availablePartsForScrap.value.find(p => p.part_name === row.part_name)
  if (part) {
    scrapForm.part_name = part.part_name
    scrapForm.part_type = part.part_type || ''
    scrapForm.stock_qty = part.stock_qty || 0
    scrapForm.max_quantity = part.stock_qty || 1
    scrapForm.quantity = 1
  } else {
    // Reset form if part not found
    Object.assign(scrapForm, {
      part_name: '',
      part_type: '',
      stock_qty: 0,
      quantity: 1,
      max_quantity: 999,
      reason: '',
      handler: '',
      remark: ''
    })
  }
  scrapDialogVisible.value = true
}

const handleAddScrap = async () => {
  await fetchAvailablePartsForScrap()
  // Reset form
  Object.assign(scrapForm, {
    part_name: '',
    part_type: '',
    stock_qty: 0,
    quantity: 1,
    max_quantity: 999,
    reason: '',
    handler: '',
    remark: ''
  })
  scrapDialogVisible.value = true
}

const handleScrapSubmit = async () => {
  const valid = await scrapFormRef.value.validate().catch(() => false)
  if (!valid) return
  scrapSubmitLoading.value = true
  try {
    await createPartScrap({
      part_name: scrapForm.part_name,
      quantity: scrapForm.quantity,
      reason: scrapForm.reason,
      handler: scrapForm.handler,
      remark: scrapForm.remark
    })
    ElMessage.success('报废记录创建成功')
    scrapDialogVisible.value = false
    fetchScraps()
    fetchInventory() // Update inventory display
  } catch (e) {
    ElMessage.error(e.response?.data?.message || '创建失败')
  } finally { scrapSubmitLoading.value = false }
}

const handleDeleteScrap = async (row) => {
  await ElMessageBox.confirm('确定要取消报废吗？库存将自动恢复。', '提示', { type: 'warning' })
  await deletePartScrap(row.id)
  ElMessage.success('取消报废成功')
  fetchScraps()
  fetchInventory() // Update inventory display
}

// Tab切换时加载对应数据
watch(activeTab, (val) => {
  if (val === 'inbound') fetchData()
  else if (val === 'inventory') fetchInventory()
  else if (val === 'types') fetchTypes()
  else if (val === 'retail') fetchSales()
  else if (val === 'scraps') fetchScraps()
})

// 监听配件名称变化，自动查询并填入配件信息
watch(() => form.part_name, async (newVal) => {
  // 只在新增模式下才处理
  if (!isEdit.value) {
    // 先清空之前自动填充的字段
    form.initial_qty = 0
    form.part_type = ''
    form.handler = ''

    // 配件名称不为空时才查询
    if (newVal && newVal.trim()) {
      try {
        const trimmedName = newVal.trim()

        // 查询库存汇总，获取配件类型和库存余量（精确匹配）
        const inventoryRes = await getPartsInventory({ part_name: trimmedName, page: 1, pageSize: 100 })
        if (inventoryRes.data.list && inventoryRes.data.list.length > 0) {
          // 精确匹配配件名称
          const inventory = inventoryRes.data.list.find(item => item.part_name === trimmedName)
          if (inventory) {
            form.initial_qty = inventory.stock_qty || 0
            form.part_type = inventory.part_type || ''
          }
        }

        // 查询最后一次入库记录，获取经手人（精确匹配）
        const partsRes = await getParts({ part_name: trimmedName, page: 1, pageSize: 100 })
        if (partsRes.data.list && partsRes.data.list.length > 0) {
          // 精确匹配配件名称
          const lastPart = partsRes.data.list.find(item => item.part_name === trimmedName)
          if (lastPart) {
            form.handler = lastPart.handler || ''
          }
        }
      } catch (e) {
        console.error('查询配件信息失败:', e)
      }
    }
  }
})

onMounted(() => { fetchAllPartTypes(); fetchData() })
</script>

<style scoped>
.tab-header { display: flex; justify-content: flex-end; margin-bottom: 15px; }
.search-form { margin-bottom: 20px; }
</style>