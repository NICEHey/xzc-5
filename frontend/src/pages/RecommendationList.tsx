import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, message, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { getRecommendationList, createRecommendation, updateRecommendation, deleteRecommendation } from '../api/marketing'
import { getProductList } from '../api/products'
import { ProductRecommendation, PaginationData, Product } from '../types'

const RECOMMENDATION_TYPE_MAP: Record<string, { label: string; color: string }> = {
  HOME: { label: '首页推荐', color: 'blue' },
  CATEGORY: { label: '分类推荐', color: 'green' }
}

export default function RecommendationList() {
  const [recommendations, setRecommendations] = useState<PaginationData<ProductRecommendation>>({ list: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 } })
  const [products, setProducts] = useState<Product[]>([])
  const [typeFilter, setTypeFilter] = useState<'HOME' | 'CATEGORY'>('HOME')
  const [modalVisible, setModalVisible] = useState(false)
  const [editingRecommendation, setEditingRecommendation] = useState<ProductRecommendation | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchRecommendations()
    fetchProducts()
  }, [])

  const fetchRecommendations = async (page = 1, pageSize = 10) => {
    try {
      const response = await getRecommendationList({ page, pageSize, type: typeFilter })
      setRecommendations(response.data)
    } catch (error) {
      console.error('获取推荐列表失败:', error)
    }
  }

  const fetchProducts = async () => {
    try {
      const response = await getProductList({ page: 1, pageSize: 100 })
      setProducts(response.data.list)
    } catch (error) {
      console.error('获取商品失败:', error)
    }
  }

  const handleAdd = () => {
    setEditingRecommendation(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (item: ProductRecommendation) => {
    setEditingRecommendation(item)
    form.setFieldsValue(item)
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteRecommendation(id)
      message.success('删除成功')
      fetchRecommendations()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingRecommendation) {
        await updateRecommendation(editingRecommendation.id, values)
        message.success('更新成功')
      } else {
        await createRecommendation({ ...values, type: typeFilter })
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchRecommendations()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color={RECOMMENDATION_TYPE_MAP[type]?.color}>{RECOMMENDATION_TYPE_MAP[type]?.label}</Tag>
    },
    { title: '商品名称', dataIndex: 'product', key: 'product', render: (p: Product) => p?.name },
    { title: '排序', dataIndex: 'sortOrder', key: 'sortOrder' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: boolean) => <Tag color={status ? 'green' : 'red'}>{status ? '启用' : '禁用'}</Tag>
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: ProductRecommendation) => (
        <Space>
          <Button onClick={() => handleEdit(record)}><EditOutlined /></Button>
          <Popconfirm title="确定删除该推荐？" onConfirm={() => handleDelete(record.id)}>
            <Button danger><DeleteOutlined /></Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">商品推荐管理</h2>
        <div className="flex gap-4">
          <select
            className="border rounded-lg px-3 py-2"
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value as 'HOME' | 'CATEGORY'); fetchRecommendations(1) }}
          >
            <option value="HOME">首页推荐</option>
            <option value="CATEGORY">分类推荐</option>
          </select>
          <Button type="primary" onClick={handleAdd}><PlusOutlined />新增推荐</Button>
        </div>
      </div>
      <Table
        columns={columns}
        dataSource={recommendations.list}
        rowKey="id"
        pagination={{
          current: recommendations.pagination.page,
          pageSize: recommendations.pagination.pageSize,
          total: recommendations.pagination.total,
          onChange: fetchRecommendations
        }}
      />
      <Modal
        title={editingRecommendation ? '编辑推荐' : '新增推荐'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="productId" label="选择商品" rules={[{ required: true, message: '请选择商品' }]}>
            <select className="w-full border rounded-lg px-3 py-2">
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </Form.Item>
          <Form.Item name="sortOrder" label="排序">
            <Input type="number" />
          </Form.Item>
          {editingRecommendation && (
            <Form.Item name="status" label="状态">
              <select className="w-full border rounded-lg px-3 py-2">
                <option value="true">启用</option>
                <option value="false">禁用</option>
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
    </div>
  )
}
