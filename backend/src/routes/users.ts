import { Router } from 'express'
import {
  getUserList,
  getUserDetail,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  getUserPointsLogs,
  updateUserPoints,
  getUserLevelList,
  createUserLevel,
  updateUserLevel,
  deleteUserLevel
} from '../controllers/userController'
import { authMiddleware } from '../middleware/auth'

const router = Router()

router.get('/', authMiddleware, getUserList)
router.get('/:id', authMiddleware, getUserDetail)
router.post('/', authMiddleware, createUser)
router.put('/:id', authMiddleware, updateUser)
router.delete('/:id', authMiddleware, deleteUser)
router.post('/:id/toggle-status', authMiddleware, toggleUserStatus)

router.get('/:id/points-logs', authMiddleware, getUserPointsLogs)
router.post('/:id/points', authMiddleware, updateUserPoints)

router.get('/levels', authMiddleware, getUserLevelList)
router.post('/levels', authMiddleware, createUserLevel)
router.put('/levels/:id', authMiddleware, updateUserLevel)
router.delete('/levels/:id', authMiddleware, deleteUserLevel)

export default router
