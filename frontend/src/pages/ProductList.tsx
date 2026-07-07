import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, message, Popconfirm, InputNumber } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ShoppingCartOutlined } from '@ant-design/icons'
import { getProductList, createProduct, updateProduct, deleteProduct, toggleProductStatus, getCategoryTree } from '../api/products'
import { createOrder } from '../api/orders'
import { Product, Category, PaginationData, ProductSKU } from '../types'

export default function ProductList() {
  const [products, setProducts] = useState<PaginationData<Product>>({ list: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 } })
  const [categories, setCategories] = useState<Category[]>([])
  const [keyword, setKeyword] = useState('')
  const [categoryIdFilter, setCategoryIdFilter] = useState<number | undefined>()
  const [statusFilter, setStatusFilter] = useState<boolean | undefined>()
  const [modalVisible, setModalVisible] = useState(false)
  const [buyModalVisible, setBuyModalVisible] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedSKU, setSelectedSKU] = useState<ProductSKU | null>(null)
  const [buyForm] = Form.useForm()
  const [form] = Form.useForm()

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [])

  const fetchProducts = async (page = 1, pageSize = 10) => {
    try {
      const response = await getProductList({ page, pageSize, keyword, categoryId: categoryIdFilter, status: statusFilter })
      setProducts(response.data)
    } catch (error) {
      console.error('获取商品列表失败:', error)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await getCategoryTree()
      setCategories(response.data)
    } catch (error) {
      console.error('获取分类失败:', error)
    }
  }

  const handleSearch = () => {
    fetchProducts(1)
  }

  const handleAdd = () => {
    setEditingProduct(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (product: Product) => {
    setEditingProduct(product)
    form.setFieldsValue(product)
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteProduct(id)
      message.success('删除成功')
      fetchProducts()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleToggleStatus = async (id: number) => {
    try {
      await toggleProductStatus(id)
      message.success('状态更新成功')
      fetchProducts()
    } catch (error) {
      message.error('更新失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, values)
        message.success('更新成功')
      } else {
        await createProduct(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchProducts()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const handleBuy = (product: Product) => {
    setSelectedProduct(product)
    if (product.skus && product.skus.length > 0) {
      setSelectedSKU(product.skus[0])
    }
    buyForm.resetFields()
    setBuyModalVisible(true)
  }

  const handleBuySubmit = async (values: { quantity: number; userId: number; address: string }) => {
    try {
      if (!selectedSKU) {
        message.error('请选择商品规格')
        return
      }
      if (values.quantity > selectedSKU.stock) {
        message.error(`库存不足，当前库存${selectedSKU.stock}件`)
        return
      }
      await createOrder({
        userId: values.userId,
        items: [{ skuId: selectedSKU.id, quantity: values.quantity }],
        address: JSON.parse(values.address)
      })
      message.success('订单创建成功')
      setBuyModalVisible(false)
      fetchProducts()
    } catch (error: any) {
      message.error(error.response?.data?.message || '订单创建失败')
    }
  }

  const buildCategoryOptions = (items: Category[], prefix = ''): { value: number; label: string }[] => {
    let options: { value: number; label: string }[] = []
    items.forEach(item => {
      options.push({ value: item.id, label: `${prefix}${item.name}` })
      if (item.children) {
        options = options.concat(buildCategoryOptions(item.children, prefix + '└─ '))
      }
    })
    return options
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '商品名称', dataIndex: 'name', key: 'name' },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      render: (cat: Category) => <Tag color="blue">{cat?.name}</Tag>
    },
    { title: '价格', dataIndex: 'price', key: 'price', render: (p: number) => `¥${p}` },
    { title: '原价', dataIndex: 'originalPrice', key: 'originalPrice', render: (p: number) => <span className="line-through text-gray-500">¥{p}</span> },
    {
      title: '库存',
      dataIndex: 'skus',
      key: 'stock',
      render: (skus: any[]) => {
        const total = skus?.reduce((sum, s) => sum + s.stock, 0) || 0
        return <span>{total}</span>
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: boolean) => <Tag color={status ? 'green' : 'red'}>{status ? '上架' : '下架'}</Tag>
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', render: (date: string) => new Date(date).toLocaleString() },
    {
      title: '库存状态',
      key: 'stockStatus',
      render: (_: any, record: Product) => {
        const totalStock = record.skus?.reduce((sum, s) => sum + s.stock, 0) || 0
        if (totalStock === 0) {
          return <Tag color="red">已售罄</Tag>
        } else if (totalStock < 10) {
          return <Tag color="orange">库存紧张</Tag>
        } else {
          return <Tag color="green">库存充足</Tag>
        }
      }
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Product) => {
        const totalStock = record.skus?.reduce((sum, s) => sum + s.stock, 0) || 0
        return (
          <Space>
            <Button onClick={() => handleEdit(record)}><EditOutlined /></Button>
            <Button onClick={() => handleToggleStatus(record.id)}>{record.status ? '下架' : '上架'}</Button>
            <Button
              type="primary"
              icon={<ShoppingCartOutlined />}
              onClick={() => handleBuy(record)}
              disabled={totalStock === 0 || !record.status}
            >
              {totalStock === 0 ? '已售罄' : '购买'}
            </Button>
            <Popconfirm title="确定删除该商品？" onConfirm={() => handleDelete(record.id)}>
              <Button danger><DeleteOutlined /></Button>
            </Popconfirm>
          </Space>
        )
      }
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">商品列表</h2>
        <Button type="primary" onClick={handleAdd}><PlusOutlined />新增商品</Button>
      </div>
      <div className="flex gap-4 mb-4">
        <Input.Search
          placeholder="搜索商品名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={handleSearch}
          prefix={<SearchOutlined />}
          style={{ width: 300 }}
        />
        <select
          className="border rounded-lg px-3 py-2"
          value={categoryIdFilter || ''}
          onChange={(e) => { setCategoryIdFilter(e.target.value ? Number(e.target.value) : undefined); fetchProducts(1) }}
        >
          <option value="">全部分类</option>
          {buildCategoryOptions(categories).map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <select
          className="border rounded-lg px-3 py-2"
          value={statusFilter === undefined ? '' : String(statusFilter)}
          onChange={(e) => { setStatusFilter(e.target.value === '' ? undefined : e.target.value === 'true'); fetchProducts(1) }}
        >
          <option value="">全部状态</option>
          <option value="true">上架</option>
          <option value="false">下架</option>
        </select>
      </div>
      <Table
        columns={columns}
        dataSource={products.list}
        rowKey="id"
        pagination={{
          current: products.pagination.page,
          pageSize: products.pagination.pageSize,
          total: products.pagination.total,
          onChange: fetchProducts
        }}
      />
      <Modal
        title={editingProduct ? '编辑商品' : '新增商品'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="name" label="商品名称" rules={[{ required: true, message: '请输入商品名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="categoryId" label="商品分类" rules={[{ required: true, message: '请选择分类' }]}>
            <select className="w-full border rounded-lg px-3 py-2">
              {buildCategoryOptions(categories).map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </Form.Item>
          <Form.Item name="description" label="商品描述">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="price" label="价格" rules={[{ required: true, message: '请输入价格' }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="originalPrice" label="原价">
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
          </Form.Item>
          {editingProduct && (
            <Form.Item name="status" label="状态">
              <select className="w-full border rounded-lg px-3 py-2">
                <option value="true">上架</option>
                <option value="false">下架</option>
              </select>
            </Form.Item>
          )}
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确定</Button>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title={`购买 ${selectedProduct?.name}`}
        visible={buyModalVisible}
        onCancel={() => setBuyModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form form={buyForm} onFinish={handleBuySubmit} layout="vertical">
          {selectedProduct?.skus && selectedProduct.skus.length > 0 && (
            <Form.Item label="选择规格" required>
              <select
                className="w-full border rounded-lg px-3 py-2"
                value={selectedSKU?.id || ''}
                onChange={(e) => {
                  const sku = selectedProduct?.skus?.find(s => s.id === Number(e.target.value))
                  setSelectedSKU(sku || null)
                }}
              >
                {selectedProduct?.skus?.map(sku => (
                  <option key={sku.id} value={sku.id}>
                    {sku.name} - ¥{sku.price} (库存: {sku.stock})
                  </option>
                ))}
              </select>
            </Form.Item>
          )}
          <Form.Item name="quantity" label="购买数量" rules={[{ required: true, message: '请输入购买数量' }]}>
            <InputNumber
              min={1}
              max={selectedSKU?.stock || 999}
              style={{ width: '100%' }}
              placeholder={`最多购买${selectedSKU?.stock || 0}件`}
            />
          </Form.Item>
          <Form.Item name="userId" label="用户ID" rules={[{ required: true, message: '请输入用户ID' }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="address" label="收货地址" rules={[{ required: true, message: '请输入收货地址' }]}>
            <Input.TextArea rows={3} placeholder='{"province":"省","city":"市","district":"区","detail":"详细地址","name":"姓名","phone":"手机号"}' />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">创建订单</Button>
              <Button onClick={() => setBuyModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
