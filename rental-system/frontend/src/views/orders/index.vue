<template>
  <div class="orders-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>订单管理</span>
        </div>
      </template>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="长租订单" name="long">
          <div class="toolbar">
            <el-button type="primary" @click="handleAdd">新增长租订单</el-button>
          </div>
          <el-form :inline="true" :model="longSearchForm" class="search-form">
            <el-form-item label="客户">
              <el-input v-model="longSearchForm.customer_name" placeholder="请输入客户名称" clearable />
            </el-form-item>
            <el-form-item label="订单编号">
              <el-input v-model="longSearchForm.order_no" placeholder="请输入订单编号" clearable />
            </el-form-item>
            <el-form-item label="出租时间">
              <el-date-picker
                v-model="longSearchForm.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="fetchLongData">搜索</el-button>
              <el-button @click="resetLongSearch">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="longTableData" v-loading="longLoading" stripe border>
            <el-table-column prop="rent_time" label="出租时间" width="170">
              <template #default="{ row }">{{ formatDateTime(row.rent_time || row.start_date) }}</template>
            </el-table-column>
            <el-table-column prop="order_no" label="订单编号" width="150" />
            <el-table-column prop="customer_name" label="客户" width="120" />
            <el-table-column prop="model" label="型号" width="100" />
            <el-table-column prop="standard_config" label="标准配置" width="150" show-overflow-tooltip />
            <el-table-column label="数量" width="100" align="center">
              <template #default="{ row }">
                <span v-if="row.returned_quantity > 0" class="quantity-display">
                  {{ row.current_quantity || 0 }}/{{ row.original_quantity || row.quantity }}
                </span>
                <span v-else>{{ row.quantity }}</span>
              </template>
            </el-table-column>

            <el-table-column label="租金收入" align="center">
              <el-table-column prop="monthly_rent" label="月租金" width="90" align="right">
                <template #default="{ row }">{{ row.monthly_rent ? '¥' + row.monthly_rent : '-' }}</template>
              </el-table-column>
              <el-table-column prop="rent_payment_method" label="付款方式" width="90" align="center">
                <template #default="{ row }">{{ formatRentPaymentMethod(row.rent_payment_method) }}</template>
              </el-table-column>
              <el-table-column prop="received_rent" label="租金实收" width="100" align="right">
                <template #default="{ row }">{{ row.received_rent ? '¥' + row.received_rent : '-' }}</template>
              </el-table-column>
            </el-table-column>

            <el-table-column label="押金收入" align="center">
              <el-table-column prop="deposit_unit_price" label="单价" width="90" align="right">
                <template #default="{ row }">{{ row.deposit_unit_price ? '¥' + row.deposit_unit_price : '-' }}</template>
              </el-table-column>
              <el-table-column prop="deposit" label="合计" width="100" align="right">
                <template #default="{ row }">{{ (row.deposit_unit_price && row.quantity) ? '¥' + (row.deposit_unit_price * row.quantity) : (row.deposit ? '¥' + row.deposit : '-') }}</template>
              </el-table-column>
            </el-table-column>

            <el-table-column label="应付" width="100" align="right">
              <template #default="{ row }">
                {{ row.quantity && row.monthly_rent ? '¥' + (row.quantity * row.monthly_rent) : '-' }}
              </template>
            </el-table-column>
            <el-table-column label="应收" width="100" align="right">
              <template #default="{ row }">
                <span :class="{ 'text-red': (row.quantity * row.monthly_rent - (row.received_rent || 0)) > 0 }">
                  {{ row.quantity && row.monthly_rent ? '¥' + (row.quantity * row.monthly_rent - (row.received_rent || 0)) : '-' }}
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="daily_cash_flow" label="日现金流量" width="110" align="right">
              <template #default="{ row }">{{ row.daily_cash_flow ? '¥' + row.daily_cash_flow : '-' }}</template>
            </el-table-column>
            <el-table-column prop="payment_method" label="付款方式" width="100" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.payment_method === 'alipay'" type="primary" size="small">支付宝</el-tag>
                <el-tag v-else-if="row.payment_method === 'wechat'" type="success" size="small">微信</el-tag>
                <span v-else>{{ row.payment_method || '-' }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="remark" label="备注" width="120" show-overflow-tooltip />
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
                <el-button type="warning" link @click="handleReturn(row)" v-if="row.status === 'active' && (row.current_quantity > 0 || row.current_quantity === null)">退租</el-button>
                <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-pagination
            v-model:current-page="longPagination.page"
            v-model:page-size="longPagination.pageSize"
            :total="longPagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            @size-change="fetchLongData"
            @current-change="fetchLongData"
            style="margin-top: 20px; justify-content: flex-end;"
          />
        </el-tab-pane>

        <el-tab-pane label="短租订单" name="short">
          <div class="toolbar">
            <el-button type="primary" @click="handleAdd">新增短租订单</el-button>
          </div>
          <el-form :inline="true" :model="shortSearchForm" class="search-form">
            <el-form-item label="客户">
              <el-input v-model="shortSearchForm.customer_name" placeholder="请输入客户名称" clearable />
            </el-form-item>
            <el-form-item label="订单编号">
              <el-input v-model="shortSearchForm.order_no" placeholder="请输入订单编号" clearable />
            </el-form-item>
            <el-form-item label="出租时间">
              <el-date-picker
                v-model="shortSearchForm.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="fetchShortData">搜索</el-button>
              <el-button @click="resetShortSearch">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="shortTableData" v-loading="shortLoading" stripe border>
            <el-table-column prop="rent_time" label="出租时间" width="170">
              <template #default="{ row }">{{ formatDateTime(row.rent_time || row.start_date) }}</template>
            </el-table-column>
            <el-table-column prop="order_no" label="订单编号" width="150" />
            <el-table-column prop="customer_name" label="客户" width="120" />
            <el-table-column prop="model" label="型号" width="100" />
            <el-table-column prop="standard_config" label="标准配置" width="150" show-overflow-tooltip />
            <el-table-column label="数量" width="100" align="center">
              <template #default="{ row }">
                <span v-if="row.returned_quantity > 0" class="quantity-display">
                  {{ row.current_quantity || 0 }}/{{ row.original_quantity || row.quantity }}
                </span>
                <span v-else>{{ row.quantity }}</span>
              </template>
            </el-table-column>

            <el-table-column label="租金收入" align="center">
              <el-table-column prop="monthly_rent" label="月租金" width="90" align="right">
                <template #default="{ row }">{{ row.monthly_rent ? '¥' + row.monthly_rent : '-' }}</template>
              </el-table-column>
              <el-table-column prop="rent_payment_method" label="付款方式" width="90" align="center">
                <template #default="{ row }">{{ formatRentPaymentMethod(row.rent_payment_method) }}</template>
              </el-table-column>
              <el-table-column prop="received_rent" label="租金实收" width="100" align="right">
                <template #default="{ row }">{{ row.received_rent ? '¥' + row.received_rent : '-' }}</template>
              </el-table-column>
            </el-table-column>

            <el-table-column label="押金收入" align="center">
              <el-table-column prop="deposit_unit_price" label="单价" width="90" align="right">
                <template #default="{ row }">{{ row.deposit_unit_price ? '¥' + row.deposit_unit_price : '-' }}</template>
              </el-table-column>
              <el-table-column prop="deposit" label="合计" width="100" align="right">
                <template #default="{ row }">{{ (row.deposit_unit_price && row.quantity) ? '¥' + (row.deposit_unit_price * row.quantity) : (row.deposit ? '¥' + row.deposit : '-') }}</template>
              </el-table-column>
            </el-table-column>

            <el-table-column label="应付" width="100" align="right">
              <template #default="{ row }">
                {{ row.quantity && row.monthly_rent ? '¥' + (row.quantity * row.monthly_rent) : '-' }}
              </template>
            </el-table-column>
            <el-table-column label="应收" width="100" align="right">
              <template #default="{ row }">
                <span :class="{ 'text-red': (row.quantity * row.monthly_rent - (row.received_rent || 0)) > 0 }">
                  {{ row.quantity && row.monthly_rent ? '¥' + (row.quantity * row.monthly_rent - (row.received_rent || 0)) : '-' }}
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="daily_cash_flow" label="日现金流量" width="110" align="right">
              <template #default="{ row }">{{ row.daily_cash_flow ? '¥' + row.daily_cash_flow : '-' }}</template>
            </el-table-column>
            <el-table-column prop="payment_method" label="付款方式" width="100" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.payment_method === 'alipay'" type="primary" size="small">支付宝</el-tag>
                <el-tag v-else-if="row.payment_method === 'wechat'" type="success" size="small">微信</el-tag>
                <span v-else>{{ row.payment_method || '-' }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="remark" label="备注" width="120" show-overflow-tooltip />
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
                <el-button type="warning" link @click="handleReturn(row)" v-if="row.status === 'active' && (row.current_quantity > 0 || row.current_quantity === null)">退租</el-button>
                <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-pagination
            v-model:current-page="shortPagination.page"
            v-model:page-size="shortPagination.pageSize"
            :total="shortPagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            @size-change="fetchShortData"
            @current-change="fetchShortData"
            style="margin-top: 20px; justify-content: flex-end;"
          />
        </el-tab-pane>

        <el-tab-pane label="租金策略" name="strategy">
          <div class="toolbar">
            <el-button type="primary" @click="handleAddStrategy">新增策略</el-button>
          </div>
          <el-form :inline="true" :model="strategySearchForm" class="search-form">
            <el-form-item label="策略名称">
              <el-input v-model="strategySearchForm.name" placeholder="请输入策略名称" clearable />
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="strategySearchForm.is_active" placeholder="全部" clearable style="width: 120px;">
                <el-option label="启用" value="true" />
                <el-option label="禁用" value="false" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="fetchStrategyData">搜索</el-button>
              <el-button @click="resetStrategySearch">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="strategyTableData" v-loading="loading" stripe border>
            <el-table-column prop="name" label="策略名称" width="120" />
            <el-table-column prop="total_days" label="总天数" width="100" align="center" />
            <el-table-column prop="billing_months" label="计费月数" width="100" align="center" />
            <el-table-column prop="rental_months" label="租赁月数" width="100" align="center" />
            <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
            <el-table-column prop="is_system" label="类型" width="100" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.is_system" type="info" size="small">系统预设</el-tag>
                <el-tag v-else type="success" size="small">自定义</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="is_active" label="状态" width="80" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.is_active" type="success" size="small">启用</el-tag>
                <el-tag v-else type="danger" size="small">禁用</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="sort_order" label="排序" width="80" align="center" />
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link @click="handleEditStrategy(row)">编辑</el-button>
                <el-button type="danger" link @click="handleDeleteStrategy(row)" :disabled="row.is_system">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-pagination
            v-model:current-page="strategyPagination.page"
            v-model:page-size="strategyPagination.pageSize"
            :total="strategyPagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            @size-change="fetchStrategyData"
            @current-change="fetchStrategyData"
            style="margin-top: 20px; justify-content: flex-end;"
          />
        </el-tab-pane>

        <el-tab-pane label="退租记录" name="returns">
          <el-form :inline="true" :model="returnSearchForm" class="search-form">
            <el-form-item label="客户">
              <el-input v-model="returnSearchForm.customer_name" placeholder="请输入客户名称" clearable />
            </el-form-item>
            <el-form-item label="退租单号">
              <el-input v-model="returnSearchForm.return_no" placeholder="请输入退租单号" clearable />
            </el-form-item>
            <el-form-item label="退租日期">
              <el-date-picker
                v-model="returnSearchForm.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="fetchReturnData">搜索</el-button>
              <el-button @click="resetReturnSearch">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="returnTableData" v-loading="returnLoading" stripe border>
            <el-table-column prop="return_date" label="退租日期" width="120">
              <template #default="{ row }">{{ formatDate(row.return_date) }}</template>
            </el-table-column>
            <el-table-column prop="return_no" label="退租单号" width="180" />
            <el-table-column prop="order_no" label="订单编号" width="180" />
            <el-table-column prop="customer_name" label="客户" width="120" />
            <el-table-column prop="return_quantity" label="退租数量" width="100" align="center" />
            <el-table-column prop="device_condition" label="设备状况" width="100" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.device_condition === 'good'" type="success" size="small">完好</el-tag>
                <el-tag v-else-if="row.device_condition === 'damaged'" type="warning" size="small">损坏</el-tag>
                <el-tag v-else-if="row.device_condition === 'lost'" type="danger" size="small">丢失</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column prop="deposit_refund" label="退还押金" width="100" align="right">
              <template #default="{ row }">{{ row.deposit_refund ? '¥' + row.deposit_refund : '-' }}</template>
            </el-table-column>
            <el-table-column prop="rent_settlement" label="租金结算" width="100" align="right">
              <template #default="{ row }">{{ row.rent_settlement ? '¥' + row.rent_settlement : '-' }}</template>
            </el-table-column>
            <el-table-column prop="deduction_amount" label="扣款金额" width="100" align="right">
              <template #default="{ row }">{{ row.deduction_amount ? '¥' + row.deduction_amount : '-' }}</template>
            </el-table-column>
            <el-table-column prop="actual_refund" label="实际退款" width="100" align="right">
              <template #default="{ row }">
                <span :class="{ 'text-green': row.actual_refund > 0, 'text-red': row.actual_refund < 0 }">
                  {{ row.actual_refund !== null ? '¥' + row.actual_refund : '-' }}
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="return_reason" label="退租原因" width="150" show-overflow-tooltip />
            <el-table-column prop="operator" label="操作人" width="100" />
            <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip />
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link @click="handleEditReturn(row)">编辑</el-button>
                <el-button type="danger" link @click="handleDeleteReturn(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-pagination
            v-model:current-page="returnPagination.page"
            v-model:page-size="returnPagination.pageSize"
            :total="returnPagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            @size-change="fetchReturnData"
            @current-change="fetchReturnData"
            style="margin-top: 20px; justify-content: flex-end;"
          />

          <!-- 编辑退租记录对话框 -->
          <el-dialog v-model="editReturnDialogVisible" title="编辑退租记录" width="600px" @close="handleEditReturnDialogClose">
            <el-descriptions :column="2" border size="small" style="margin-bottom: 20px;">
              <el-descriptions-item label="退租单号">{{ editReturnForm.return_no }}</el-descriptions-item>
              <el-descriptions-item label="订单编号">{{ editReturnForm.order_no }}</el-descriptions-item>
            </el-descriptions>
            <el-form ref="editReturnFormRef" :model="editReturnForm" :rules="editReturnRules" label-width="100px">
              <el-row :gutter="20">
                <el-col :span="12">
                  <el-form-item label="退租数量" prop="return_quantity">
                    <el-input-number v-model="editReturnForm.return_quantity" :min="1" style="width: 100%;" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="退租日期" prop="return_date">
                    <el-date-picker v-model="editReturnForm.return_date" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" style="width: 100%;" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="设备状况">
                    <el-select v-model="editReturnForm.device_condition" style="width: 100%;">
                      <el-option label="完好" value="good" />
                      <el-option label="损坏" value="damaged" />
                      <el-option label="丢失" value="lost" />
                    </el-select>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="退租原因">
                    <el-input v-model="editReturnForm.return_reason" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="退还押金">
                    <el-input-number v-model="editReturnForm.deposit_refund" :min="0" :precision="2" :step="100" style="width: 100%;" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="租金结算">
                    <el-input-number v-model="editReturnForm.rent_settlement" :min="0" :precision="2" :step="100" style="width: 100%;" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="扣款金额">
                    <el-input-number v-model="editReturnForm.deduction_amount" :min="0" :precision="2" :step="100" style="width: 100%;" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="实际退款">
                    <span style="font-size: 18px; font-weight: bold; color: #67c23a;">¥{{ editReturnActualRefund.toFixed(2) }}</span>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="扣款原因">
                    <el-input v-model="editReturnForm.deduction_reason" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="备注">
                    <el-input v-model="editReturnForm.remark" />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>
            <template #footer>
              <el-button @click="editReturnDialogVisible = false">取消</el-button>
              <el-button type="primary" :loading="submitLoading" @click="handleEditReturnSubmit">确认</el-button>
            </template>
          </el-dialog>
        </el-tab-pane>
      </el-tabs>

      <!-- 长租订单对话框 -->
      <el-dialog v-model="longDialogVisible" :title="isEdit ? '编辑长租订单' : '新增长租订单'" width="800px">
        <el-form ref="longFormRef" :model="longForm" :rules="longRules" label-width="100px">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="客户" prop="customer_id">
                <el-select v-model="longForm.customer_id" placeholder="请选择客户" filterable style="width:100%;">
                  <el-option v-for="c in customers" :key="c.id" :label="c.customer_name" :value="c.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="型号" prop="model">
                <el-select
                  v-model="longForm.model"
                  placeholder="请选择或输入型号"
                  filterable
                  allow-create
                  style="width:100%;"
                  @change="handleLongModelChange"
                >
                  <el-option v-for="p in productCodes" :key="p.product_code" :label="p.product_code" :value="p.product_code" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="标准配置">
                <el-input v-model="longForm.standard_config" placeholder="选择型号后自动填充，也可手动修改" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="库存余量">
                <el-tag v-if="longStockQty !== null" :type="longStockQty > 0 ? 'success' : 'danger'" size="large">{{ longStockQty }} 台</el-tag>
                <span v-else style="color:#999;">请先选择型号</span>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="数量" prop="quantity">
                <el-input-number v-model="longForm.quantity" :min="1" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="出租时间" prop="start_date">
                <el-date-picker v-model="longForm.start_date" type="datetime" placeholder="选择出租时间" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="到期时间">
                <el-date-picker v-model="longForm.end_date" type="datetime" placeholder="自动计算" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%;" disabled />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="月租金" prop="monthly_rent">
                <el-input-number v-model="longForm.monthly_rent" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="租金付款方式">
                <el-select v-model="longForm.rent_payment_method" placeholder="请选择" style="width:100%;">
                  <el-option v-for="s in activeStrategies" :key="s.id" :label="s.name" :value="s.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="租金实收">
                <el-input-number v-model="longForm.received_rent" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="应付">
                <el-input-number v-model="longForm.payable" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="应收">
                <el-input-number v-model="longForm.receivable" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="日现金流量">
                <el-input-number v-model="longForm.daily_cash_flow" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="押金单价">
                <el-input-number v-model="longForm.deposit_unit_price" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="押金合计">
                <el-input-number v-model="longForm.deposit" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="付款方式">
                <el-select v-model="longForm.payment_method" placeholder="请选择" style="width:100%;">
                  <el-option label="支付宝" value="alipay" />
                  <el-option label="微信" value="wechat" />
                  <el-option label="银行转账" value="bank" />
                  <el-option label="现金" value="cash" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="备注">
                <el-input v-model="longForm.remark" type="textarea" :rows="2" placeholder="请输入备注" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="计算日志">
                <el-input
                  :model-value="longCalcLog"
                  type="textarea"
                  :rows="10"
                  readonly
                  class="calc-log-textarea"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
        <template #footer>
          <el-button @click="longDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleLongSubmit" :loading="submitLoading">确定</el-button>
        </template>
      </el-dialog>

      <!-- 短租订单对话框 -->
      <el-dialog v-model="shortDialogVisible" :title="isEdit ? '编辑短租订单' : '新增短租订单'" width="800px">
        <el-form ref="shortFormRef" :model="shortForm" :rules="shortRules" label-width="100px">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="客户" prop="customer_id">
                <el-select v-model="shortForm.customer_id" placeholder="请选择客户" filterable style="width:100%;">
                  <el-option v-for="c in customers" :key="c.id" :label="c.customer_name" :value="c.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="型号" prop="model">
                <el-select
                  v-model="shortForm.model"
                  placeholder="请选择或输入型号"
                  filterable
                  allow-create
                  style="width:100%;"
                  @change="handleShortModelChange"
                >
                  <el-option v-for="p in productCodes" :key="p.product_code" :label="p.product_code" :value="p.product_code" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="标准配置">
                <el-input v-model="shortForm.standard_config" placeholder="选择型号后自动填充，也可手动修改" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="库存余量">
                <el-tag v-if="shortStockQty !== null" :type="shortStockQty > 0 ? 'success' : 'danger'" size="large">{{ shortStockQty }} 台</el-tag>
                <span v-else style="color:#999;">请先选择型号</span>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="数量" prop="quantity">
                <el-input-number v-model="shortForm.quantity" :min="1" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="出租时间" prop="start_date">
                <el-date-picker v-model="shortForm.start_date" type="datetime" placeholder="选择出租时间" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="到期时间">
                <el-date-picker v-model="shortForm.end_date" type="datetime" placeholder="自动计算" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%;" disabled />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="月租金" prop="monthly_rent">
                <el-input-number v-model="shortForm.monthly_rent" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="租金付款方式">
                <el-select v-model="shortForm.rent_payment_method" placeholder="请选择" style="width:100%;">
                  <el-option v-for="s in activeStrategies" :key="s.id" :label="s.name" :value="s.id" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="租金实收">
                <el-input-number v-model="shortForm.received_rent" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="应付">
                <el-input-number v-model="shortForm.payable" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="应收">
                <el-input-number v-model="shortForm.receivable" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="日现金流量">
                <el-input-number v-model="shortForm.daily_cash_flow" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="押金单价">
                <el-input-number v-model="shortForm.deposit_unit_price" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="押金合计">
                <el-input-number v-model="shortForm.deposit" :min="0" :precision="2" style="width:100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="付款方式">
                <el-select v-model="shortForm.payment_method" placeholder="请选择" style="width:100%;">
                  <el-option label="支付宝" value="alipay" />
                  <el-option label="微信" value="wechat" />
                  <el-option label="银行转账" value="bank" />
                  <el-option label="现金" value="cash" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="备注">
                <el-input v-model="shortForm.remark" type="textarea" :rows="2" placeholder="请输入备注" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="计算日志">
                <el-input
                  :model-value="shortCalcLog"
                  type="textarea"
                  :rows="10"
                  readonly
                  class="calc-log-textarea"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
        <template #footer>
          <el-button @click="shortDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleShortSubmit" :loading="submitLoading">确定</el-button>
        </template>
      </el-dialog>

      <!-- 租金策略对话框 -->
      <el-dialog v-model="strategyDialogVisible" :title="isEditStrategy ? '编辑租金策略' : '新增租金策略'" width="600px">
        <el-form ref="strategyFormRef" :model="strategyForm" :rules="strategyRules" label-width="100px">
          <el-form-item label="策略名称" prop="name">
            <el-input v-model="strategyForm.name" placeholder="请输入策略名称，如：租5送1" :disabled="strategyForm.is_system" />
            <div class="form-tip">输入"租X送Y"格式会自动计算总天数、计费月数、租赁月数和描述</div>
          </el-form-item>
          <el-form-item label="总天数" prop="total_days">
            <el-input-number v-model="strategyForm.total_days" :min="1" style="width: 100%;" :disabled="strategyForm.is_system" />
            <div class="form-tip">租期总天数，如：月付30天，季付90天，租5送1为180天</div>
          </el-form-item>
          <el-form-item label="计费月数" prop="billing_months">
            <el-input-number v-model="strategyForm.billing_months" :min="1" style="width: 100%;" :disabled="strategyForm.is_system" />
            <div class="form-tip">实际计费的月数，如：租5送1只计费5个月</div>
          </el-form-item>
          <el-form-item label="租赁月数" prop="rental_months">
            <el-input-number v-model="strategyForm.rental_months" :min="1" style="width: 100%;" :disabled="strategyForm.is_system" />
            <div class="form-tip">实际租赁的月数，系统预设=计费月数，租X送Y=X+Y</div>
          </el-form-item>
          <el-form-item label="描述">
            <el-input v-model="strategyForm.description" type="textarea" :rows="2" placeholder="请输入策略描述" :disabled="strategyForm.is_system" />
          </el-form-item>
          <el-form-item label="排序">
            <el-input-number v-model="strategyForm.sort_order" :min="0" style="width: 100%;" />
          </el-form-item>
          <el-form-item label="启用状态">
            <el-switch v-model="strategyForm.is_active" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="strategyDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleStrategySubmit" :loading="submitLoading">确定</el-button>
        </template>
      </el-dialog>

      <!-- 退租对话框 -->
      <el-dialog v-model="returnDialogVisible" title="退租操作" width="700px" @close="handleReturnDialogClose">
        <div class="return-order-info">
          <el-descriptions :column="3" border size="small">
            <el-descriptions-item label="订单编号">{{ returnOrder.order_no }}</el-descriptions-item>
            <el-descriptions-item label="客户">{{ returnOrder.customer_name }}</el-descriptions-item>
            <el-descriptions-item label="型号">{{ returnOrder.model }}</el-descriptions-item>
            <el-descriptions-item label="原始数量">{{ returnOrder.original_quantity || returnOrder.quantity }}</el-descriptions-item>
            <el-descriptions-item label="已退租">{{ returnOrder.returned_quantity || 0 }}</el-descriptions-item>
            <el-descriptions-item label="当前在租">
              <span class="text-primary">{{ returnOrder.current_quantity ?? returnOrder.quantity }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <el-divider content-position="left">退租信息</el-divider>

        <el-form ref="returnFormRef" :model="returnForm" :rules="returnRules" label-width="100px">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="退租数量" prop="return_quantity">
                <el-input-number
                  v-model="returnForm.return_quantity"
                  :min="1"
                  :max="returnOrder.current_quantity ?? returnOrder.quantity"
                  style="width: 100%;"
                />
                <div class="form-tip">最大可退租 {{ returnOrder.current_quantity ?? returnOrder.quantity }} 台</div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="退租日期" prop="return_date">
                <el-date-picker v-model="returnForm.return_date" type="date" placeholder="选择退租日期" value-format="YYYY-MM-DD" style="width: 100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="退租原因">
                <el-select v-model="returnForm.return_reason" placeholder="请选择或输入" filterable allow-create style="width: 100%;">
                  <el-option label="合同到期" value="合同到期" />
                  <el-option label="客户需求变更" value="客户需求变更" />
                  <el-option label="设备故障" value="设备故障" />
                  <el-option label="其他原因" value="其他原因" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="设备状况">
                <el-radio-group v-model="returnForm.device_condition">
                  <el-radio value="good">完好</el-radio>
                  <el-radio value="damaged">损坏</el-radio>
                  <el-radio value="lost">丢失</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-col>
          </el-row>

          <el-divider content-position="left">费用结算</el-divider>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="退还押金">
                <el-input-number v-model="returnForm.deposit_refund" :min="0" :precision="2" style="width: 100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="租金结算" prop="rent_settlement">
                <el-input-number v-model="returnForm.rent_settlement" :min="0" :precision="2" :step="100" style="width: 100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="扣款金额">
                <el-input-number v-model="returnForm.deduction_amount" :min="0" :precision="2" style="width: 100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="扣款原因">
                <el-input v-model="returnForm.deduction_reason" placeholder="请输入扣款原因" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="实际退款">
                <div class="actual-refund">
                  <span :class="{ 'text-green': actualRefund > 0, 'text-red': actualRefund < 0 }">
                    ¥{{ actualRefund.toFixed(2) }}
                  </span>
                  <span class="refund-formula">= 退还押金 + 租金结算 - 扣款金额</span>
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="备注">
                <el-input v-model="returnForm.remark" type="textarea" :rows="2" placeholder="请输入备注" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>

        <template #footer>
          <el-button @click="returnDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleReturnSubmit" :loading="submitLoading">确认退租</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getLongTermOrders, getShortTermOrders, createRentalOrder, updateRentalOrder, deleteRentalOrder, returnRental, partialReturn, getOrderReturns, getRentalReturns, updateRentalReturn, deleteRentalReturn, getAllCustomers, getAllProductCodes, getRentalStrategies, getActiveRentalStrategies, createRentalStrategy, updateRentalStrategy, deleteRentalStrategy } from '../../api'

const loading = ref(false)
const longLoading = ref(false)
const shortLoading = ref(false)
const returnLoading = ref(false)
const submitLoading = ref(false)
const activeTab = ref('long')
const isEdit = ref(false)
const editingId = ref(null)
const customers = ref([])
const productCodes = ref([])

// 长租订单数据（独立）
const longTableData = ref([])
const longPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})
const longSearchForm = reactive({
  customer_name: '',
  order_no: '',
  dateRange: null
})

