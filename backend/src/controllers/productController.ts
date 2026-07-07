import { Request, Response } from 'express'
import prisma from '../utils/prisma'
import { success, error, pagination } from '../utils/response'

export const getCategoryList = async (req: Request, res: Response) => {
  const categories = await prisma.category.findMany({
    where: { status: true },
    include: { children: true },
    orderBy: { sortOrder: 'asc' }
  })

  interface CategoryItem {
    id: number
    parentId: number | null
    children: any[]
  }
  
  const buildTree = (items: any[], parentId: number | null = null): CategoryItem[] => {
    return items
      .filter(item => item.parentId === parentId)
      .map(item => ({
        ...item,
        children: buildTree(items, item.id)
      }))
  }

  success(res, buildTree(categories))
}

export const getAllCategories = async (req: Request, res: Response) => {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: 'asc' }
  })
  success(res, categories)
}

export const createCategory = async (req: Request, res: Response) => {
  const { name, parentId, sortOrder } = req.body

  if (!name) {
    return error(res, '分类名称不能为空', 400)
  }

  const category = await prisma.category.create({
    data: { name, parentId, sortOrder }
  })

  success(res, category, '创建成功')
}

export const updateCategory = async (req: Request, res: Response) => {
  const { id } = req.params
  const { name, parentId, sortOrder, status } = req.body

  const category = await prisma.category.findUnique({ where: { id: Number(id) } })
  if (!category) {
    return error(res, '分类不存在', 404)
  }

  if (parentId === Number(id)) {
    return error(res, '不能将自己设置为父分类', 400)
  }

  const updated = await prisma.category.update({
    where: { id: Number(id) },
    data: { name, parentId, sortOrder, status }
  })

  success(res, updated, '更新成功')
}

export const deleteCategory = async (req: Request, res: Response) => {
  const { id } = req.params

  const category = await prisma.category.findUnique({ where: { id: Number(id) } })
  if (!category) {
    return error(res, '分类不存在', 404)
  }

  const hasChildren = await prisma.category.count({ where: { parentId: Number(id) } })
  if (hasChildren > 0) {
    return error(res, '该分类下存在子分类，无法删除', 400)
  }

  const hasProducts = await prisma.product.count({ where: { categoryId: Number(id) } })
  if (hasProducts > 0) {
    return error(res, '该分类下存在商品，无法删除', 400)
  }

  await prisma.category.delete({ where: { id: Number(id) } })

  success(res, null, '删除成功')
}

export const getProductList = async (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword = '', categoryId, status } = req.query

  const where: any = {}
  if (keyword) {
    where.name = { contains: keyword as string }
  }
  if (categoryId) {
    where.categoryId = Number(categoryId)
  }
  if (status !== undefined) {
    where.status = status === 'true'
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true, skus: true, images: true },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
      orderBy: { createdAt: 'desc' }
    }),
    prisma.product.count({ where })
  ])

  pagination(res, products, total, Number(page), Number(pageSize))
}

export const getProductDetail = async (req: Request, res: Response) => {
  const { id } = req.params

  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
    include: { category: true, skus: true, images: true }
  })

  if (!product) {
    return error(res, '商品不存在', 404)
  }

  success(res, product)
}

export const createProduct = async (req: Request, res: Response) => {
  const { name, categoryId, description, price, originalPrice, skus = [] } = req.body

  if (!name || !categoryId || !price) {
    return error(res, '商品名称、分类、价格不能为空', 400)
  }

  const category = await prisma.category.findUnique({ where: { id: Number(categoryId) } })
  if (!category) {
    return error(res, '分类不存在', 404)
  }

  const product = await prisma.product.create({
    data: {
      name,
      categoryId: Number(categoryId),
      description,
      price: Number(price),
      originalPrice: Number(originalPrice) || Number(price),
      skus: {
        create: skus.map((sku: any) => ({
          sku: sku.sku || `${categoryId}-${Date.now()}-${sku.name}`,
          name: sku.name,
          price: Number(sku.price),
          stock: sku.stock || 0,
          status: sku.status !== undefined ? sku.status : true
        }))
      }
    },
    include: { category: true, skus: true }
  })

  success(res, product, '创建成功')
}

export const updateProduct = async (req: Request, res: Response) => {
  const { id } = req.params
  const { name, categoryId, description, price, originalPrice, status } = req.body

  const product = await prisma.product.findUnique({ where: { id: Number(id) } })
  if (!product) {
    return error(res, '商品不存在', 404)
  }

  const updated = await prisma.product.update({
    where: { id: Number(id) },
    data: {
      name,
      categoryId: categoryId ? Number(categoryId) : undefined,
      description,
      price: price ? Number(price) : undefined,
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      status
    },
    include: { category: true, skus: true }
  })

  success(res, updated, '更新成功')
}

export const deleteProduct = async (req: Request, res: Response) => {
  const { id } = req.params

  const product = await prisma.product.findUnique({ where: { id: Number(id) } })
  if (!product) {
    return error(res, '商品不存在', 404)
  }

  const hasOrders = await prisma.orderItem.count({ where: { productId: Number(id) } })
  if (hasOrders > 0) {
    return error(res, '该商品已存在订单，无法删除', 400)
  }

  await prisma.$transaction([
    prisma.productImage.deleteMany({ where: { productId: Number(id) } }),
    prisma.productSKU.deleteMany({ where: { productId: Number(id) } }),
    prisma.product.delete({ where: { id: Number(id) } })
  ])

  success(res, null, '删除成功')
}

