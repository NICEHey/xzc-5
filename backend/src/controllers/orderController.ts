import { Request, Response } from 'express'
import prisma from '../utils/prisma'
import { success, error, pagination } from '../utils/response'
import { OrderStatus } from '../types'

const ORDER_STATUS_MAP: Record<OrderStatus, string> = {
  PENDING_PAY: '待付款',
  PAID: '已付款',
  PENDING_SHIP: '待发货',
  SHIPPED: '已发货',
  COMPLETED: '已完成',
  CANCELLED: '已取消'
}

const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAY: ['PAID'],
  PAID: ['PENDING_SHIP'],
  PENDING_SHIP: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: []
}

export const getOrderList = async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', status, startTime, endTime } = req.query

  const where: any = {}
  if (keyword) {
    where.orderNo = { contains: keyword as string }
  }
  if (status) {
    where.status = status
  }
  if (startTime) {
    where.createdAt = { ...where.createdAt, gte: new Date(startTime as string) }
  }
  if (endTime) {
    where.createdAt = { ...where.createdAt, lte: new Date(endTime as string) }
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { user: true, items: true },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: 'desc' }
    }),
    prisma.order.count({ where })
  ])

  pagination(res, orders.map(o => ({ ...o, statusText: ORDER_STATUS_MAP[o.status as OrderStatus] })), total, Number(page), Number(pageSize))
}

export const getOrderDetail = async (req: Request, res: Response) => {
  const { id } = req.params

  const order = await prisma.order.findUnique({
    where: { id: Number(id) },
    include: { user: true, items: { include: { sku: true } } }
  })

  if (!order) {
    return error(res, '订单不存在', 404)
  }

  success(res, { ...order, statusText: ORDER_STATUS_MAP[order.status as OrderStatus] })
}

export const createOrder = async (req: Request, res: Response) => {
  const { userId, items, address, addressId, remark, couponUserId } = req.body

  if (!userId || !items || !Array.isArray(items) || items.length === 0) {
    return error(res, '用户ID和商品项不能为空', 400)
  }

  const user = await prisma.user.findUnique({ where: { id: Number(userId) } })
  if (!user) {
    return error(res, '用户不存在', 404)
  }

  let orderAddress = address
  if (addressId) {
    const savedAddress = await prisma.address.findUnique({ where: { id: Number(addressId) } })
    if (!savedAddress) {
      return error(res, '地址不存在', 404)
    }
    if (savedAddress.userId !== Number(userId)) {
      return error(res, '无权使用该地址', 403)
    }
    orderAddress = {
      id: savedAddress.id,
      name: savedAddress.name,
      phone: savedAddress.phone,
      province: savedAddress.province,
      city: savedAddress.city,
      district: savedAddress.district,
      detail: savedAddress.detail
    }
  } else if (!address) {
    return error(res, '请提供地址信息或地址ID', 400)
  }

  const orderNo = `ORD${Date.now()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`

  try {
    const order = await prisma.$transaction(async (tx) => {
      let totalAmount = 0
      let discountAmount = 0
      const skuInfos: { id: number; productId: number; name: string; skuName: string; price: number; quantity: number }[] = []

      for (const item of items) {
        const sku = await tx.productSKU.findUnique({
          where: { id: Number(item.skuId) },
          include: { product: true }
        })
        if (!sku) {
          throw new Error(`SKU ${item.skuId} 不存在`)
        }
        if (!sku.status) {
          throw new Error(`SKU ${item.skuId} 已下架`)
        }

        const updateResult = await tx.productSKU.updateMany({
          where: { id: Number(item.skuId), stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } }
        })

        if (updateResult.count === 0) {
          throw new Error(`SKU ${item.skuId} 库存不足`)
        }

        totalAmount += Number(sku.price) * item.quantity
        skuInfos.push({
          id: sku.id,
          productId: sku.productId,
          name: sku.product.name,
          skuName: sku.name,
          price: Number(sku.price),
          quantity: item.quantity
        })
      }

      if (couponUserId) {
        const couponUser = await tx.couponUser.findUnique({
          where: { id: Number(couponUserId) },
          include: { coupon: true }
        })
        if (couponUser && couponUser.status === 'UNUSED') {
          const coupon = couponUser.coupon
          const now = new Date()
          if (now >= coupon.startTime && now <= coupon.endTime) {
            if (totalAmount >= Number(coupon.minAmount)) {
              if (coupon.type === 'FIXED') {
                discountAmount = Math.min(Number(coupon.value), totalAmount)
              } else {
                discountAmount = totalAmount * Number(coupon.value) / 100
              }
            }
          }
        }
      }

      const payAmount = totalAmount - discountAmount

      const newOrder = await tx.order.create({
        data: {
          orderNo,
          userId: Number(userId),
          totalAmount,
          discountAmount,
          payAmount,
          address: typeof orderAddress === 'string' ? JSON.parse(orderAddress) : orderAddress,
          remark
        }
      })

      for (const skuInfo of skuInfos) {
        await tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            skuId: skuInfo.id,
            productId: skuInfo.productId,
            name: skuInfo.name,
            skuName: skuInfo.skuName,
            price: skuInfo.price,
            quantity: skuInfo.quantity
          }
        })
      }

      if (couponUserId && discountAmount > 0) {
        await tx.couponUser.update({
          where: { id: Number(couponUserId) },
          data: { status: 'USED', orderId: newOrder.id, usedTime: new Date() }
        })
        await tx.coupon.update({
          where: { id: Number((await tx.couponUser.findUnique({ where: { id: Number(couponUserId) } }))?.couponId) },
          data: { usedCount: { increment: 1 } }
        })
      }

      return newOrder
    })

    success(res, order, '订单创建成功')
  } catch (err: any) {
    error(res, err.message || '订单创建失败', 400)
  }
}

