import { Request, Response } from 'express'
import prisma from '../utils/prisma'
import { success, error, pagination } from '../utils/response'

export const getCouponList = async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', status } = req.query

  const where: any = {}
  if (keyword) {
    where.name = { contains: keyword as string }
  }
  if (status !== undefined) {
    where.status = status === 'true'
  }

  const [coupons, total] = await Promise.all([
    prisma.coupon.findMany({
      where,
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: 'desc' }
    }),
    prisma.coupon.count({ where })
  ])

  pagination(res, coupons, total, Number(page), Number(pageSize))
}

export const getCouponDetail = async (req: Request, res: Response) => {
  const { id } = req.params

  const coupon = await prisma.coupon.findUnique({
    where: { id: Number(id) },
    include: { users: true }
  })

  if (!coupon) {
    return error(res, '优惠券不存在', 404)
  }

  success(res, coupon)
}

export const createCoupon = async (req: Request, res: Response) => {
  const { name, type = 'FIXED', value, minAmount, totalCount, perUserLimit, startTime, endTime } = req.body

  if (!name || !value || !startTime || !endTime) {
    return error(res, '优惠券名称、面值、开始时间和结束时间不能为空', 400)
  }

  const coupon = await prisma.coupon.create({
    data: {
      name,
      type,
      value: Number(value),
      minAmount: Number(minAmount) || 0,
      totalCount: totalCount || 100,
      perUserLimit: perUserLimit || 1,
      startTime: new Date(startTime),
      endTime: new Date(endTime)
    }
  })

  success(res, coupon, '创建成功')
}

export const updateCoupon = async (req: Request, res: Response) => {
  const { id } = req.params
  const { name, type, value, minAmount, totalCount, perUserLimit, startTime, endTime, status } = req.body

  const coupon = await prisma.coupon.findUnique({ where: { id: Number(id) } })
  if (!coupon) {
    return error(res, '优惠券不存在', 404)
  }

  const updated = await prisma.coupon.update({
    where: { id: Number(id) },
    data: {
      name,
      type,
      value: value ? Number(value) : undefined,
      minAmount: minAmount ? Number(minAmount) : undefined,
      totalCount,
      perUserLimit,
      startTime: startTime ? new Date(startTime) : undefined,
      endTime: endTime ? new Date(endTime) : undefined,
      status
    }
  })

  success(res, updated, '更新成功')
}

export const deleteCoupon = async (req: Request, res: Response) => {
  const { id } = req.params

  const coupon = await prisma.coupon.findUnique({ where: { id: Number(id) } })
  if (!coupon) {
    return error(res, '优惠券不存在', 404)
  }

  await prisma.$transaction([
    prisma.couponUser.deleteMany({ where: { couponId: Number(id) } }),
    prisma.coupon.delete({ where: { id: Number(id) } })
  ])

  success(res, null, '删除成功')
}

export const getCouponStats = async (req: Request, res: Response) => {
  const { id } = req.params

  const coupon = await prisma.coupon.findUnique({ where: { id: Number(id) } })
  if (!coupon) {
    return error(res, '优惠券不存在', 404)
  }

  const [unusedCount, usedCount, expiredCount] = await Promise.all([
    prisma.couponUser.count({ where: { couponId: Number(id), status: 'UNUSED' } }),
    prisma.couponUser.count({ where: { couponId: Number(id), status: 'USED' } }),
    prisma.couponUser.count({ where: { couponId: Number(id), status: 'EXPIRED' } })
  ])

  success(res, {
    totalCount: coupon.totalCount,
    issuedCount: unusedCount + usedCount + expiredCount,
    unusedCount,
    usedCount,
    expiredCount,
    usageRate: ((unusedCount + usedCount + expiredCount) / coupon.totalCount * 100).toFixed(2)
  })
}

export const getPromotionList = async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', status } = req.query

  const where: any = {}
  if (keyword) {
    where.name = { contains: keyword as string }
  }
  if (status !== undefined) {
    where.status = status === 'true'
  }

  const [promotions, total] = await Promise.all([
    prisma.promotion.findMany({
      where,
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: 'desc' }
    }),
    prisma.promotion.count({ where })
  ])

  pagination(res, promotions, total, Number(page), Number(pageSize))
}

export const getPromotionDetail = async (req: Request, res: Response) => {
  const { id } = req.params

  const promotion = await prisma.promotion.findUnique({ where: { id: Number(id) } })
  if (!promotion) {
    return error(res, '促销活动不存在', 404)
  }

  success(res, promotion)
}