// 短租订单数据（独立）
const shortTableData = ref([])
const shortPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})
const shortSearchForm = reactive({
  customer_name: '',
  order_no: '',
  dateRange: null
})

// 租金策略数据
const strategyTableData = ref([])
const strategyPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})
const strategySearchForm = reactive({
  name: '',
  is_active: ''
})
const activeStrategies = ref([])

// 退租记录数据
const returnTabLoaded = ref(false)
const returnTableData = ref([])
const returnPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})
const returnSearchForm = reactive({
  customer_name: '',
  return_no: '',
  dateRange: null
})

// 编辑退租记录
const editReturnDialogVisible = ref(false)
const editReturnFormRef = ref()
const editReturnForm = reactive({
  id: null,
  return_no: '',
  order_no: '',
  return_quantity: 1,
  return_date: '',
  return_reason: '',
  device_condition: 'good',
  deposit_refund: 0,
  rent_settlement: 0,
  deduction_amount: 0,
  deduction_reason: '',
  remark: ''
})
const editReturnRules = {
  return_quantity: [{ required: true, message: '请输入退租数量', trigger: 'blur' }],
  return_date: [{ required: true, message: '请选择退租日期', trigger: 'change' }]
}
const editReturnActualRefund = computed(() => {
  return (parseFloat(editReturnForm.deposit_refund) || 0) + (parseFloat(editReturnForm.rent_settlement) || 0) - (parseFloat(editReturnForm.deduction_amount) || 0)
})

