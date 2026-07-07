import axios from './axios'
import { User, UserLevel, UserPointsLog, PaginationData } from '../types'

export const getUserList = (params: {
  page?: number
  pageSize?: number
  keyword?: string
  status?: boolean
}) => {
  return axios.get<PaginationData<User>>('/users', { params })
}

export const getUserDetail = (id: number) => {
  return axios.get<User>(`/users/${id}`)
}

export const createUser = (data: {
  username: string
  password: string
  email?: string
  phone?: string
  levelId?: number
}) => {
  return axios.post<User>('/users', data)
}

export const updateUser = (id: number, data: {
  username?: string
  email?: string
  phone?: string
  levelId?: number
  status?: boolean
}) => {
  return axios.put<User>(`/users/${id}`, data)
}

export const deleteUser = (id: number) => {
  return axios.delete(`/users/${id}`)
}

export const toggleUserStatus = (id: number) => {
  return axios.post(`/users/${id}/toggle-status`)
}

export const getUserPointsLogs = (id: number, params: {
  page?: number
  pageSize?: number
}) => {
  return axios.get<PaginationData<UserPointsLog>>(`/users/${id}/points-logs`, { params })
}

export const updateUserPoints = (id: number, data: {
  change: number
  reason?: string
}) => {
  return axios.post(`/users/${id}/points`, data)
}

export const getUserLevelList = () => {
  return axios.get<UserLevel[]>('/users/levels')
}

export const createUserLevel = (data: {
  name: string
  description?: string
  discount?: number
  minPoints?: number
}) => {
  return axios.post<UserLevel>('/users/levels', data)
}

export const updateUserLevel = (id: number, data: {
  name?: string
  description?: string
  discount?: number
  minPoints?: number
}) => {
  return axios.put<UserLevel>(`/users/levels/${id}`, data)
}

export const deleteUserLevel = (id: number) => {
  return axios.delete(`/users/levels/${id}`)
}
