import { Router } from 'express'
import {
  getCouponList,
  getCouponDetail,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getCouponStats,
  getPromotionList,
  getPromotionDetail,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getRecommendationList,
  createRecommendation,
  updateRecommendation,
  deleteRecommendation
} from '../controllers/marketingController'
import { authMiddleware } from '../middleware/auth'

const router = Router()

router.get('/coupons', authMiddleware, getCouponList)
router.get('/coupons/:id', authMiddleware, getCouponDetail)
router.post('/coupons', authMiddleware, createCoupon)
router.put('/coupons/:id', authMiddleware, updateCoupon)
router.delete('/coupons/:id', authMiddleware, deleteCoupon)
router.get('/coupons/:id/stats', authMiddleware, getCouponStats)

router.get('/promotions', authMiddleware, getPromotionList)
router.get('/promotions/:id', authMiddleware, getPromotionDetail)
router.post('/promotions', authMiddleware, createPromotion)
router.put('/promotions/:id', authMiddleware, updatePromotion)
router.delete('/promotions/:id', authMiddleware, deletePromotion)

router.get('/recommendations', authMiddleware, getRecommendationList)
router.post('/recommendations', authMiddleware, createRecommendation)
router.put('/recommendations/:id', authMiddleware, updateRecommendation)
router.delete('/recommendations/:id', authMiddleware, deleteRecommendation)

export default router
