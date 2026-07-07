import axios from 'axios'
import { message } from 'antd'
import { ApiResponse } from '../types'

const instance = axios.create({
  baseURL: '/api',
  timeout: 30000
})

instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

instance.interceptors.response.use(
  (response) => {
    const data = response.data as ApiResponse
    if (data.code === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('admin')
      window.location.href = '/login'
      message.error('登录已过期，请重新登录')
      return Promise.reject(new Error(data.message))
    }
    if (data.code !== 200) {
      message.error(data.message)
      return Promise.reject(new Error(data.message))
    }
    return data
  },
  (error) => {
    message.error(error.message || '请求失败')
    return Promise.reject(error)
  }
)

export default instance
