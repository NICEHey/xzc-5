import axios from './axios'
import { Address } from '../types'

export const createAddress = (data: {
  userId: number
  name: string
  phone: string
  province: string
  city: string
  district: string
  detail: string
  isDefault?: boolean
}) => {
  return axios.post('/addresses', data)
}

export const getUserAddresses = (userId: number) => {
  return axios.get(`/addresses/user/${userId}`)
}

export const getDefaultAddress = (userId: number) => {
  return axios.get(`/addresses/user/${userId}/default`)
}

export const updateAddress = (userId: number, addressId: number, data: {
  name: string
  phone: string
  province: string
  city: string
  district: string
  detail: string
  isDefault?: boolean
}) => {
  return axios.put(`/addresses/user/${userId}/${addressId}`, data)
}

export const deleteAddress = (userId: number, addressId: number) => {
  return axios.delete(`/addresses/user/${userId}/${addressId}`)
}

export const setDefaultAddress = (userId: number, addressId: number) => {
  return axios.post(`/addresses/user/${userId}/${addressId}/default`)
}