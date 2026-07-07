import { Router } from 'express'
import {
  getSalesStats,
  getUserStats,
  getProductStats,
  getOrderStats,
  getDashboardStats,
  getSalesTrend
} from '../controllers/statsController'
import { authMiddleware } from '../middleware/auth'

const router = Router()

router.get('/dashboard', authMiddleware, getDashboardStats)
router.get('/sales', authMiddleware, getSalesStats)
router.get('/users', authMiddleware, getUserStats)
router.get('/products', authMiddleware, getProductStats)
router.get('/orders', authMiddleware, getOrderStats)
router.get('/sales-trend', authMiddleware, getSalesTrend)

export default router
