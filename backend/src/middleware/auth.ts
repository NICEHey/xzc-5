import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { error } from '../utils/response'

const JWT_SECRET = process.env.JWT_SECRET || 'ecommerce_jwt_secret_key_2024'

export interface AuthRequest extends Request {
  admin?: {
    id: number
    username: string
  }
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  
  if (!token) {
    return error(res, '请先登录', 401)
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: number; username: string }
    req.admin = decoded
    next()
  } catch {
    return error(res, 'Token无效或已过期', 401)
  }
}

export const generateToken = (id: number, username: string) => {
  return jwt.sign({ id, username }, JWT_SECRET, { expiresIn: '7d' })
}
