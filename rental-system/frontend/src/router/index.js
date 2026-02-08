import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login/index.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/',
    component: () => import('../layout/index.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/dashboard/index.vue'),
        meta: { title: '首页' }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('../views/users/index.vue'),
        meta: { title: '用户管理' }
      },
      {
        path: 'parts',
        name: 'Parts',
        component: () => import('../views/parts/index.vue'),
        meta: { title: '配件管理' }
      },
      {
        path: 'products',
        name: 'Products',
        component: () => import('../views/products/index.vue'),
        meta: { title: '成品管理' }
      },
      {
        path: 'customers',
        name: 'Customers',
        component: () => import('../views/customers/index.vue'),
        meta: { title: '客户管理' }
      },
      {
        path: 'devices',
        name: 'Devices',
        component: () => import('../views/devices/index.vue'),
        meta: { title: '设备管理' }
      },
      {
        path: 'assemblies',
        name: 'Assemblies',
        component: () => import('../views/assemblies/index.vue'),
        meta: { title: '装机管理' }
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('../views/orders/index.vue'),
        meta: { title: '订单管理' }
      },
      {
        path: 'contracts',
        name: 'Contracts',
        component: () => import('../views/contracts/index.vue'),
        meta: { title: '合同管理' }
      }
      // ContractOrders 页面已停用（合同订单改为关联租赁订单）
      // {
      //   path: 'contracts/orders',
      //   name: 'ContractOrders',
      //   component: () => import('../views/contracts/orders.vue'),
      //   meta: { title: '合同订单' }
      // }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  
  if (to.meta.public) {
    next()
  } else if (!token) {
    next('/login')
  } else {
    next()
  }
})

export default router