export const updateOrderStatus = async (req: Request, res: Response) => {
  const { id } = req.params
  const { status } = req.body

  const order = await prisma.order.findUnique({ where: { id: Number(id) } })
  if (!order) {
    return error(res, '订单不存在', 404)
  }

  const currentStatus = order.status as OrderStatus
  const targetStatus = status as OrderStatus

  if (!STATUS_FLOW[currentStatus].includes(targetStatus)) {
    return error(res, `订单状态不能从${ORDER_STATUS_MAP[currentStatus]}变更为${ORDER_STATUS_MAP[targetStatus]}`, 400)
  }

  const updateData: any = { status: targetStatus }

  if (targetStatus === 'PAID') {
    updateData.payTime = new Date()
  } else if (targetStatus === 'SHIPPED') {
    updateData.shipTime = new Date()
  } else if (targetStatus === 'COMPLETED') {
    updateData.completeTime = new Date()
  } else if (targetStatus === 'CANCELLED') {
    updateData.cancelTime = new Date()
  }

  const updated = await prisma.order.update({
    where: { id: Number(id) },
    data: updateData
  })

  success(res, { ...updated, statusText: ORDER_STATUS_MAP[targetStatus] }, '订单状态更新成功')
}

export const payOrder = async (req: Request, res: Response) => {
  const { id } = req.params

  const order = await prisma.order.findUnique({ where: { id: Number(id) } })
  if (!order) {
    return error(res, '订单不存在', 404)
  }

  if (order.status !== 'PENDING_PAY') {
    return error(res, '订单状态不允许支付', 400)
  }

  const updated = await prisma.order.update({
    where: { id: Number(id) },
    data: { status: 'PAID', payTime: new Date() }
  })

  success(res, { ...updated, statusText: ORDER_STATUS_MAP['PAID'] }, '支付成功')
}

