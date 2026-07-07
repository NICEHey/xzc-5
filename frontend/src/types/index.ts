export type OrderStatus = 'PENDING_PAY' | 'PAID' | 'PENDING_SHIP' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

export type CouponType = 'FIXED' | 'PERCENT'

export type CouponStatus = 'UNUSED' | 'USED' | 'EXPIRED'

export type PromotionType = 'FULL_REDUCTION' | 'DISCOUNT'

export type RecommendationType = 'HOME' | 'CATEGORY'

export interface ApiResponse<T = any> {
  code: number
  message: string
  data?: T
}

export interface PaginationData<T> {
  list: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface Admin {
  id: number
  username: string
}

export interface User {
  id: number
  username: string
  email?: string
  phone?: string
  levelId: number
  points: number
  status: boolean
  createdAt: string
  updatedAt: string
  level?: UserLevel
}

export interface UserLevel {
  id: number
  name: string
  description?: string
  discount: number
  minPoints: number
}

export interface UserPointsLog {
  id: number
  userId: number
  change: number
  balance: number
  reason: string
  createdAt: string
}

export interface Category {
  id: number
  name: string
  parentId?: number
  sortOrder: number
  status: boolean
  createdAt: string
  updatedAt: string
  children?: Category[]
}

export interface Product {
  id: number
  name: string
  categoryId: number
  description?: string
  price: number
  originalPrice: number
  status: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  category?: Category
  skus?: ProductSKU[]
  images?: ProductImage[]
}

export interface ProductSKU {
  id: number
  productId: number
  sku: string
  name: string
  price: number
  stock: number
  status: boolean
  product?: Product
}

export interface ProductImage {
  id: number
  productId: number
  url: string
  sortOrder: number
}

export interface Order {
  id: number
  orderNo: string
  userId: number
  status: OrderStatus
  statusText?: string
  totalAmount: number
  discountAmount: number
  payAmount: number
  payTime?: string
  shipTime?: string
  completeTime?: string
  cancelTime?: string
  refundAmount?: number
  refundTime?: string
  refundReason?: string
  logisticsCompany?: string
  trackingNo?: string
  address: any
  remark?: string
  createdAt: string
  updatedAt: string
  user?: User
  items?: OrderItem[]
}

export interface OrderItem {
  id: number
  orderId: number
  skuId: number
  productId: number
  name: string
  skuName: string
  price: number
  quantity: number
  sku?: ProductSKU
}

export interface Coupon {
  id: number
  name: string
  type: CouponType
  value: number
  minAmount: number
  totalCount: number
  usedCount: number
  perUserLimit: number
  startTime: string
  endTime: string
  status: boolean
  createdAt: string
  updatedAt: string
}

export interface CouponUser {
  id: number
  userId: number
  couponId: number
  status: CouponStatus
  usedTime?: string
  orderId?: number
}

export interface Promotion {
  id: number
  name: string
  type: PromotionType
  description?: string
  rules: any
  startTime: string
  endTime: string
  status: boolean
  createdAt: string
  updatedAt: string
}

export interface ProductRecommendation {
  id: number
  productId: number
  type: RecommendationType
  sortOrder: number
  status: boolean
  createdAt: string
  updatedAt: string
  product?: Product
}

export interface Address {
  id: number
  userId: number
  name: string
  phone: string
  province: string
  city: string
  district: string
  detail: string
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface DashboardStats {
  todaySales: number
  todayOrders: number
  todayNewUsers: number
  totalUsers: number
  totalProducts: number
  pendingOrders: number
  orderGrowth: string
  topProducts: { productId: number; name: string; sales: number }[]
}

export interface SalesTrend {
  labels: string[]
  data: number[]
}
