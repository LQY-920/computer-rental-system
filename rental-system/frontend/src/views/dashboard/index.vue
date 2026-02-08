<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #409eff;">
              <el-icon size="24"><OfficeBuilding /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">客户总数</div>
              <div class="stat-value">{{ stats.customers }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #67c23a;">
              <el-icon size="24"><Monitor /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">设备总数</div>
              <div class="stat-value">{{ stats.devices }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #e6a23c;">
              <el-icon size="24"><Calendar /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">租赁中</div>
              <div class="stat-value">{{ stats.renting }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #f56c6c;">
              <el-icon size="24"><Box /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">配件种类</div>
              <div class="stat-value">{{ stats.parts }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 退租统计行 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #909399;">
              <el-icon size="24"><RefreshLeft /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">今日退租</div>
              <div class="stat-value">{{ returnStats.today_return_count }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #b88230;">
              <el-icon size="24"><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">本月退租</div>
              <div class="stat-value">{{ returnStats.month_return_count }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #67c23a;">
              <el-icon size="24"><Wallet /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">今日退款</div>
              <div class="stat-value">¥{{ Number(returnStats.today_return_amount || 0).toFixed(2) }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: #409eff;">
              <el-icon size="24"><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-title">本月退款</div>
              <div class="stat-value">¥{{ Number(returnStats.month_return_amount || 0).toFixed(2) }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <span>欢迎使用可易租管理系统</span>
          </template>
          <div class="welcome-content">
            <p>系统功能包括：</p>
            <ul>
              <li><strong>用户管理</strong>：管理系统用户账户</li>
              <li><strong>客户管理</strong>：维护客户基础信息</li>
              <li><strong>配件管理</strong>：配件入库、库存管理</li>
              <li><strong>成品管理</strong>：成品装配、入库管理</li>
              <li><strong>设备管理</strong>：设备档案、状态管理</li>
              <li><strong>租赁管理</strong>：长租/短租订单管理</li>
            </ul>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { RefreshLeft, TrendCharts, Wallet, Money } from '@element-plus/icons-vue'
import { getCustomers, getDevices, getRentalOrders, getPartsInventory, getRentalReturnStatistics } from '../../api'

const stats = ref({
  customers: 0,
  devices: 0,
  renting: 0,
  parts: 0
})

const returnStats = ref({
  today_return_count: 0,
  today_return_amount: 0,
  month_return_count: 0,
  month_return_amount: 0
})

const fetchStats = async () => {
  try {
    const [customersRes, devicesRes, ordersRes, partsRes] = await Promise.all([
      getCustomers({ pageSize: 1 }).catch(() => ({ data: { total: 0 } })),
      getDevices({ pageSize: 1 }).catch(() => ({ data: { total: 0 } })),
      getRentalOrders({ status: 'active', pageSize: 1 }).catch(() => ({ data: { total: 0 } })),
      getPartsInventory({ pageSize: 1 }).catch(() => ({ data: { total: 0 } }))
    ])
    stats.value = {
      customers: customersRes.data?.total || 0,
      devices: devicesRes.data?.total || 0,
      renting: ordersRes.data?.total || 0,
      parts: partsRes.data?.total || 0
    }
  } catch (error) {
    console.error('获取统计数据失败', error)
  }
}

const fetchReturnStats = async () => {
  try {
    const res = await getRentalReturnStatistics()
    returnStats.value = res.data || {
      today_return_count: 0,
      today_return_amount: 0,
      month_return_count: 0,
      month_return_amount: 0
    }
  } catch (error) {
    console.error('获取退租统计数据失败', error)
  }
}

onMounted(() => {
  fetchStats()
  fetchReturnStats()
})
</script>

<style scoped>
.dashboard {
  padding: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.stat-info {
  margin-left: 16px;
}

.stat-title {
  color: #909399;
  font-size: 14px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.welcome-content {
  line-height: 2;
}

.welcome-content ul {
  padding-left: 20px;
}
</style>

