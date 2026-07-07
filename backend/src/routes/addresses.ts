import { Router } from 'express'
import {
  createAddress,
  getUserAddresses,
  getDefaultAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress
} from '../controllers/addressController'
import { authMiddleware } from '../middleware/auth'

const router = Router()

router.post('/', authMiddleware, createAddress)
router.get('/user/:userId', authMiddleware, getUserAddresses)
router.get('/user/:userId/default', authMiddleware, getDefaultAddress)
router.put('/user/:userId/:addressId', authMiddleware, updateAddress)
router.delete('/user/:userId/:addressId', authMiddleware, deleteAddress)
router.post('/user/:userId/:addressId/default', authMiddleware, setDefaultAddress)

export default router