// 退租对话框
const returnDialogVisible = ref(false)
const returnFormRef = ref()
const returnOrder = reactive({
  id: null,
  order_no: '',
  customer_name: '',
  model: '',
  quantity: 0,
  original_quantity: 0,
  returned_quantity: 0,
  current_quantity: 0
})
const returnForm = reactive({
  return_quantity: 1,
  return_date: '',
  return_reason: '',
  device_condition: 'good',
  deposit_refund: 0,
  rent_settlement: 0,
  deduction_amount: 0,
  deduction_reason: '',
  remark: ''
})
const returnRules = {
  return_quantity: [{ required: true, message: '请输入退租数量', trigger: 'blur' }],
  return_date: [{ required: true, message: '请选择退租日期', trigger: 'change' }]
}

// 计算实际退款
const actualRefund = computed(() => {
  return (parseFloat(returnForm.deposit_refund) || 0) + (parseFloat(returnForm.rent_settlement) || 0) - (parseFloat(returnForm.deduction_amount) || 0)
})

// 对话框
const longDialogVisible = ref(false)
const shortDialogVisible = ref(false)
const strategyDialogVisible = ref(false)
const longFormRef = ref()
const shortFormRef = ref()
const strategyFormRef = ref()
const isEditStrategy = ref(false)
const editingStrategyId = ref(null)