export const toggleProductStatus = async (req: Request, res: Response) => {
  const { id } = req.params

  const product = await prisma.product.findUnique({ where: { id: Number(id) } })
  if (!product) {
    return error(res, '商品不存在', 404)
  }

  const updated = await prisma.product.update({
    where: { id: Number(id) },
    data: { status: !product.status }
  })

  success(res, updated, `商品已${updated.status ? '上架' : '下架'}`)
}

export const getProductSKUList = async (req: Request, res: Response) => {
  const { productId } = req.params

  const skus = await prisma.productSKU.findMany({
    where: { productId: Number(productId) },
    orderBy: { id: 'asc' }
  })

  success(res, skus)
}

export const createProductSKU = async (req: Request, res: Response) => {
  const { productId } = req.params
  const { sku, name, price, stock } = req.body

  if (!name || !price) {
    return error(res, 'SKU名称和价格不能为空', 400)
  }

  const product = await prisma.product.findUnique({ where: { id: Number(productId) } })
  if (!product) {
    return error(res, '商品不存在', 404)
  }

  const newSku = await prisma.productSKU.create({
    data: {
      productId: Number(productId),
      sku: sku || `${productId}-${Date.now()}-${name}`,
      name,
      price: Number(price),
      stock: stock || 0
    }
  })

  success(res, newSku, '创建成功')
}

export const updateProductSKU = async (req: Request, res: Response) => {
  const { id } = req.params
  const { name, price, stock, status } = req.body

  const sku = await prisma.productSKU.findUnique({ where: { id: Number(id) } })
  if (!sku) {
    return error(res, 'SKU不存在', 404)
  }

  const updated = await prisma.productSKU.update({
    where: { id: Number(id) },
    data: { name, price: price ? Number(price) : undefined, stock, status }
  })

  success(res, updated, '更新成功')
}

export const deleteProductSKU = async (req: Request, res: Response) => {
  const { id } = req.params

  const sku = await prisma.productSKU.findUnique({ where: { id: Number(id) } })
  if (!sku) {
    return error(res, 'SKU不存在', 404)
  }

  const hasOrders = await prisma.orderItem.count({ where: { skuId: Number(id) } })
  if (hasOrders > 0) {
    return error(res, '该SKU已存在订单，无法删除', 400)
  }

  await prisma.productSKU.delete({ where: { id: Number(id) } })

  success(res, null, '删除成功')
}

export const updateStock = async (req: Request, res: Response) => {
  const { skuId } = req.params
  const { stock, type = 'SET' } = req.body

  const sku = await prisma.productSKU.findUnique({ where: { id: Number(skuId) } })
  if (!sku) {
    return error(res, 'SKU不存在', 404)
  }

  let newStock: number
  if (type === 'INCREMENT') {
    newStock = sku.stock + stock
  } else if (type === 'DECREMENT') {
    newStock = sku.stock - stock
    if (newStock < 0) {
      return error(res, '库存不足', 400)
    }
  } else {
    newStock = stock
  }

  const updated = await prisma.productSKU.update({
    where: { id: Number(skuId) },
    data: { stock: newStock }
  })

  success(res, updated, '库存更新成功')
}

export const batchUpdateStock = async (req: Request, res: Response) => {
  const { items } = req.body

  if (!items || !Array.isArray(items)) {
    return error(res, '请提供库存更新列表', 400)
  }

  for (const item of items) {
    const sku = await prisma.productSKU.findUnique({ where: { id: Number(item.skuId) } })
    if (!sku) {
      return error(res, `SKU ${item.skuId} 不存在`, 404)
    }

    let newStock: number
    if (item.type === 'INCREMENT') {
      newStock = sku.stock + (item.stock || 0)
    } else if (item.type === 'DECREMENT') {
      newStock = sku.stock - (item.stock || 0)
      if (newStock < 0) {
        return error(res, `SKU ${item.skuId} 库存不足`, 400)
      }
    } else {
      newStock = item.stock || 0
    }

    await prisma.productSKU.update({
      where: { id: Number(item.skuId) },
      data: { stock: newStock }
    })
  }

  success(res, null, '批量库存更新成功')
}

export const uploadProductImages = async (req: Request, res: Response) => {
  const { productId } = req.params

  const product = await prisma.product.findUnique({ where: { id: Number(productId) } })
  if (!product) {
    return error(res, '商品不存在', 404)
  }

  if (!req.files || !Array.isArray(req.files)) {
    return error(res, '请选择要上传的图片', 400)
  }

  const images = await Promise.all(
    (req.files as any[]).map((file, index) =>
      prisma.productImage.create({
        data: {
          productId: Number(productId),
          url: `/uploads/${file.filename}`,
          sortOrder: index
        }
      })
    )
  )

  success(res, images, '图片上传成功')
}

export const deleteProductImage = async (req: Request, res: Response) => {
  const { id } = req.params

  const image = await prisma.productImage.findUnique({ where: { id: Number(id) } })
  if (!image) {
    return error(res, '图片不存在', 404)
  }

  await prisma.productImage.delete({ where: { id: Number(id) } })

  success(res, null, '删除成功')
}

export const getStockAlertList = async (req: Request, res: Response) => {
  const { threshold = 10 } = req.query

  const skus = await prisma.productSKU.findMany({
    where: { stock: { lte: Number(threshold) } },
    include: { product: true },
    orderBy: { stock: 'asc' }
  })

  success(res, skus)
}
