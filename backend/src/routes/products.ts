import { Router } from 'express'
import {
  getCategoryList,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getProductList,
  getProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleProductStatus,
  getProductSKUList,
  createProductSKU,
  updateProductSKU,
  deleteProductSKU,
  updateStock,
  batchUpdateStock,
  uploadProductImages,
  deleteProductImage,
  getStockAlertList
} from '../controllers/productController'
import { authMiddleware } from '../middleware/auth'
import { upload } from '../middleware/upload'

const router = Router()

router.get('/categories/tree', authMiddleware, getCategoryList)
router.get('/categories', authMiddleware, getAllCategories)
router.post('/categories', authMiddleware, createCategory)
router.put('/categories/:id', authMiddleware, updateCategory)
router.delete('/categories/:id', authMiddleware, deleteCategory)

router.get('/', authMiddleware, getProductList)
router.get('/:id', authMiddleware, getProductDetail)
router.post('/', authMiddleware, createProduct)
router.put('/:id', authMiddleware, updateProduct)
router.delete('/:id', authMiddleware, deleteProduct)
router.post('/:id/toggle-status', authMiddleware, toggleProductStatus)

router.get('/:productId/skus', authMiddleware, getProductSKUList)
router.post('/:productId/skus', authMiddleware, createProductSKU)
router.put('/skus/:id', authMiddleware, updateProductSKU)
router.delete('/skus/:id', authMiddleware, deleteProductSKU)

router.post('/skus/:skuId/stock', authMiddleware, updateStock)
router.post('/skus/batch-stock', authMiddleware, batchUpdateStock)

router.post('/:productId/images', authMiddleware, upload.array('images', 10), uploadProductImages)
router.delete('/images/:id', authMiddleware, deleteProductImage)

router.get('/stock-alert', authMiddleware, getStockAlertList)

export default router
