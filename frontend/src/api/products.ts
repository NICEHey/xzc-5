import axios from './axios'
import { Category, Product, ProductSKU, ProductImage, PaginationData } from '../types'

export const getCategoryTree = () => {
  return axios.get<Category[]>('/products/categories/tree')
}

export const getAllCategories = () => {
  return axios.get<Category[]>('/products/categories')
}

export const createCategory = (data: {
  name: string
  parentId?: number
  sortOrder?: number
}) => {
  return axios.post<Category>('/products/categories', data)
}

export const updateCategory = (id: number, data: {
  name?: string
  parentId?: number
  sortOrder?: number
  status?: boolean
}) => {
  return axios.put<Category>(`/products/categories/${id}`, data)
}

export const deleteCategory = (id: number) => {
  return axios.delete(`/products/categories/${id}`)
}

export const getProductList = (params: {
  page?: number
  pageSize?: number
  keyword?: string
  categoryId?: number
  status?: boolean
}) => {
  return axios.get<PaginationData<Product>>('/products', { params })
}

export const getProductDetail = (id: number) => {
  return axios.get<Product>(`/products/${id}`)
}

export const createProduct = (data: {
  name: string
  categoryId: number
  description?: string
  price: number
  originalPrice?: number
  skus?: {
    sku?: string
    name: string
    price: number
    stock?: number
    status?: boolean
  }[]
}) => {
  return axios.post<Product>('/products', data)
}

export const updateProduct = (id: number, data: {
  name?: string
  categoryId?: number
  description?: string
  price?: number
  originalPrice?: number
  status?: boolean
}) => {
  return axios.put<Product>(`/products/${id}`, data)
}

export const deleteProduct = (id: number) => {
  return axios.delete(`/products/${id}`)
}

export const toggleProductStatus = (id: number) => {
  return axios.post(`/products/${id}/toggle-status`)
}

export const getProductSKUList = (productId: number) => {
  return axios.get<ProductSKU[]>(`/products/${productId}/skus`)
}

export const createProductSKU = (productId: number, data: {
  sku?: string
  name: string
  price: number
  stock?: number
}) => {
  return axios.post<ProductSKU>(`/products/${productId}/skus`, data)
}

export const updateProductSKU = (id: number, data: {
  name?: string
  price?: number
  stock?: number
  status?: boolean
}) => {
  return axios.put<ProductSKU>(`/products/skus/${id}`, data)
}

export const deleteProductSKU = (id: number) => {
  return axios.delete(`/products/skus/${id}`)
}

export const updateStock = (skuId: number, data: {
  stock: number
  type?: 'SET' | 'INCREMENT' | 'DECREMENT'
}) => {
  return axios.post(`/products/skus/${skuId}/stock`, data)
}

export const batchUpdateStock = (data: {
  items: {
    skuId: number
    stock: number
    type?: 'SET' | 'INCREMENT' | 'DECREMENT'
  }[]
}) => {
  return axios.post('/products/skus/batch-stock', data)
}

export const uploadProductImages = (productId: number, files: File[]) => {
  const formData = new FormData()
  files.forEach(file => formData.append('images', file))
  return axios.post<ProductImage[]>(`/products/${productId}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

export const deleteProductImage = (id: number) => {
  return axios.delete(`/products/images/${id}`)
}

export const getStockAlertList = (params: {
  threshold?: number
}) => {
  return axios.get<ProductSKU[]>('/products/stock-alert', { params })
}
