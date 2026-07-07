import dotenv from 'dotenv'
dotenv.config()
import express from 'express'
import cors from 'cors'
import path from 'path'
import bcrypt from 'bcryptjs'
import prisma from './utils/prisma'
import authRoutes from './routes/auth'
import userRoutes from './routes/users'
import productRoutes from './routes/products'
import orderRoutes from './routes/orders'
import marketingRoutes from './routes/marketing'
import statsRoutes from './routes/stats'
import addressRoutes from './routes/addresses'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/uploads', express.static(path.join(__dirname, '../uploads')))

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/marketing', marketingRoutes)
app.use('/api/stats', statsRoutes)
app.use('/api/addresses', addressRoutes)

app.get('/api/health', (req, res) => {
  res.json({ code: 200, message: 'ok' })
})

const initData = async () => {
  try {
    const adminExists = await prisma.admin.findUnique({ where: { username: 'admin' } })
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10)
      await prisma.admin.create({
        data: { username: 'admin', password: hashedPassword }
      })
      console.log('管理员账号创建成功: admin/admin123')
    }

    const levelExists = await prisma.userLevel.count()
    if (levelExists === 0) {
      await prisma.userLevel.createMany({
        data: [
          { name: '普通会员', description: '普通会员等级', discount: 1.0, minPoints: 0 },
          { name: '银卡会员', description: '银卡会员等级', discount: 0.95, minPoints: 1000 },
          { name: '金卡会员', description: '金卡会员等级', discount: 0.9, minPoints: 5000 }
        ]
      })
      console.log('用户等级初始化成功')
    }
  } catch (error) {
    console.error('初始化数据失败:', error)
  }
}

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`)
  await initData()
})
