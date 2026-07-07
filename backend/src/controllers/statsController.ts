import { Request, Response } from 'express'
import prisma from '../utils/prisma'
import { success, error } from '../utils/response'

const getDateRange = (type: string) => {
  const now = new Date()
  let startDate: Date

  switch (type) {
    case 'day':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      break
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      break
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      break
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
  }

  return { startDate, endDate: now }
}

export const getSalesStats = async (req: Request, res: Response) => {
  const { type = 'day' } = req.query
  const { startDate, endDate } = getDateRange(type as string)

  const [totalAmount, orderCount, avgOrderAmount] = await Promise.all([
    prisma.order.aggregate({
      _sum: { payAmount: true },
      where: {
        status: 'COMPLETED',
        createdAt: { gte: startDate, lte: endDate }
      }
    }),
    prisma.order.count({
      where: {
        status: 'COMPLETED',
        createdAt: { gte: startDate, lte: endDate }
      }
    }),
    prisma.order.aggregate({
      _avg: { payAmount: true },
      where: {
        status: 'COMPLETED',
        createdAt: { gte: startDate, lte: endDate }
      }
    })
  ])

  success(res, {
    totalAmount: Number(totalAmount._sum.payAmount) || 0,
    orderCount,
    avgOrderAmount: Number(avgOrderAmount._avg.payAmount) || 0,
    dateRange: { startDate, endDate }
  })
}

export const getUserStats = async (req: Request, res: Response) => {
  const { type = 'day' } = req.query
  const { startDate, endDate } = getDateRange(type as string)

  const [newUserCount, activeUserCount, totalUserCount] = await Promise.all([
    prisma.user.count({
      where: { createdAt: { gte: startDate, lte: endDate } }
    }),
    prisma.order.count({
      where: {
        createdAt: { gte: startDate, lte: endDate },
        status: { in: ['PAID', 'SHIPPED', 'COMPLETED'] }
      }
    }),
    prisma.user.count()
  ])

  success(res, {
    newUserCount,
    activeUserCount,
    totalUserCount,
    dateRange: { startDate, endDate }
  })
}

export const getProductStats = async (req: Request, res: Response) => {
  const { type = 'day', threshold = 10 } = req.query
  const { startDate, endDate } = getDateRange(type as string)

  const [topProducts, stockAlertCount, totalProductCount] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ['productId', 'name'],
      _sum: { quantity: true },
      where: {
        order: {
          createdAt: { gte: startDate, lte: endDate },
          status: 'COMPLETED'
        }
      },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 10
    }),
    prisma.productSKU.count({
      where: { stock: { lte: Number(threshold) } }
    }),
    prisma.product.count()
  ])

  success(res, {
    topProducts: topProducts.map(p => ({
      productId: p.productId,
      name: p.name,
      sales: p._sum.quantity
    })),
    stockAlertCount,
    totalProductCount,
    dateRange: { startDate, endDate }
  })
}

export const getOrderStats = async (req: Request, res: Response) => {
  const { type = 'day' } = req.query
  const { startDate, endDate } = getDateRange(type as string)

  const [totalOrders, completedOrders, cancelledOrders, pendingOrders] = await Promise.all([
    prisma.order.count({
      where: { createdAt: { gte: startDate, lte: endDate } }
    }),
    prisma.order.count({
      where: {
        status: 'COMPLETED',
        createdAt: { gte: startDate, lte: endDate }
      }
    }),
    prisma.order.count({
      where: {
        status: 'CANCELLED',
        createdAt: { gte: startDate, lte: endDate }
      }
    }),
    prisma.order.count({
      where: {
        status: { in: ['PENDING_PAY', 'PAID', 'PENDING_SHIP', 'SHIPPED'] },
        createdAt: { gte: startDate, lte: endDate }
      }
    })
  ])

  const conversionRate = totalOrders > 0 ? ((completedOrders / totalOrders) * 100).toFixed(2) : '0'

  const avgOrderAmount = await prisma.order.aggregate({
    _avg: { payAmount: true },
    where: {
      status: 'COMPLETED',
      createdAt: { gte: startDate, lte: endDate }
    }
  })

  success(res, {
    totalOrders,
    completedOrders,
    cancelledOrders,
    pendingOrders,
    conversionRate,
    avgOrderAmount: Number(avgOrderAmount._avg.payAmount) || 0,
    dateRange: { startDate, endDate }
  })
}

export const getDashboardStats = async (req: Request, res: Response) => {
  const today = new Date()
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  const [todaySales, todayOrders, todayNewUsers, totalUsers, totalProducts, pendingOrders, topProducts] = await Promise.all([
    prisma.order.aggregate({
      _sum: { payAmount: true },
      where: {
        status: 'COMPLETED',
        createdAt: { gte: todayStart }
      }
    }),
    prisma.order.count({
      where: {
        status: 'COMPLETED',
        createdAt: { gte: todayStart }
      }
    }),
    prisma.user.count({
      where: { createdAt: { gte: todayStart } }
    }),
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count({
      where: { status: { in: ['PENDING_PAY', 'PAID', 'PENDING_SHIP'] } }
    }),
    prisma.orderItem.groupBy({
      by: ['productId', 'name'],
      _sum: { quantity: true },
      where: {
        order: { status: 'COMPLETED' }
      },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5
    })
  ])

  const lastWeekStart = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
  const lastWeekOrders = await prisma.order.count({
    where: { status: 'COMPLETED', createdAt: { gte: lastWeekStart, lte: todayStart } }
  })

  const orderGrowth = lastWeekOrders > 0 ? (((todayOrders - lastWeekOrders) / lastWeekOrders) * 100).toFixed(2) : '100'

  success(res, {
    todaySales: Number(todaySales._sum.payAmount) || 0,
    todayOrders,
    todayNewUsers,
    totalUsers,
    totalProducts,
    pendingOrders,
    orderGrowth,
    topProducts: topProducts.map(p => ({
      productId: p.productId,
      name: p.name,
      sales: p._sum.quantity
    }))
  })
}

export const getSalesTrend = async (req: Request, res: Response) => {
  const { type = 'week' } = req.query
  const now = new Date()
  let labels: string[] = []
  let data: number[] = []

  if (type === 'day') {
    for (let i = 23; i >= 0; i--) {
      const hour = new Date(now.getTime() - i * 60 * 60 * 1000)
      labels.push(`${hour.getHours()}:00`)
      const result = await prisma.order.aggregate({
        _sum: { payAmount: true },
        where: {
          status: 'COMPLETED',
          createdAt: {
            gte: new Date(hour.getFullYear(), hour.getMonth(), hour.getDate(), hour.getHours()),
            lt: new Date(hour.getFullYear(), hour.getMonth(), hour.getDate(), hour.getHours() + 1)
          }
        }
      })
      data.push(Number(result._sum.payAmount) || 0)
    }
  } else if (type === 'week') {
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      labels.push(`${day.getMonth() + 1}/${day.getDate()}`)
      const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate())
      const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
      const result = await prisma.order.aggregate({
        _sum: { payAmount: true },
        where: {
          status: 'COMPLETED',
          createdAt: { gte: dayStart, lt: dayEnd }
        }
      })
      data.push(Number(result._sum.payAmount) || 0)
    }
  } else {
    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1)
      labels.push(`${month.getFullYear()}/${month.getMonth() + 1}`)
      const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 1)
      const result = await prisma.order.aggregate({
        _sum: { payAmount: true },
        where: {
          status: 'COMPLETED',
          createdAt: { gte: month, lt: monthEnd }
        }
      })
      data.push(Number(result._sum.payAmount) || 0)
    }
  }

  success(res, { labels, data })
}