// 长租表单
const longForm = reactive({
  customer_id: null,
  model: '',
  standard_config: '',
  quantity: 1,
  start_date: '',
  end_date: '',  // 到期时间（自动计算）
  monthly_rent: 0,
  rent_payment_method: null,  // 使用策略id
  received_rent: 0,
  deposit_unit_price: 0,
  deposit: 0,
  payment_method: 'alipay',
  remark: '',
  payable: 0,      // 应付 = 数量 × 月租金
  receivable: 0,   // 应收 = 应付 - 租金实收
  daily_cash_flow: 0  // 日现金流量
})

// 短租表单 - 与长租保持一致
const shortForm = reactive({
  customer_id: null,
  model: '',
  standard_config: '',
  quantity: 1,
  start_date: '',
  end_date: '',  // 改为自动计算
  monthly_rent: 0,  // 月租金（替代 daily_rate）
  rent_payment_method: null,  // 使用策略id
  received_rent: 0,
  deposit_unit_price: 0,  // 押金单价
  deposit: 0,  // 改为自动计算
  payment_method: 'alipay',
  remark: '',
  payable: 0,      // 应付
  receivable: 0,   // 应收
  daily_cash_flow: 0
})

const longRules = {
  customer_id: [{ required: true, message: '请选择客户', trigger: 'change' }],
  model: [{ required: true, message: '请输入型号', trigger: 'blur' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'blur' }],
  start_date: [{ required: true, message: '请选择出租时间', trigger: 'change' }],
  monthly_rent: [{ required: true, message: '请输入月租金', trigger: 'blur' }]
}

