import axios from './axios'
import { Order, PaginationData, OrderStatus } from '../types'

export const getOrderList = (params: {
  page?: number
  pageSize?: number
  keyword?: string
  status?: OrderStatus
  startTime?: string
  endTime?: string
}) => {
  return axios.get<PaginationData<Order>>('/orders', { params })
}

export const getOrderDetail = (id: number) => {
  return axios.get<Order>(`/orders/${id}`)
}

export const createOrder = (data: {
  userId: number
  items: {
    skuId: number
    quantity: number
  }[]
  address?: any
  addressId?: number
  remark?: string
  couponUserId?: number
}) => {
  return axios.post<Order>('/orders', data)
}

export const updateOrderStatus = (id: number, status: OrderStatus) => {
  return axios.put(`/orders/${id}/status`, { status })
}

export const payOrder = (id: number) => {
  return axios.post(`/orders/${id}/pay`)
}

export const pendingShipOrder = (id: number) => {
  return axios.post(`/orders/${id}/pending-ship`)
}

export const shipOrder = (id: number, data: {
  logisticsCompany: string
  trackingNo: string
}) => {
  return axios.post(`/orders/${id}/ship`, data)
}

export const completeOrder = (id: number) => {
  return axios.post(`/orders/${id}/complete`)
}

export const cancelOrder = (id: number) => {
  return axios.post(`/orders/${id}/cancel`)
}

export const refundOrder = (id: number, data: {
  refundAmount?: number
  refundReason?: string
}) => {
  return axios.post(`/orders/${id}/refund`, data)
}
