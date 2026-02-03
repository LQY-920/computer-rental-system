import request from './request'

// 登录
export const login = (data) => request.post('/auth/login', data)

// 获取当前用户信息
export const getCurrentUser = () => request.get('/auth/me')

// 修改密码
export const changePassword = (data) => request.put('/auth/password', data)

// 获取用户列表
export const getUsers = (params) => request.get('/users', { params })

// 创建用户
export const createUser = (data) => request.post('/users', data)

// 更新用户
export const updateUser = (id, data) => request.put(`/users/${id}`, data)

// 删除用户
export const deleteUser = (id) => request.delete(`/users/${id}`)

// 重置密码
export const resetPassword = (id, data) => request.put(`/users/${id}/reset-password`, data)

