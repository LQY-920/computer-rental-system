<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <!-- 客户总数 - admin/salesman -->
      <el-col :span="6" v-if="showCard('salesman')">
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
      <!-- 设备总数 - all -->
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
      <!-- 租赁中 - admin/salesman -->
      <el-col :span="6" v-if="showCard('salesman')">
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
      <!-- 配件种类 - admin/stockman -->
      <el-col :span="6" v-if="showCard('stockman')">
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

    <!-- 退租统计行 - admin/salesman -->
    <el-row :gutter="20" style="margin-top: 20px;" v-if="showCard('salesman')">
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
            <p>当前角色：<el-tag :type="roleTagType">{{ roleLabel }}</el-tag></p>
            <p>可操作模块：</p>
            <ul>
              <template v-if="role === 'admin'">
                <li><strong>用户管理</strong>：管理系统用户账户</li>
                <li><strong>客户管理</strong>：维护客户基础信息</li>
                <li><strong>配件管理</strong>：配件入库、库存管理</li>
                <li><strong>成品管理</strong>：成品装配、入库管理</li>
                <li><strong>设备管理</strong>：设备档案、状态管理</li>
                <li><strong>租赁管理</strong>：长租/短租订单管理</li>
              </template>
              <template v-else-if="role === 'stockman'">
                <li><strong>配件管理</strong>：配件入库、库存管理</li>
                <li><strong>成品管理</strong>：成品装配、入库管理</li>
                <li><strong>装机管理</strong>：装机记录管理</li>
              </template>
              <template v-else-if="role === 'salesman'">
                <li><strong>客户管理</strong>：维护客户基础信息</li>
                <li><strong>订单管理</strong>：长租/短租订单管理</li>
                <li><strong>合同管理</strong>：合同创建与管理</li>
              </template>
            </ul>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { RefreshLeft, TrendCharts, Wallet, Money } from '@element-plus/icons-vue'
import { useUserStore } from '../../stores/user'
import { getCustomers, getDevices, getRentalOrders, getPartsInventory, getRentalReturnStatistics } from '../../api'

const userStore = useUserStore()
const role = computed(() => userStore.role)

const roleLabel = computed(() => {
  const map = { admin: '管理员', stockman: '入库员', salesman: '销售员' }
  return map[role.value] || role.value
})
const roleTagType = computed(() => {
  const map = { admin: 'danger', stockman: 'warning', salesman: 'success' }
  return map[role.value] || ''
})

// 判断当前角色是否可见某类卡片
const showCard = (targetRole) => {
  return role.value === 'admin' || role.value === targetRole
}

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
    const promises = []
    const keys = []

    // 设备总数 - 所有角色
    promises.push(getDevices({ pageSize: 1 }).catch(() => ({ data: { total: 0 } })))
    keys.push('devices')

    // 客户/租赁 - admin/salesman
    if (role.value === 'admin' || role.value === 'salesman') {
      promises.push(getCustomers({ pageSize: 1 }).catch(() => ({ data: { total: 0 } })))
      keys.push('customers')
      promises.push(getRentalOrders({ status: 'active', pageSize: 1 }).catch(() => ({ data: { total: 0 } })))
      keys.push('renting')
    }

    // 配件 - admin/stockman
    if (role.value === 'admin' || role.value === 'stockman') {
      promises.push(getPartsInventory({ pageSize: 1 }).catch(() => ({ data: { total: 0 } })))
      keys.push('parts')
    }

    const results = await Promise.all(promises)
    const newStats = { customers: 0, devices: 0, renting: 0, parts: 0 }
    results.forEach((res, i) => {
      newStats[keys[i]] = res.data?.total || 0
    })
    stats.value = newStats
  } catch (error) {
    console.error('获取统计数据失败', error)
  }
}

const fetchReturnStats = async () => {
  if (role.value !== 'admin' && role.value !== 'salesman') return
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