// 长租订单计算日志
const longCalcLog = computed(() => {
  const qty = Number(longForm.quantity) || 0
  const rent = Number(longForm.monthly_rent) || 0
  const received = Number(longForm.received_rent) || 0
  const depositUnit = Number(longForm.deposit_unit_price) || 0

  // 从选中的租金策略中获取计费月数
  const selectedStrategy = activeStrategies.value.find(s => s.id === longForm.rent_payment_method)
  const billingMonths = selectedStrategy ? selectedStrategy.billing_months : 1
  const strategyName = selectedStrategy ? selectedStrategy.name : '未选择'

  const payable = qty * rent * billingMonths
  const depositTotal = depositUnit * qty
  const receivable = (payable - received) + depositTotal
  const dailyCashFlow = received

  let log = '【计算公式说明】\n'
  log += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
  log += `租金策略：${strategyName}（计费月数：${billingMonths}）\n\n`
  log += `应付 = 数量 × 月租金 × 计费月数\n`
  log += `     = ${qty} × ${rent} × ${billingMonths}\n`
  log += `     = ¥${payable.toFixed(2)}\n\n`
  log += `押金合计 = 押金单价 × 数量\n`
  log += `         = ${depositUnit.toFixed(2)} × ${qty}\n`
  log += `         = ¥${depositTotal.toFixed(2)}\n\n`
  log += `应收 = (应付 - 租金实收) + 押金合计\n`
  log += `     = (${payable.toFixed(2)} - ${received.toFixed(2)}) + ${depositTotal.toFixed(2)}\n`
  log += `     = ¥${receivable.toFixed(2)}\n\n`
  log += `日现金流量 = 租金实收\n`
  log += `           = ¥${dailyCashFlow.toFixed(2)}`

  return log
})

// 短租订单计算日志（与长租逻辑一致）
const shortCalcLog = computed(() => {
  const qty = Number(shortForm.quantity) || 0
  const rent = Number(shortForm.monthly_rent) || 0
  const received = Number(shortForm.received_rent) || 0
  const depositUnit = Number(shortForm.deposit_unit_price) || 0

  const selectedStrategy = activeStrategies.value.find(s => s.id === shortForm.rent_payment_method)
  const billingMonths = selectedStrategy ? selectedStrategy.billing_months : 1
  const strategyName = selectedStrategy ? selectedStrategy.name : '未选择'

  const payable = qty * rent * billingMonths
  const depositTotal = depositUnit * qty
  const receivable = (payable - received) + depositTotal
  const dailyCashFlow = received

  let log = '【计算公式说明】\n'
  log += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n'
  log += `租金策略：${strategyName}（计费月数：${billingMonths}）\n\n`
  log += `应付 = 数量 × 月租金 × 计费月数\n`
  log += `     = ${qty} × ${rent} × ${billingMonths}\n`
  log += `     = ¥${payable.toFixed(2)}\n\n`
  log += `押金合计 = 押金单价 × 数量\n`
  log += `         = ${depositUnit.toFixed(2)} × ${qty}\n`
  log += `         = ¥${depositTotal.toFixed(2)}\n\n`
  log += `应收 = (应付 - 租金实收) + 押金合计\n`
  log += `     = (${payable.toFixed(2)} - ${received.toFixed(2)}) + ${depositTotal.toFixed(2)}\n`
  log += `     = ¥${receivable.toFixed(2)}\n\n`
  log += `日现金流量 = 租金实收\n`
  log += `           = ¥${dailyCashFlow.toFixed(2)}`

  return log
})

const shortRules = {
  customer_id: [{ required: true, message: '请选择客户', trigger: 'change' }],
  model: [{ required: true, message: '请输入型号', trigger: 'blur' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'blur' }],
  start_date: [{ required: true, message: '请选择出租时间', trigger: 'change' }],
  monthly_rent: [{ required: true, message: '请输入月租金', trigger: 'blur' }]
}

// 租金策略表单
const strategyForm = reactive({
  name: '',
  total_days: 30,
  billing_months: 1,
  rental_months: 1,  // 租赁月数
  description: '',
  is_system: false,
  is_active: true,
  sort_order: 0
})

const strategyRules = {
  name: [{ required: true, message: '请输入策略名称', trigger: 'blur' }],
  total_days: [{ required: true, message: '请输入总天数', trigger: 'blur' }],
  billing_months: [{ required: true, message: '请输入计费月数', trigger: 'blur' }],
  rental_months: [{ required: true, message: '请输入租赁月数', trigger: 'blur' }]
}

