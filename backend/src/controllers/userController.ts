import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import prisma from '../utils/prisma'
import { success, error, pagination } from '../utils/response'

export const getUserList = async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', status } = req.query

  const where: any = {}
  if (keyword) {
    where.OR = [
      { username: { contains: keyword as string } },
      { email: { contains: keyword as string } },
      { phone: { contains: keyword as string } }
    ]
  }
  if (status !== undefined) {
    where.status = status === 'true'
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: { level: true },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.count({ where })
  ])

  pagination(res, users, total, Number(page), Number(pageSize))
}

export const getUserDetail = async (req: Request, res: Response) => {
  const { id } = req.params

  const user = await prisma.user.findUnique({
    where: { id: Number(id) },
    include: { level: true }
  })

  if (!user) {
    return error(res, '用户不存在', 404)
  }

  success(res, user)
}

export const createUser = async (req: Request, res: Response) => {
  const { username, password, email, phone, levelId = 1 } = req.body

  if (!username || !password) {
    return error(res, '用户名和密码不能为空', 400)
  }

  const existing = await prisma.user.findUnique({ where: { username } })
  if (existing) {
    return error(res, '用户名已存在', 400)
  }

  const hashedPassword = await bcrypt.hash(password, 10)

  const user = await prisma.user.create({
    data: {
      username,
      password: hashedPassword,
      email,
      phone,
      levelId
    },
    include: { level: true }
  })

  success(res, user, '创建成功')
}

export const updateUser = async (req: Request, res: Response) => {
  const { id } = req.params
  const { username, email, phone, levelId, status } = req.body

  const user = await prisma.user.findUnique({ where: { id: Number(id) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  if (username && username !== user.username) {
    const existing = await prisma.user.findUnique({ where: { username } })
    if (existing) {
      return error(res, '用户名已存在', 400)
    }
  }

  const updated = await prisma.user.update({
    where: { id: Number(id) },
    data: {
      username,
      email,
      phone,
      levelId,
      status
    },
    include: { level: true }
  })

  success(res, updated, '更新成功')
}

export const deleteUser = async (req: Request, res: Response) => {
  const { id } = req.params

  const user = await prisma.user.findUnique({ where: { id: Number(id) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  await prisma.user.delete({ where: { id: Number(id) } })

  success(res, null, '删除成功')
}

export const toggleUserStatus = async (req: Request, res: Response) => {
  const { id } = req.params

  const user = await prisma.user.findUnique({ where: { id: Number(id) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  const updated = await prisma.user.update({
    where: { id: Number(id) },
    data: { status: !user.status }
  })

  success(res, updated, `已${updated.status ? '启用' : '禁用'}用户`)
}

export const getUserPointsLogs = async (req: Request, res: Response) => {
  const { id } = req.params
  const { page = 1, pageSize = 10 } = req.query

  const [logs, total] = await Promise.all([
    prisma.userPointsLog.findMany({
      where: { userId: Number(id) },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: 'desc' }
    }),
    prisma.userPointsLog.count({ where: { userId: Number(id) } })
  ])

  pagination(res, logs, total, Number(page), Number(pageSize))
}

export const updateUserPoints = async (req: Request, res: Response) => {
  const { id } = req.params
  const { change, reason } = req.body

  if (!change) {
    return error(res, '积分变更数量不能为空', 400)
  }

  const user = await prisma.user.findUnique({ where: { id: Number(id) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  const newBalance = user.points + change

  await prisma.$transaction([
    prisma.user.update({
      where: { id: Number(id) },
      data: { points: newBalance }
    }),
    prisma.userPointsLog.create({
      data: {
        userId: Number(id),
        change,
        balance: newBalance,
        reason: reason || (change > 0 ? '管理员手动增加积分' : '管理员手动扣除积分')
      }
    })
  ])

  const updatedUser = await prisma.user.findUnique({ where: { id: Number(id) } })

  success(res, updatedUser, `积分${change > 0 ? '增加' : '减少'}成功`)
}

export const getUserLevelList = async (req: Request, res: Response) => {
  const levels = await prisma.userLevel.findMany()
  success(res, levels)
}

export const createUserLevel = async (req: Request, res: Response) => {
  const { name, description, discount, minPoints } = req.body

  if (!name) {
    return error(res, '等级名称不能为空', 400)
  }

  const level = await prisma.userLevel.create({
    data: { name, description, discount, minPoints }
  })

  success(res, level, '创建成功')
}

export const updateUserLevel = async (req: Request, res: Response) => {
  const { id } = req.params
  const { name, description, discount, minPoints } = req.body

  const level = await prisma.userLevel.findUnique({ where: { id: Number(id) } })
  if (!level) {
    return error(res, '等级不存在', 404)
  }

  const updated = await prisma.userLevel.update({
    where: { id: Number(id) },
    data: { name, description, discount, minPoints }
  })

  success(res, updated, '更新成功')
}

export const deleteUserLevel = async (req: Request, res: Response) => {
  const { id } = req.params

  const level = await prisma.userLevel.findUnique({ where: { id: Number(id) } })
  if (!level) {
    return error(res, '等级不存在', 404)
  }

  const count = await prisma.user.count({ where: { levelId: Number(id) } })
  if (count > 0) {
    return error(res, '该等级下存在用户，无法删除', 400)
  }

  await prisma.userLevel.delete({ where: { id: Number(id) } })

  success(res, null, '删除成功')
}
