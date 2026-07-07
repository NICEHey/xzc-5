import axios from './axios'
import { DashboardStats, SalesTrend } from '../types'

export const getDashboardStats = () => {
  return axios.get<DashboardStats>('/stats/dashboard')
}

export const getSalesStats = (params: {
  type?: 'day' | 'week' | 'month'
}) => {
  return axios.get('/stats/sales', { params })
}

export const getUserStats = (params: {
  type?: 'day' | 'week' | 'month'
}) => {
  return axios.get('/stats/users', { params })
}

export const getProductStats = (params: {
  type?: 'day' | 'week' | 'month'
  threshold?: number
}) => {
  return axios.get('/stats/products', { params })
}

export const getOrderStats = (params: {
  type?: 'day' | 'week' | 'month'
}) => {
  return axios.get('/stats/orders', { params })
}

export const getSalesTrend = (params: {
  type?: 'day' | 'week' | 'month'
}) => {
  return axios.get<SalesTrend>('/stats/sales-trend', { params })
}