// 监听策略名称变化，自动计算总天数、计费月数、租赁月数、描述
// 格式：租X送Y，例如：租5送1
watch(
  () => strategyForm.name,
  (newName) => {
    // 只在新增时自动计算，编辑系统预设时不处理
    if (isEditStrategy.value && strategyForm.is_system) return

    // 匹配"租X送Y"格式
    const match = newName.match(/^租(\d+)送(\d+)$/)
    if (match) {
      const billingMonths = parseInt(match[1], 10)  // 计费月数
      const freeMonths = parseInt(match[2], 10)     // 赠送月数
      const totalMonths = billingMonths + freeMonths // 总月数（租赁月数）

      strategyForm.billing_months = billingMonths
      strategyForm.rental_months = totalMonths  // 租赁月数 = 计费月数 + 赠送月数
      strategyForm.total_days = totalMonths * 30
      strategyForm.description = `租赁${billingMonths}个月，送${freeMonths}个月`
    }
  }
)

// 监听长租订单押金单价和数量变化，自动计算押金合计
watch(
  () => [longForm.deposit_unit_price, longForm.quantity],
  ([unitPrice, qty]) => {
    if (!longDialogVisible.value) return  // 只在对话框打开时计算
    longForm.deposit = (unitPrice || 0) * (qty || 1)
  }
)

// 监听长租订单数量、月租金、租金实收、租金策略变化，自动计算应付、应收、日现金流量
watch(
  () => [longForm.quantity, longForm.monthly_rent, longForm.received_rent, longForm.rent_payment_method, longForm.deposit],
  ([qty, rent, received, strategyId, deposit]) => {
    if (!longDialogVisible.value) return  // 只在对话框打开时计算
    // 从选中的租金策略中获取计费月数
    const selectedStrategy = activeStrategies.value.find(s => s.id === strategyId)
    const billingMonths = selectedStrategy ? selectedStrategy.billing_months : 1

    longForm.payable = (qty || 0) * (rent || 0) * billingMonths
    longForm.receivable = (longForm.payable - (received || 0)) + (deposit || 0)
    longForm.daily_cash_flow = received || 0
  }
)

// 监听出租时间和租金策略变化，自动计算到期时间
watch(
  () => [longForm.start_date, longForm.rent_payment_method],
  ([startDate, strategyId]) => {
    if (!longDialogVisible.value) return
    if (!startDate || !strategyId) {
      longForm.end_date = ''
      return
    }

    // 从选中的租金策略中获取租赁月数
    const selectedStrategy = activeStrategies.value.find(s => s.id === strategyId)
    const rentalMonths = selectedStrategy ? selectedStrategy.rental_months : 1

    // 计算到期时间 = 出租时间 + 租赁月数
    const start = new Date(startDate)
    start.setMonth(start.getMonth() + rentalMonths)

    // 格式化为 YYYY-MM-DD HH:mm:ss
    const year = start.getFullYear()
    const month = String(start.getMonth() + 1).padStart(2, '0')
    const day = String(start.getDate()).padStart(2, '0')
    const hours = String(start.getHours()).padStart(2, '0')
    const minutes = String(start.getMinutes()).padStart(2, '0')
    const seconds = String(start.getSeconds()).padStart(2, '0')
    longForm.end_date = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  }
)

// 监听短租订单押金单价和数量变化，自动计算押金合计
watch(
  () => [shortForm.deposit_unit_price, shortForm.quantity],
  ([unitPrice, qty]) => {
    if (!shortDialogVisible.value) return
    shortForm.deposit = (unitPrice || 0) * (qty || 1)
  }
)

// 监听短租订单数量、月租金、租金实收、租金策略变化，自动计算应付、应收、日现金流量
watch(
  () => [shortForm.quantity, shortForm.monthly_rent, shortForm.received_rent, shortForm.rent_payment_method, shortForm.deposit],
  ([qty, rent, received, strategyId, deposit]) => {
    if (!shortDialogVisible.value) return
    const selectedStrategy = activeStrategies.value.find(s => s.id === strategyId)
    const billingMonths = selectedStrategy ? selectedStrategy.billing_months : 1

    shortForm.payable = (qty || 0) * (rent || 0) * billingMonths
    shortForm.receivable = (shortForm.payable - (received || 0)) + (deposit || 0)
    shortForm.daily_cash_flow = received || 0
  }
)

// 监听短租出租时间和租金策略变化，自动计算到期时间
watch(
  () => [shortForm.start_date, shortForm.rent_payment_method],
  ([startDate, strategyId]) => {
    if (!shortDialogVisible.value) return
    if (!startDate || !strategyId) {
      shortForm.end_date = ''
      return
    }

    const selectedStrategy = activeStrategies.value.find(s => s.id === strategyId)
    const rentalMonths = selectedStrategy ? selectedStrategy.rental_months : 1

    const start = new Date(startDate)
    start.setMonth(start.getMonth() + rentalMonths)

    const year = start.getFullYear()
    const month = String(start.getMonth() + 1).padStart(2, '0')
    const day = String(start.getDate()).padStart(2, '0')
    const hours = String(start.getHours()).padStart(2, '0')
    const minutes = String(start.getMinutes()).padStart(2, '0')
    const seconds = String(start.getSeconds()).padStart(2, '0')
    shortForm.end_date = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  }
)

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 租金付款方式中文映射
const formatRentPaymentMethod = (method) => {
  if (method === null || method === undefined || method === '') return '-'

  // 先从动态策略中查找（使用宽松比较，兼容数字和字符串类型的id）
  const methodNum = Number(method)
  const strategy = activeStrategies.value.find(s => s.id == method || (Number.isFinite(methodNum) && s.id === methodNum))
  if (strategy) return strategy.name

  // 尝试通过策略名称匹配（适用于存储策略名称的情况）
  const strategyByName = activeStrategies.value.find(s => s.name === method)
  if (strategyByName) return strategyByName.name

  // 兜底映射（旧数据英文转中文，以及数字到中文的映射）
  const map = {
    'monthly': '月付',
    'quarterly': '季付',
    'half_yearly': '半年付',
    'yearly': '年付',
    'daily': '日付',
    'weekly': '周付',
    'once': '一次性',
    1: '月付',
    3: '季付',
    6: '半年付',
    12: '年付'
  }
  return map[method] || map[methodNum] || method || '-'
}

const fetchCustomers = async () => {
  try {
    const res = await getAllCustomers()
    customers.value = res.data || []
  } catch (error) {
    console.error('获取客户列表失败:', error)
  }
}

const fetchProductCodes = async () => {
  try {
    const res = await getAllProductCodes()
    productCodes.value = res.data || []
  } catch (error) {
    console.error('获取型号列表失败:', error)
  }
}

// 库存余量
const longStockQty = ref(null)
const shortStockQty = ref(null)

// 长租订单型号变化时自动填充配置和库存
const handleLongModelChange = (value) => {
  const product = productCodes.value.find(p => p.product_code === value)
  if (product) {
    if (product.config) {
      longForm.standard_config = product.config
    }
    longStockQty.value = product.stock_qty ?? 0
  } else {
    longStockQty.value = null
  }
}

// 短租订单型号变化时自动填充配置和库存
const handleShortModelChange = (value) => {
  const product = productCodes.value.find(p => p.product_code === value)
  if (product) {
    if (product.config) {
      shortForm.standard_config = product.config
    }
    shortStockQty.value = product.stock_qty ?? 0
  } else {
    shortStockQty.value = null
  }
}

// 获取长租订单数据
const fetchLongData = async () => {
  longLoading.value = true
  try {
    const params = {
      page: longPagination.page,
      pageSize: longPagination.pageSize,
      customer_name: longSearchForm.customer_name,
      order_no: longSearchForm.order_no
    }
    if (longSearchForm.dateRange && longSearchForm.dateRange.length === 2) {
      params.start_date = longSearchForm.dateRange[0]
      params.end_date = longSearchForm.dateRange[1]
    }
    const res = await getLongTermOrders(params)
    longTableData.value = res.data.list || []
    longPagination.total = res.data.total || 0
  } catch (error) {
    console.error('获取长租订单数据失败:', error)
    longTableData.value = []
    longPagination.total = 0
  } finally {
    longLoading.value = false
  }
}