export const pendingShipOrder = async (req: Request, res: Response) => {
  const { id } = req.params

  const order = await prisma.order.findUnique({ where: { id: Number(id) } })
  if (!order) {
    return error(res, '订单不存在', 404)
  }

  if (order.status !== 'PAID') {
    return error(res, '订单状态不允许确认发货', 400)
  }

  const updated = await prisma.order.update({
    where: { id: Number(id) },
    data: { status: 'PENDING_SHIP' }
  })

  success(res, { ...updated, statusText: ORDER_STATUS_MAP['PENDING_SHIP'] }, '确认发货成功')
}

export const shipOrder = async (req: Request, res: Response) => {
  const { id } = req.params
  const { logisticsCompany, trackingNo } = req.body

  const order = await prisma.order.findUnique({ where: { id: Number(id) } })
  if (!order) {
    return error(res, '订单不存在', 404)
  }

  if (order.status !== 'PAID' && order.status !== 'PENDING_SHIP') {
    return error(res, '订单状态不允许发货', 400)
  }

  const updated = await prisma.order.update({
    where: { id: Number(id) },
    data: {
      status: 'SHIPPED',
      shipTime: new Date(),
      logisticsCompany,
      trackingNo
    }
  })

  success(res, { ...updated, statusText: ORDER_STATUS_MAP['SHIPPED'] }, '发货成功')
}

export const completeOrder = async (req: Request, res: Response) => {
  const { id } = req.params

  const order = await prisma.order.findUnique({ where: { id: Number(id) } })
  if (!order) {
    return error(res, '订单不存在', 404)
  }

  if (order.status !== 'SHIPPED') {
    return error(res, '订单状态不允许完成', 400)
  }

  const updated = await prisma.order.update({
    where: { id: Number(id) },
    data: { status: 'COMPLETED', completeTime: new Date() }
  })

  success(res, { ...updated, statusText: ORDER_STATUS_MAP['COMPLETED'] }, '订单已完成')
}

export const cancelOrder = async (req: Request, res: Response) => {
  const { id } = req.params

  const order = await prisma.order.findUnique({ where: { id: Number(id) } })
  if (!order) {
    return error(res, '订单不存在', 404)
  }

  if (!['PENDING_SHIP', 'SHIPPED'].includes(order.status)) {
    return error(res, '订单状态不允许取消', 400)
  }

  const updated = await prisma.$transaction(async (tx) => {
    for (const item of await tx.orderItem.findMany({ where: { orderId: Number(id) } })) {
      const sku = await tx.productSKU.findUnique({ where: { id: item.skuId } })
      await tx.productSKU.update({
        where: { id: item.skuId },
        data: { stock: sku!.stock + item.quantity }
      })
    }

    return await tx.order.update({
      where: { id: Number(id) },
      data: { status: 'CANCELLED', cancelTime: new Date() }
    })
  })

  success(res, { ...updated, statusText: ORDER_STATUS_MAP['CANCELLED'] }, '订单已取消')
}

export const refundOrder = async (req: Request, res: Response) => {
  const { id } = req.params
  const { refundAmount, refundReason } = req.body

  const order = await prisma.order.findUnique({ where: { id: Number(id) } })
  if (!order) {
    return error(res, '订单不存在', 404)
  }

  if (order.status !== 'PAID' && order.status !== 'SHIPPED') {
    return error(res, '订单状态不允许退款', 400)
  }

  const refundAmt = refundAmount || order.payAmount

  const updated = await prisma.$transaction(async (tx) => {
    for (const item of await tx.orderItem.findMany({ where: { orderId: Number(id) } })) {
      const sku = await tx.productSKU.findUnique({ where: { id: item.skuId } })
      await tx.productSKU.update({
        where: { id: item.skuId },
        data: { stock: sku!.stock + item.quantity }
      })
    }

    return await tx.order.update({
      where: { id: Number(id) },
      data: {
        status: 'CANCELLED',
        cancelTime: new Date(),
        refundAmount,
        refundTime: new Date(),
        refundReason
      }
    })
  })

  success(res, { ...updated, statusText: ORDER_STATUS_MAP['CANCELLED'] }, '退款成功')
}
