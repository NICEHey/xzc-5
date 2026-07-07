import { Router } from 'express'
import {
  getOrderList,
  getOrderDetail,
  createOrder,
  updateOrderStatus,
  payOrder,
  pendingShipOrder,
  shipOrder,
  completeOrder,
  cancelOrder,
  refundOrder
} from '../controllers/orderController'
import { authMiddleware } from '../middleware/auth'

const router = Router()

router.get('/', authMiddleware, getOrderList)
router.get('/:id', authMiddleware, getOrderDetail)
router.post('/', authMiddleware, createOrder)
router.put('/:id/status', authMiddleware, updateOrderStatus)
router.post('/:id/pay', authMiddleware, payOrder)
router.post('/:id/pending-ship', authMiddleware, pendingShipOrder)
router.post('/:id/ship', authMiddleware, shipOrder)
router.post('/:id/complete', authMiddleware, completeOrder)
router.post('/:id/cancel', authMiddleware, cancelOrder)
router.post('/:id/refund', authMiddleware, refundOrder)

export default router