// 获取短租订单数据
const fetchShortData = async () => {
  shortLoading.value = true
  try {
    const params = {
      page: shortPagination.page,
      pageSize: shortPagination.pageSize,
      customer_name: shortSearchForm.customer_name,
      order_no: shortSearchForm.order_no
    }
    if (shortSearchForm.dateRange && shortSearchForm.dateRange.length === 2) {
      params.start_date = shortSearchForm.dateRange[0]
      params.end_date = shortSearchForm.dateRange[1]
    }
    const res = await getShortTermOrders(params)
    shortTableData.value = res.data.list || []
    shortPagination.total = res.data.total || 0
  } catch (error) {
    console.error('获取短租订单数据失败:', error)
    shortTableData.value = []
    shortPagination.total = 0
  } finally {
    shortLoading.value = false
  }
}

// 重置长租搜索
const resetLongSearch = () => {
  longSearchForm.customer_name = ''
  longSearchForm.order_no = ''
  longSearchForm.dateRange = null
  longPagination.page = 1
  fetchLongData()
}

// 重置短租搜索
const resetShortSearch = () => {
  shortSearchForm.customer_name = ''
  shortSearchForm.order_no = ''
  shortSearchForm.dateRange = null
  shortPagination.page = 1
  fetchShortData()
}

// 获取租金策略数据
const fetchStrategyData = async () => {
  loading.value = true
  try {
    const params = {
      page: strategyPagination.page,
      pageSize: strategyPagination.pageSize,
      name: strategySearchForm.name,
      is_active: strategySearchForm.is_active
    }
    const res = await getRentalStrategies(params)
    strategyTableData.value = res.data.list || []
    strategyPagination.total = res.data.total || 0
  } catch (error) {
    console.error('获取租金策略数据失败:', error)
    strategyTableData.value = []
    strategyPagination.total = 0
  } finally {
    loading.value = false
  }
}

// 获取启用的租金策略（供下拉选择）
const fetchActiveStrategies = async () => {
  try {
    const res = await getActiveRentalStrategies()
    activeStrategies.value = res.data || []
  } catch (error) {
    console.error('获取启用的租金策略失败:', error)
  }
}

// 重置策略搜索
const resetStrategySearch = () => {
  strategySearchForm.name = ''
  strategySearchForm.is_active = ''
  strategyPagination.page = 1
  fetchStrategyData()
}

// 获取退租记录数据
const fetchReturnData = async () => {
  returnLoading.value = true
  try {
    const params = {
      page: returnPagination.page,
      pageSize: returnPagination.pageSize,
      customer_name: returnSearchForm.customer_name,
      return_no: returnSearchForm.return_no
    }
    if (returnSearchForm.dateRange && returnSearchForm.dateRange.length === 2) {
      params.start_date = returnSearchForm.dateRange[0]
      params.end_date = returnSearchForm.dateRange[1]
    }
    const res = await getRentalReturns(params)
    returnTableData.value = res.data.list || []
    returnPagination.total = res.data.total || 0
    returnTabLoaded.value = true
  } catch (error) {
    console.error('获取退租记录数据失败:', error)
    returnTableData.value = []
    returnPagination.total = 0
  } finally {
    returnLoading.value = false
  }
}

// 重置退租记录搜索
const resetReturnSearch = () => {
  returnSearchForm.customer_name = ''
  returnSearchForm.return_no = ''
  returnSearchForm.dateRange = null
  returnPagination.page = 1
  fetchReturnData()
}

const handleEditReturn = (row) => {
  Object.assign(editReturnForm, {
    id: row.id,
    return_no: row.return_no,
    order_no: row.order_no,
    return_quantity: row.return_quantity,
    return_date: row.return_date,
    return_reason: row.return_reason || '',
    device_condition: row.device_condition || 'good',
    deposit_refund: parseFloat(row.deposit_refund) || 0,
    rent_settlement: parseFloat(row.rent_settlement) || 0,
    deduction_amount: parseFloat(row.deduction_amount) || 0,
    deduction_reason: row.deduction_reason || '',
    remark: row.remark || ''
  })
  editReturnDialogVisible.value = true
}

const handleEditReturnSubmit = async () => {
  const valid = await editReturnFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitLoading.value = true
  try {
    await updateRentalReturn(editReturnForm.id, {
      return_quantity: editReturnForm.return_quantity,
      return_date: editReturnForm.return_date,
      return_reason: editReturnForm.return_reason,
      device_condition: editReturnForm.device_condition,
      deposit_refund: editReturnForm.deposit_refund,
      rent_settlement: editReturnForm.rent_settlement,
      deduction_amount: editReturnForm.deduction_amount,
      deduction_reason: editReturnForm.deduction_reason,
      actual_refund: editReturnActualRefund.value,
      remark: editReturnForm.remark
    })
    ElMessage.success('更新成功')
    editReturnDialogVisible.value = false
    fetchReturnData()
    // 同步刷新订单列表
    if (activeTab.value === 'long') fetchLongData()
    else if (activeTab.value === 'short') fetchShortData()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '更新失败')
  } finally {
    submitLoading.value = false
  }
}

const handleEditReturnDialogClose = () => {
  editReturnFormRef.value?.resetFields()
}

