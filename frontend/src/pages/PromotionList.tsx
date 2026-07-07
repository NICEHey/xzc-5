import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, message, Popconfirm, DatePicker } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { getPromotionList, createPromotion, updatePromotion, deletePromotion } from '../api/marketing'
import { Promotion, PaginationData } from '../types'

const PROMOTION_TYPE_MAP: Record<string, { label: string; color: string }> = {
  FULL_REDUCTION: { label: '满减活动', color: 'red' },
  DISCOUNT: { label: '折扣活动', color: 'orange' }
}

const checkTimeOverlap = (newStart: Date, newEnd: Date, existingPromotions: Promotion[], excludeId?: number): Promotion[] => {
  return existingPromotions.filter(p => {
    if (excludeId !== undefined && p.id === excludeId) return false
    const existingStart = new Date(p.startTime)
    const existingEnd = new Date(p.endTime)
    return newStart < existingEnd && newEnd > existingStart
  })
}

export default function PromotionList() {
  const [promotions, setPromotions] = useState<PaginationData<Promotion>>({ list: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 } })
  const [keyword, setKeyword] = useState('')
  const [modalVisible, setModalVisible] = useState(false)
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null)
  const [form] = Form.useForm()
  const [overlappingPromotions, setOverlappingPromotions] = useState<Promotion[]>([])

  useEffect(() => {
    fetchPromotions()
  }, [])

  const fetchPromotions = async (page = 1, pageSize = 10) => {
    try {
      const response = await getPromotionList({ page, pageSize, keyword })
      setPromotions(response.data)
    } catch (error) {
      console.error('获取促销活动失败:', error)
    }
  }

  const handleSearch = () => {
    fetchPromotions(1)
  }

  const handleAdd = () => {
    setEditingPromotion(null)
    form.resetFields()
    setOverlappingPromotions([])
    setModalVisible(true)
  }

  const handleEdit = (promotion: Promotion) => {
    setEditingPromotion(promotion)
    form.setFieldsValue(promotion)
    setOverlappingPromotions([])
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deletePromotion(id)
      message.success('删除成功')
      fetchPromotions()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingPromotion) {
        await updatePromotion(editingPromotion.id, values)
        message.success('更新成功')
      } else {
        await createPromotion(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchPromotions()
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败')
    }
  }

  const handleFormChange = () => {
    const values = form.getFieldsValue()
    const startTime = values.startTime
    const endTime = values.endTime

    if (startTime && endTime) {
      const newStart = new Date(startTime)
      const newEnd = new Date(endTime)
      const overlaps = checkTimeOverlap(newStart, newEnd, promotions.list, editingPromotion?.id)
      setOverlappingPromotions(overlaps)
    } else {
      setOverlappingPromotions([])
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '活动名称', dataIndex: 'name', key: 'name' },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color={PROMOTION_TYPE_MAP[type]?.color}>{PROMOTION_TYPE_MAP[type]?.label}</Tag>
    },
    { title: '描述', dataIndex: 'description', key: 'description' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: boolean) => <Tag color={status ? 'green' : 'red'}>{status ? '启用' : '禁用'}</Tag>
    },
    { title: '开始时间', dataIndex: 'startTime', key: 'startTime', render: (d: string) => new Date(d).toLocaleString() },
    { title: '结束时间', dataIndex: 'endTime', key: 'endTime', render: (d: string) => new Date(d).toLocaleString() },
    { title: '时间范围', key: 'timeRange', render: (_: any, record: Promotion) => (
      <span className="text-sm text-gray-500">{new Date(record.startTime).toLocaleDateString()} ~ {new Date(record.endTime).toLocaleDateString()}</span>
    )},
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Promotion) => (
        <Space>
          <Button onClick={() => handleEdit(record)}><EditOutlined /></Button>
          <Popconfirm title="确定删除该活动？" onConfirm={() => handleDelete(record.id)}>
            <Button danger><DeleteOutlined /></Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">促销活动管理</h2>
        <Button type="primary" onClick={handleAdd}><PlusOutlined />新增活动</Button>
      </div>
      <div className="flex gap-4 mb-4">
        <Input.Search
          placeholder="搜索活动名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={handleSearch}
          style={{ width: 300 }}
        />
      </div>
      <Table
        columns={columns}
        dataSource={promotions.list}
        rowKey="id"
        pagination={{
          current: promotions.pagination.page,
          pageSize: promotions.pagination.pageSize,
          total: promotions.pagination.total,
          onChange: fetchPromotions
        }}
      />
      <Modal
        title={editingPromotion ? '编辑活动' : '新增活动'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical" onValuesChange={handleFormChange}>
          <Form.Item name="name" label="活动名称" rules={[{ required: true, message: '请输入活动名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <select className="w-full border rounded-lg px-3 py-2">
              <option value="FULL_REDUCTION">满减活动</option>
              <option value="DISCOUNT">折扣活动</option>
            </select>
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="rules" label="活动规则（JSON格式）">
            <Input.TextArea rows={3} placeholder='{"fullAmount": 100, "reduction": 10}' />
          </Form.Item>
          <Form.Item name="startTime" label="开始时间" rules={[{ required: true, message: '请选择开始时间' }]}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="endTime" label="结束时间" rules={[{ required: true, message: '请选择结束时间' }]}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          {editingPromotion && (
            <Form.Item name="status" label="状态">
              <select className="w-full border rounded-lg px-3 py-2">
                <option value="true">启用</option>
                <option value="false">禁用</option>
              </select>
            </Form.Item>
          )}
          {promotions.list.length > 0 && (
            <Form.Item label="已有活动时间范围（供参考）">
              <div className="border rounded-lg p-3 bg-gray-50 max-h-40 overflow-y-auto">
                {promotions.list.map(p => (
                  <div key={p.id} className={`flex justify-between items-center py-2 border-b border-gray-200 last:border-0 ${
                    editingPromotion?.id === p.id ? 'text-gray-400' : 'text-gray-700'
                  }`}>
                    <span>{p.name}</span>
                    <span className="text-sm">{new Date(p.startTime).toLocaleString()} ~ {new Date(p.endTime).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </Form.Item>
          )}
          {overlappingPromotions.length > 0 && (
            <Form.Item>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 font-medium mb-2">⚠️ 时间重叠警告</p>
                <p className="text-red-500 text-sm">
                  当前选择的时间范围与以下活动重叠：
                  {overlappingPromotions.map(p => `「${p.name}」(${new Date(p.startTime).toLocaleDateString()} ~ ${new Date(p.endTime).toLocaleDateString()})`).join('；')}
                </p>
              </div>
            </Form.Item>
          )}
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" disabled={overlappingPromotions.length > 0}>
                确定
              </Button>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
