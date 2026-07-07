import axios from './axios'
import { Coupon, Promotion, ProductRecommendation, PaginationData } from '../types'

export const getCouponList = (params: {
  page?: number
  pageSize?: number
  keyword?: string
  status?: boolean
}) => {
  return axios.get<PaginationData<Coupon>>('/marketing/coupons', { params })
}

export const getCouponDetail = (id: number) => {
  return axios.get<Coupon>(`/marketing/coupons/${id}`)
}

export const createCoupon = (data: {
  name: string
  type?: 'FIXED' | 'PERCENT'
  value: number
  minAmount?: number
  totalCount?: number
  perUserLimit?: number
  startTime: string
  endTime: string
}) => {
  return axios.post<Coupon>('/marketing/coupons', data)
}

export const updateCoupon = (id: number, data: {
  name?: string
  type?: 'FIXED' | 'PERCENT'
  value?: number
  minAmount?: number
  totalCount?: number
  perUserLimit?: number
  startTime?: string
  endTime?: string
  status?: boolean
}) => {
  return axios.put<Coupon>(`/marketing/coupons/${id}`, data)
}

export const deleteCoupon = (id: number) => {
  return axios.delete(`/marketing/coupons/${id}`)
}

export const getCouponStats = (id: number) => {
  return axios.get(`/marketing/coupons/${id}/stats`)
}

export const getPromotionList = (params: {
  page?: number
  pageSize?: number
  keyword?: string
  status?: boolean
}) => {
  return axios.get<PaginationData<Promotion>>('/marketing/promotions', { params })
}

export const getPromotionDetail = (id: number) => {
  return axios.get<Promotion>(`/marketing/promotions/${id}`)
}

export const createPromotion = (data: {
  name: string
  type?: 'FULL_REDUCTION' | 'DISCOUNT'
  description?: string
  rules?: any
  startTime: string
  endTime: string
}) => {
  return axios.post<Promotion>('/marketing/promotions', data)
}

export const updatePromotion = (id: number, data: {
  name?: string
  type?: 'FULL_REDUCTION' | 'DISCOUNT'
  description?: string
  rules?: any
  startTime?: string
  endTime?: string
  status?: boolean
}) => {
  return axios.put<Promotion>(`/marketing/promotions/${id}`, data)
}

export const deletePromotion = (id: number) => {
  return axios.delete(`/marketing/promotions/${id}`)
}

export const getRecommendationList = (params: {
  type?: 'HOME' | 'CATEGORY'
  page?: number
  pageSize?: number
}) => {
  return axios.get<PaginationData<ProductRecommendation>>('/marketing/recommendations', { params })
}

export const createRecommendation = (data: {
  productId: number
  type?: 'HOME' | 'CATEGORY'
  sortOrder?: number
}) => {
  return axios.post<ProductRecommendation>('/marketing/recommendations', data)
}

export const updateRecommendation = (id: number, data: {
  sortOrder?: number
  status?: boolean
}) => {
  return axios.put<ProductRecommendation>(`/marketing/recommendations/${id}`, data)
}

export const deleteRecommendation = (id: number) => {
  return axios.delete(`/marketing/recommendations/${id}`)
}
