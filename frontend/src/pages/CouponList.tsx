import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, message, Popconfirm, InputNumber, DatePicker } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { getCouponList, createCoupon, updateCoupon, deleteCoupon } from '../api/marketing'
import { Coupon, PaginationData } from '../types'

const COUPON_TYPE_MAP: Record<string, { label: string; color: string }> = {
  FIXED: { label: '固定金额', color: 'red' },
  PERCENT: { label: '折扣', color: 'orange' }
}

export default function CouponList() {
  const [coupons, setCoupons] = useState<PaginationData<Coupon>>({ list: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 } })
  const [keyword, setKeyword] = useState('')
  const [modalVisible, setModalVisible] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchCoupons()
  }, [])

  const fetchCoupons = async (page = 1, pageSize = 10) => {
    try {
      const response = await getCouponList({ page, pageSize, keyword })
      setCoupons(response.data)
    } catch (error) {
      console.error('获取优惠券失败:', error)
    }
  }

  const handleSearch = () => {
    fetchCoupons(1)
  }

  const handleAdd = () => {
    setEditingCoupon(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon)
    form.setFieldsValue(coupon)
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteCoupon(id)
      message.success('删除成功')
      fetchCoupons()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingCoupon) {
        await updateCoupon(editingCoupon.id, values)
        message.success('更新成功')
      } else {
        await createCoupon(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchCoupons()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '优惠券名称', dataIndex: 'name', key: 'name' },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color={COUPON_TYPE_MAP[type]?.color}>{COUPON_TYPE_MAP[type]?.label}</Tag>
    },
    { title: '面值', dataIndex: 'value', key: 'value', render: (v: number, r: Coupon) => r.type === 'FIXED' ? `¥${v}` : `${v}%` },
    { title: '最低消费', dataIndex: 'minAmount', key: 'minAmount', render: (a: number) => a > 0 ? `¥${a}` : '无门槛' },
    { title: '总量', dataIndex: 'totalCount', key: 'totalCount' },
    { title: '已用', dataIndex: 'usedCount', key: 'usedCount' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: boolean) => <Tag color={status ? 'green' : 'red'}>{status ? '启用' : '禁用'}</Tag>
    },
    { title: '开始时间', dataIndex: 'startTime', key: 'startTime', render: (d: string) => new Date(d).toLocaleDateString() },
    { title: '结束时间', dataIndex: 'endTime', key: 'endTime', render: (d: string) => new Date(d).toLocaleDateString() },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Coupon) => (
        <Space>
          <Button onClick={() => handleEdit(record)}><EditOutlined /></Button>
          <Popconfirm title="确定删除该优惠券？" onConfirm={() => handleDelete(record.id)}>
            <Button danger><DeleteOutlined /></Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">优惠券管理</h2>
        <Button type="primary" onClick={handleAdd}><PlusOutlined />新增优惠券</Button>
      </div>
      <div className="flex gap-4 mb-4">
        <Input.Search
          placeholder="搜索优惠券名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={handleSearch}
          style={{ width: 300 }}
        />
      </div>
      <Table
        columns={columns}
        dataSource={coupons.list}
        rowKey="id"
        pagination={{
          current: coupons.pagination.page,
          pageSize: coupons.pagination.pageSize,
          total: coupons.pagination.total,
          onChange: fetchCoupons
        }}
      />
      <Modal
        title={editingCoupon ? '编辑优惠券' : '新增优惠券'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="name" label="优惠券名称" rules={[{ required: true, message: '请输入优惠券名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <select className="w-full border rounded-lg px-3 py-2">
              <option value="FIXED">固定金额</option>
              <option value="PERCENT">折扣</option>
            </select>
          </Form.Item>
          <Form.Item name="value" label="面值" rules={[{ required: true, message: '请输入面值' }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="minAmount" label="最低消费">
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="totalCount" label="总量">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="perUserLimit" label="每人限领">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="startTime" label="开始时间" rules={[{ required: true, message: '请选择开始时间' }]}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="endTime" label="结束时间" rules={[{ required: true, message: '请选择结束时间' }]}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          {editingCoupon && (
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