const handleDeleteReturn = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定删除退租记录 ${row.return_no} 吗？删除后将回滚订单数量和库存`,
      '提示',
      { type: 'warning' }
    )
    await deleteRentalReturn(row.id)
    ElMessage.success('删除成功')
    fetchReturnData()
    // 同步刷新订单列表
    if (activeTab.value === 'long') fetchLongData()
    else if (activeTab.value === 'short') fetchShortData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '删除失败')
    }
  }
}

const handleTabChange = (tab) => {
  // 切换tab时加载对应数据（如果尚未加载）
  if (tab === 'long' && longTableData.value.length === 0) {
    fetchLongData()
  } else if (tab === 'short' && shortTableData.value.length === 0) {
    fetchShortData()
  } else if (tab === 'strategy' && strategyTableData.value.length === 0) {
    fetchStrategyData()
  } else if (tab === 'returns' && !returnTabLoaded.value) {
    fetchReturnData()
  }
}

const resetLongForm = () => {
  Object.assign(longForm, {
    customer_id: null,
    model: '',
    standard_config: '',
    quantity: 1,
    start_date: '',
    end_date: '',
    monthly_rent: 0,
    rent_payment_method: null,  // 使用策略id
    received_rent: 0,
    deposit_unit_price: 0,
    deposit: 0,
    payment_method: 'alipay',
    remark: '',
    payable: 0,
    receivable: 0,
    daily_cash_flow: 0
  })
}

const resetShortForm = () => {
  Object.assign(shortForm, {
    customer_id: null,
    model: '',
    standard_config: '',
    quantity: 1,
    start_date: '',
    end_date: '',
    monthly_rent: 0,
    rent_payment_method: null,
    received_rent: 0,
    deposit_unit_price: 0,
    deposit: 0,
    payment_method: 'alipay',
    remark: '',
    payable: 0,
    receivable: 0,
    daily_cash_flow: 0
  })
}

const handleAdd = () => {
  isEdit.value = false
  editingId.value = null
  fetchCustomers()
  fetchProductCodes()
  longStockQty.value = null
  shortStockQty.value = null
  if (activeTab.value === 'long') {
    resetLongForm()
    longDialogVisible.value = true
  } else {
    resetShortForm()
    shortDialogVisible.value = true
  }
}

const handleEdit = (row) => {
  isEdit.value = true
  editingId.value = row.id
  fetchCustomers()
  fetchProductCodes()
  if (activeTab.value === 'long') {
    Object.assign(longForm, {
      customer_id: row.customer_id,
      model: row.model || '',
      standard_config: row.standard_config || '',
      quantity: row.quantity || 1,
      start_date: row.start_date || '',
      end_date: row.end_date || '',
      monthly_rent: row.monthly_rent || 0,
      rent_payment_method: row.rent_payment_method || null,  // 使用策略id
      received_rent: row.received_rent || 0,
      deposit_unit_price: row.deposit_unit_price || 0,
      payment_method: row.payment_method || 'alipay',
      remark: row.remark || '',
      daily_cash_flow: row.daily_cash_flow || 0
    })
    // 手动计算押金合计
    longForm.deposit = (longForm.deposit_unit_price || 0) * (longForm.quantity || 1)
    longDialogVisible.value = true
  } else {
    Object.assign(shortForm, {
      customer_id: row.customer_id,
      model: row.model || '',
      standard_config: row.standard_config || '',
      quantity: row.quantity || 1,
      start_date: row.start_date || '',
      end_date: row.end_date || '',
      monthly_rent: row.monthly_rent || 0,
      rent_payment_method: row.rent_payment_method || null,
      received_rent: row.received_rent || 0,
      deposit_unit_price: row.deposit_unit_price || 0,
      payment_method: row.payment_method || 'alipay',
      remark: row.remark || '',
      daily_cash_flow: row.daily_cash_flow || 0
    })
    // 手动计算押金合计
    shortForm.deposit = (shortForm.deposit_unit_price || 0) * (shortForm.quantity || 1)
    shortDialogVisible.value = true
  }
}

const handleLongSubmit = async () => {
  const valid = await longFormRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    const data = { ...longForm, rental_type: 'long_term' }
    if (isEdit.value) {
      await updateRentalOrder(editingId.value, data)
      ElMessage.success('更新成功')
    } else {
      await createRentalOrder(data)
      ElMessage.success('创建成功')
    }
    longDialogVisible.value = false
    fetchLongData()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '操作失败')
  } finally {
    submitLoading.value = false
  }
}

const handleShortSubmit = async () => {
  const valid = await shortFormRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    const data = { ...shortForm, rental_type: 'short_term' }
    if (isEdit.value) {
      await updateRentalOrder(editingId.value, data)
      ElMessage.success('更新成功')
    } else {
      await createRentalOrder(data)
      ElMessage.success('创建成功')
    }
    shortDialogVisible.value = false
    fetchShortData()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '操作失败')
  } finally {
    submitLoading.value = false
  }
}

const handleReturn = (row) => {
  // 设置退租订单信息
  Object.assign(returnOrder, {
    id: row.id,
    order_no: row.order_no,
    customer_name: row.customer_name,
    model: row.model,
    quantity: row.quantity,
    original_quantity: row.original_quantity || row.quantity,
    returned_quantity: row.returned_quantity || 0,
    current_quantity: row.current_quantity ?? row.quantity
  })

  // 使用本地时间生成默认退租日期
  const now = new Date()
  const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  // 重置退租表单
  Object.assign(returnForm, {
    return_quantity: 1,
    return_date: localDate,
    return_reason: '',
    device_condition: 'good',
    deposit_refund: 0,
    rent_settlement: 0,
    deduction_amount: 0,
    deduction_reason: '',
    remark: ''
  })

  returnDialogVisible.value = true
}

// 退租对话框关闭时重置表单
const handleReturnDialogClose = () => {
  returnFormRef.value?.resetFields()
}

// 提交退租
const handleReturnSubmit = async () => {
  const valid = await returnFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitLoading.value = true
  try {
    await partialReturn(returnOrder.id, returnForm)
    ElMessage.success('退租成功')
    returnDialogVisible.value = false

    // 刷新订单列表
    if (activeTab.value === 'long') {
      fetchLongData()
    } else if (activeTab.value === 'short') {
      fetchShortData()
    }

    // 如果退租记录Tab已加载，也刷新
    if (returnTabLoaded.value) {
      fetchReturnData()
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '退租失败')
  } finally {
    submitLoading.value = false
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定删除该订单吗？删除后不可恢复', '提示', { type: 'warning' })
    await deleteRentalOrder(row.id)
    ElMessage.success('删除成功')
    if (activeTab.value === 'long') {
      fetchLongData()
    } else {
      fetchShortData()
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '删除失败')
    }
  }
}

// ==================== 租金策略相关方法 ====================

const resetStrategyForm = () => {
  Object.assign(strategyForm, {
    name: '',
    total_days: 30,
    billing_months: 1,
    rental_months: 1,
    description: '',
    is_system: false,
    is_active: true,
    sort_order: 0
  })
}

const handleAddStrategy = () => {
  isEditStrategy.value = false
  editingStrategyId.value = null
  resetStrategyForm()
  strategyDialogVisible.value = true
}

const handleEditStrategy = (row) => {
  isEditStrategy.value = true
  editingStrategyId.value = row.id
  Object.assign(strategyForm, {
    name: row.name,
    total_days: row.total_days,
    billing_months: row.billing_months,
    rental_months: row.rental_months || row.billing_months,
    description: row.description || '',
    is_system: row.is_system,
    is_active: row.is_active,
    sort_order: row.sort_order || 0
  })
  strategyDialogVisible.value = true
}

const handleStrategySubmit = async () => {
  const valid = await strategyFormRef.value.validate().catch(() => false)
  if (!valid) return
  submitLoading.value = true
  try {
    if (isEditStrategy.value) {
      await updateRentalStrategy(editingStrategyId.value, strategyForm)
      ElMessage.success('更新成功')
    } else {
      await createRentalStrategy(strategyForm)
      ElMessage.success('创建成功')
    }
    strategyDialogVisible.value = false
    fetchStrategyData()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '操作失败')
  } finally {
    submitLoading.value = false
  }
}

const handleDeleteStrategy = async (row) => {
  if (row.is_system) {
    ElMessage.warning('系统预设策略不可删除')
    return
  }
  try {
    await ElMessageBox.confirm('确定删除该策略吗？删除后不可恢复', '提示', { type: 'warning' })
    await deleteRentalStrategy(row.id)
    ElMessage.success('删除成功')
    fetchStrategyData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '删除失败')
    }
  }
}

onMounted(() => {
  // 初始化时加载长租订单数据（默认tab）
  fetchLongData()
  // 加载启用的租金策略（供下拉选择）
  fetchActiveStrategies()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.toolbar {
  margin-bottom: 16px;
}
.search-form {
  margin-bottom: 20px;
}
.text-red {
  color: #f56c6c;
}
.text-green {
  color: #67c23a;
}
.form-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
  margin-top: 4px;
}
.calc-log-textarea :deep(.el-textarea__inner) {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.6;
  background-color: #f5f7fa;
  color: #606266;
}
.return-order-info {
  margin-bottom: 16px;
}
.quantity-display {
  color: #e6a23c;
  font-weight: 500;
}
.text-primary {
  color: #409eff;
  font-weight: 600;
}
.actual-refund {
  display: flex;
  align-items: center;
  gap: 8px;
}
.actual-refund span:first-child {
  font-size: 18px;
  font-weight: 600;
}
.refund-formula {
  font-size: 12px;
  color: #909399;
}
</style>
