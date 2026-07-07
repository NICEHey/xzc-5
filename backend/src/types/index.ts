export type OrderStatus = 'PENDING_PAY' | 'PAID' | 'PENDING_SHIP' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'

export type CouponType = 'FIXED' | 'PERCENT'

export type CouponStatus = 'UNUSED' | 'USED' | 'EXPIRED'

export type PromotionType = 'FULL_REDUCTION' | 'DISCOUNT'

export type RecommendationType = 'HOME' | 'CATEGORY'

export interface PaginationParams {
  page: number
  pageSize: number
}
