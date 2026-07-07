import { Request, Response } from 'express'
import prisma from '../utils/prisma'
import { success, error } from '../utils/response'

export const createAddress = async (req: Request, res: Response) => {
  const { userId, name, phone, province, city, district, detail, isDefault } = req.body

  if (!userId || !name || !phone || !province || !city || !district || !detail) {
    return error(res, '请填写完整的地址信息', 400)
  }

  const user = await prisma.user.findUnique({ where: { id: Number(userId) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  try {
    const address = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.address.updateMany({
          where: { userId: Number(userId), isDefault: true },
          data: { isDefault: false }
        })
      }

      return await tx.address.create({
        data: {
          userId: Number(userId),
          name,
          phone,
          province,
          city,
          district,
          detail,
          isDefault: isDefault || false
        }
      })
    })

    success(res, address, '地址创建成功')
  } catch (err: any) {
    error(res, err.message || '地址创建失败', 400)
  }
}

export const getUserAddresses = async (req: Request, res: Response) => {
  const { userId } = req.params

  const user = await prisma.user.findUnique({ where: { id: Number(userId) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  const addresses = await prisma.address.findMany({
    where: { userId: Number(userId) },
    orderBy: { isDefault: 'desc' }
  })

  success(res, addresses)
}

export const getDefaultAddress = async (req: Request, res: Response) => {
  const { userId } = req.params

  const user = await prisma.user.findUnique({ where: { id: Number(userId) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  const address = await prisma.address.findFirst({
    where: { userId: Number(userId), isDefault: true }
  })

  success(res, address)
}

export const updateAddress = async (req: Request, res: Response) => {
  const { userId, addressId } = req.params
  const { name, phone, province, city, district, detail, isDefault } = req.body

  const address = await prisma.address.findUnique({ where: { id: Number(addressId) } })
  if (!address) {
    return error(res, '地址不存在', 404)
  }

  if (address.userId !== Number(userId)) {
    return error(res, '无权操作该地址', 403)
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.address.updateMany({
          where: { userId: Number(userId), isDefault: true, id: { not: Number(addressId) } },
          data: { isDefault: false }
        })
      }

      return await tx.address.update({
        where: { id: Number(addressId) },
        data: {
          name,
          phone,
          province,
          city,
          district,
          detail,
          isDefault: isDefault || false
        }
      })
    })

    success(res, updated, '地址更新成功')
  } catch (err: any) {
    error(res, err.message || '地址更新失败', 400)
  }
}

export const deleteAddress = async (req: Request, res: Response) => {
  const { userId, addressId } = req.params

  const address = await prisma.address.findUnique({ where: { id: Number(addressId) } })
  if (!address) {
    return error(res, '地址不存在', 404)
  }

  if (address.userId !== Number(userId)) {
    return error(res, '无权操作该地址', 403)
  }

  if (address.isDefault) {
    return error(res, '不能删除默认地址，请先设置其他地址为默认', 400)
  }

  await prisma.address.delete({ where: { id: Number(addressId) } })

  success(res, null, '地址删除成功')
}

export const setDefaultAddress = async (req: Request, res: Response) => {
  const { userId, addressId } = req.params

  const address = await prisma.address.findUnique({ where: { id: Number(addressId) } })
  if (!address) {
    return error(res, '地址不存在', 404)
  }

  if (address.userId !== Number(userId)) {
    return error(res, '无权操作该地址', 403)
  }

  await prisma.$transaction(async (tx) => {
    await tx.address.updateMany({
      where: { userId: Number(userId), isDefault: true },
      data: { isDefault: false }
    })

    await tx.address.update({
      where: { id: Number(addressId) },
      data: { isDefault: true }
    })
  })

  success(res, null, '默认地址设置成功')
}