export const createPromotion = async (req: Request, res: Response) => {
  const { name, type = 'FULL_REDUCTION', description, rules, startTime, endTime } = req.body

  if (!name || !startTime || !endTime) {
    return error(res, '活动名称、开始时间和结束时间不能为空', 400)
  }

  const startDate = new Date(startTime)
  const endDate = new Date(endTime)

  if (startDate >= endDate) {
    return error(res, '开始时间必须早于结束时间', 400)
  }

  const overlappingPromotions = await prisma.promotion.findMany({
    where: {
      AND: [
        { startTime: { lt: endDate } },
        { endTime: { gt: startDate } }
      ]
    }
  })

  if (overlappingPromotions.length > 0) {
    const overlapInfo = overlappingPromotions.map(p => 
      `活动「${p.name}」(${new Date(p.startTime).toLocaleString()} 至 ${new Date(p.endTime).toLocaleString()})`
    ).join('；')
    return error(res, `存在时间重叠的活动：${overlapInfo}`, 400)
  }

  const promotion = await prisma.promotion.create({
    data: {
      name,
      type,
      description,
      rules: typeof rules === 'string' ? JSON.parse(rules) : rules,
      startTime: startDate,
      endTime: endDate
    }
  })

  success(res, promotion, '创建成功')
}

export const updatePromotion = async (req: Request, res: Response) => {
  const { id } = req.params
  const { name, type, description, rules, startTime, endTime, status } = req.body

  const promotion = await prisma.promotion.findUnique({ where: { id: Number(id) } })
  if (!promotion) {
    return error(res, '促销活动不存在', 404)
  }

  const currentStartTime = startTime ? new Date(startTime) : promotion.startTime
  const currentEndTime = endTime ? new Date(endTime) : promotion.endTime

  if (currentStartTime >= currentEndTime) {
    return error(res, '开始时间必须早于结束时间', 400)
  }

  if (startTime || endTime) {
    const overlappingPromotions = await prisma.promotion.findMany({
      where: {
        AND: [
          { id: { not: Number(id) } },
          { startTime: { lt: currentEndTime } },
          { endTime: { gt: currentStartTime } }
        ]
      }
    })

    if (overlappingPromotions.length > 0) {
      const overlapInfo = overlappingPromotions.map(p => 
        `活动「${p.name}」(${new Date(p.startTime).toLocaleString()} 至 ${new Date(p.endTime).toLocaleString()})`
      ).join('；')
      return error(res, `存在时间重叠的活动：${overlapInfo}`, 400)
    }
  }

  const updated = await prisma.promotion.update({
    where: { id: Number(id) },
    data: {
      name,
      type,
      description,
      rules: rules ? (typeof rules === 'string' ? JSON.parse(rules) : rules) : undefined,
      startTime: startTime ? new Date(startTime) : undefined,
      endTime: endTime ? new Date(endTime) : undefined,
      status
    }
  })

  success(res, updated, '更新成功')
}

export const deletePromotion = async (req: Request, res: Response) => {
  const { id } = req.params

  const promotion = await prisma.promotion.findUnique({ where: { id: Number(id) } })
  if (!promotion) {
    return error(res, '促销活动不存在', 404)
  }

  await prisma.promotion.delete({ where: { id: Number(id) } })

  success(res, null, '删除成功')
}

export const getRecommendationList = async (req: Request, res: Response) => {
  const { type = 'HOME', page = 1, pageSize = 10 } = req.query

  const where: any = { type: type as string }

  const [recommendations, total] = await Promise.all([
    prisma.productRecommendation.findMany({
      where,
      include: { product: true },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { sortOrder: 'asc' }
    }),
    prisma.productRecommendation.count({ where })
  ])

  pagination(res, recommendations, total, Number(page), Number(pageSize))
}

export const createRecommendation = async (req: Request, res: Response) => {
  const { productId, type = 'HOME', sortOrder } = req.body

  if (!productId) {
    return error(res, '商品ID不能为空', 400)
  }

  const product = await prisma.product.findUnique({ where: { id: Number(productId) } })
  if (!product) {
    return error(res, '商品不存在', 404)
  }

  const existing = await prisma.productRecommendation.findFirst({
    where: { productId: Number(productId), type }
  })
  if (existing) {
    return error(res, '该商品已在该推荐列表中', 400)
  }

  const recommendation = await prisma.productRecommendation.create({
    data: { productId: Number(productId), type, sortOrder: sortOrder || 0 }
  })

  success(res, recommendation, '创建成功')
}

export const updateRecommendation = async (req: Request, res: Response) => {
  const { id } = req.params
  const { sortOrder, status } = req.body

  const recommendation = await prisma.productRecommendation.findUnique({ where: { id: Number(id) } })
  if (!recommendation) {
    return error(res, '推荐不存在', 404)
  }

  const updated = await prisma.productRecommendation.update({
    where: { id: Number(id) },
    data: { sortOrder, status }
  })

  success(res, updated, '更新成功')
}

export const deleteRecommendation = async (req: Request, res: Response) => {
  const { id } = req.params

  const recommendation = await prisma.productRecommendation.findUnique({ where: { id: Number(id) } })
  if (!recommendation) {
    return error(res, '推荐不存在', 404)
  }

  await prisma.productRecommendation.delete({ where: { id: Number(id) } })

  success(res, null, '删除成功')
}
