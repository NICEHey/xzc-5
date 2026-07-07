import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import prisma from '../utils/prisma'
import { success, error } from '../utils/response'
import { generateToken } from '../middleware/auth'

export const login = async (req: Request, res: Response) => {
  const { username, password } = req.body

  if (!username || !password) {
    return error(res, '用户名和密码不能为空', 400)
  }

  const admin = await prisma.admin.findUnique({
    where: { username }
  })

  if (!admin) {
    return error(res, '用户名或密码错误', 401)
  }

  const isValid = await bcrypt.compare(password, admin.password)
  if (!isValid) {
    return error(res, '用户名或密码错误', 401)
  }

  const token = generateToken(admin.id, admin.username)

  success(res, {
    token,
    admin: {
      id: admin.id,
      username: admin.username
    }
  })
}

export const logout = async (req: Request, res: Response) => {
  success(res, null, '退出成功')
}
