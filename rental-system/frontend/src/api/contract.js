import request from './request';

// 合同管理API
export const contractApi = {
  // 获取合同列表
  getList: (params) => request.get('/contracts', { params }),

  // 获取合同详情
  getDetail: (id) => request.get(`/contracts/${id}`),

  // 创建合同
  create: (data) => request.post('/contracts', data),

  // 更新合同
  update: (id, data) => request.put(`/contracts/${id}`, data),

  // 删除合同
  delete: (id) => request.delete(`/contracts/${id}`),

  // 导出合同Word
  export: (id) => request.get(`/contracts/${id}/export`, { responseType: 'blob' }),

  // 获取可关联的租赁订单
  getAvailableOrders: (params) => request.get('/contracts/available-orders', { params })
};

// 合同订单管理API
export const contractOrderApi = {
  // 获取订单列表
  getList: (params) => request.get('/contracts/orders/list', { params }),
  
  // 获取订单详情
  getDetail: (id) => request.get(`/contracts/orders/${id}`),
  
  // 创建订单
  create: (data) => request.post('/contracts/orders', data),
  
  // 更新订单
  update: (id, data) => request.put(`/contracts/orders/${id}`, data),
  
  // 删除订单
  delete: (id) => request.delete(`/contracts/orders/${id}`),
  
  // 导出订单表Word
  export: (id) => request.get(`/contracts/orders/${id}/export`, { responseType: 'blob' })
};

