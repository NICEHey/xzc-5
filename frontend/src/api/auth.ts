import axios from './axios'
import { Admin } from '../types'

export interface LoginResponse {
  token: string
  admin: Admin
}

export const login = (username: string, password: string) => {
  return axios.post<LoginResponse>('/auth/login', { username, password })
}

export const logout = () => {
  return axios.post('/auth/logout')
}
