import request from './request'

// 配件入库列表
export const getParts = (params) => request.get('/parts', { params })

// 配件入库
export const createPart = (data) => request.post('/parts', data)

// 更新配件
export const updatePart = (id, data) => request.put(`/parts/${id}`, data)

// 删除配件
export const deletePart = (id) => request.delete(`/parts/${id}`)

// 配件库存
export const getPartsInventory = (params) => request.get('/parts/inventory', { params })

// 配件类型列表（分页）
export const getPartTypes = (params) => request.get('/parts/types', { params })

// 获取所有配件类型
export const getAllPartTypes = () => request.get('/parts/types/all')

// 创建配件类型
export const createPartType = (data) => request.post('/parts/types', data)

// 更新配件类型
export const updatePartType = (id, data) => request.put(`/parts/types/${id}`, data)

// 删除配件类型
export const deletePartType = (id) => request.delete(`/parts/types/${id}`)

// 配件零售列表
export const getPartSales = (params) => request.get('/parts/sales', { params })

// 创建配件零售订单
export const createPartSale = (data) => request.post('/parts/sales', data)

// 获取可零售配件列表
export const getAvailablePartsForSale = (params) => request.get('/parts/sales/available', { params })

// 删除配件零售订单（退货）
export const deletePartSale = (id) => request.delete(`/parts/sales/${id}`)

// 配件报废列表
export const getPartScraps = (params) => request.get('/parts/scraps', { params })

// 创建配件报废记录
export const createPartScrap = (data) => request.post('/parts/scraps', data)

// 获取可报废配件列表
export const getAvailablePartsForScrap = (params) => request.get('/parts/scraps/available', { params })

// 删除配件报废记录（取消报废）
export const deletePartScrap = (id) => request.delete(`/parts/scraps/${id}`)

// 成品列表
export const getProducts = (params) => request.get('/products', { params })

// 成品库存
export const getProductsInventory = (params) => request.get('/products/inventory', { params })

// 创建成品
export const createProduct = (data) => request.post('/products', data)

// 更新成品
export const updateProduct = (id, data) => request.put(`/products/${id}`, data)

// 删除成品
export const deleteProduct = (id) => request.delete(`/products/${id}`)

// 赋码：绑定条码
export const bindProductBarcode = (id, data) => request.post(`/products/${id}/bind-barcode`, data)

// 赋码汇总
export const getProductBarcodeSummary = (params) => request.get('/products/barcode-summary', { params })

// 赋码明细
export const getProductBarcodeDetails = (params) => request.get('/products/barcode-details', { params })

// 扫码追溯
export const getDeviceByBarcode = (barcode) => request.get(`/devices/by-barcode/${barcode}`)

// 根据型号查询最后一次入库记录
export const getLastInboundByCode = (code) => request.get(`/products/code/${code}/last-inbound`)

// 获取所有型号列表（去重）
export const getAllProductCodes = () => request.get('/products/codes/all')

// 客户列表
export const getCustomers = (params) => request.get('/customers', { params })

// 获取所有客户
export const getAllCustomers = () => request.get('/customers/all')

// 创建客户
export const createCustomer = (data) => request.post('/customers', data)

// 更新客户
export const updateCustomer = (id, data) => request.put(`/customers/${id}`, data)

// 删除客户
export const deleteCustomer = (id) => request.delete(`/customers/${id}`)

// 设备列表
export const getDevices = (params) => request.get('/devices', { params })

// 创建设备
export const createDevice = (data) => request.post('/devices', data)

// 更新设备
export const updateDevice = (id, data) => request.put(`/devices/${id}`, data)

// 删除设备
export const deleteDevice = (id) => request.delete(`/devices/${id}`)

// 租赁订单列表
export const getRentalOrders = (params) => request.get('/rentals', { params })

// 长租订单
export const getLongTermOrders = (params) => request.get('/rentals/long-term', { params })

// 短租订单
export const getShortTermOrders = (params) => request.get('/rentals/short-term', { params })

// 创建租赁订单
export const createRentalOrder = (data) => request.post('/rentals', data)

// 更新订单
export const updateRentalOrder = (id, data) => request.put(`/rentals/${id}`, data)

// 退租
export const returnRental = (id, data) => request.post(`/rentals/${id}/return`, data)

// 部分退租
export const partialReturn = (id, data) => request.post(`/rentals/${id}/partial-return`, data)

// 获取某订单的退租记录
export const getOrderReturns = (id) => request.get(`/rentals/${id}/returns`)

// 获取退租记录列表
export const getRentalReturns = (params) => request.get('/rental-returns', { params })

// 获取退租统计数据
export const getRentalReturnStatistics = () => request.get('/rental-returns/statistics')

// 更新退租记录
export const updateRentalReturn = (id, data) => request.put(`/rental-returns/${id}`, data)

// 删除退租记录
export const deleteRentalReturn = (id) => request.delete(`/rental-returns/${id}`)

// 删除订单
export const deleteRentalOrder = (id) => request.delete(`/rentals/${id}`)

// 装机管理
export const getAssemblies = (params) => request.get('/assemblies', { params })

// 创建装机记录
export const createAssembly = (data) => request.post('/assemblies', data)

// 更新装机记录
export const updateAssembly = (id, data) => request.put(`/assemblies/${id}`, data)

// 删除装机记录
export const deleteAssembly = (id) => request.delete(`/assemblies/${id}`)

// 获取可用配件库存（用于装机选择）
export const getAvailableParts = (params) => request.get('/assemblies/available-parts', { params })

// 根据型号查询装机记录
export const getAssemblyByCode = (code) => request.get(`/assemblies/code/${code}`)

// 租金策略列表（分页）
export const getRentalStrategies = (params) => request.get('/rental-strategies', { params })

// 获取启用的租金策略
export const getActiveRentalStrategies = () => request.get('/rental-strategies/active')

// 创建租金策略
export const createRentalStrategy = (data) => request.post('/rental-strategies', data)

// 更新租金策略
export const updateRentalStrategy = (id, data) => request.put(`/rental-strategies/${id}`, data)

// 删除租金策略
export const deleteRentalStrategy = (id) => request.delete(`/rental-strategies/${id}`)

