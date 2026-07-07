import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, message, Popconfirm, DatePicker } from 'antd'
import { SearchOutlined, PackageOutlined, CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import { getOrderList, payOrder, shipOrder, completeOrder, cancelOrder, refundOrder } from '../api/orders'
import { Order, PaginationData, OrderStatus } from '../types'

const STATUS_MAP: Record<OrderStatus, { label: string; color: string }> = {
  PENDING_PAY: { label: '待付款', color: 'orange' },
  PAID: { label: '已付款', color: 'blue' },
  PENDING_SHIP: { label: '待发货', color: 'cyan' },
  SHIPPED: { label: '已发货', color: 'purple' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELLED: { label: '已取消', color: 'red' }
}

export default function OrderList() {
  const [orders, setOrders] = useState<PaginationData<Order>>({ list: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 } })
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<OrderStatus | undefined>()
  const [modalVisible, setModalVisible] = useState(false)
  const [shipModalVisible, setShipModalVisible] = useState(false)
  const [refundModalVisible, setRefundModalVisible] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async (page = 1, pageSize = 10) => {
    try {
      const response = await getOrderList({ page, pageSize, keyword, status: statusFilter })
      setOrders(response.data)
    } catch (error) {
      console.error('获取订单列表失败:', error)
    }
  }

  const handleSearch = () => {
    fetchOrders(1)
  }

  const handlePay = async (id: number) => {
    try {
      await payOrder(id)
      message.success('支付成功')
      fetchOrders()
    } catch (error) {
      message.error('支付失败')
    }
  }

  const handleShip = () => {
    setShipModalVisible(true)
  }

  const handleShipSubmit = async (values: { logisticsCompany: string; trackingNo: string }) => {
    try {
      if (selectedOrder) {
        await shipOrder(selectedOrder.id, values)
        message.success('发货成功')
        setShipModalVisible(false)
        fetchOrders()
      }
    } catch (error) {
      message.error('发货失败')
    }
  }

  const handleComplete = async (id: number) => {
    try {
      await completeOrder(id)
      message.success('订单已完成')
      fetchOrders()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const handleCancel = async (id: number) => {
    try {
      await cancelOrder(id)
      message.success('订单已取消')
      fetchOrders()
    } catch (error) {
      message.error('取消失败')
    }
  }

  const handleRefund = () => {
    setRefundModalVisible(true)
  }

  const handleRefundSubmit = async (values: { refundAmount?: number; refundReason?: string }) => {
    try {
      if (selectedOrder) {
        await refundOrder(selectedOrder.id, values)
        message.success('退款成功')
        setRefundModalVisible(false)
        fetchOrders()
      }
    } catch (error) {
      message.error('退款失败')
    }
  }

  const columns = [
    { title: '订单号', dataIndex: 'orderNo', key: 'orderNo' },
    { title: '用户', dataIndex: 'user', key: 'user', render: (u: any) => u?.username },
    { title: '商品数量', dataIndex: 'items', key: 'itemCount', render: (items: any[]) => items?.length || 0 },
    { title: '总金额', dataIndex: 'totalAmount', key: 'totalAmount', render: (a: number) => `¥${a}` },
    { title: '优惠金额', dataIndex: 'discountAmount', key: 'discountAmount', render: (a: number) => `¥${a}` },
    { title: '实付金额', dataIndex: 'payAmount', key: 'payAmount', render: (a: number) => <span className="font-bold">¥{a}</span> },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: OrderStatus) => <Tag color={STATUS_MAP[status].color}>{STATUS_MAP[status].label}</Tag>
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', render: (date: string) => new Date(date).toLocaleString() },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Order) => (
        <Space>
          {record.status === 'PENDING_PAY' && (
            <Button type="primary" onClick={() => handlePay(record.id)}>支付</Button>
          )}
          {record.status === 'PAID' && (
            <Button type="primary" onClick={() => { setSelectedOrder(record); handleShip() }}>发货</Button>
          )}
          {record.status === 'SHIPPED' && (
            <Button onClick={() => handleComplete(record.id)}><CheckCircleOutlined /></Button>
          )}
          {(record.status === 'PENDING_PAY' || record.status === 'PAID') && (
            <Popconfirm title="确定取消订单？" onConfirm={() => handleCancel(record.id)}>
              <Button danger><CloseCircleOutlined /></Button>
            </Popconfirm>
          )}
          {(record.status === 'PAID' || record.status === 'SHIPPED') && (
            <Button onClick={() => { setSelectedOrder(record); handleRefund() }}>退款</Button>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">订单列表</h2>
      </div>
      <div className="flex gap-4 mb-4">
        <Input.Search
          placeholder="搜索订单号"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={handleSearch}
          prefix={<SearchOutlined />}
          style={{ width: 300 }}
        />
        <select
          className="border rounded-lg px-3 py-2"
          value={statusFilter || ''}
          onChange={(e) => { setStatusFilter(e.target.value ? (e.target.value as OrderStatus) : undefined); fetchOrders(1) }}
        >
          <option value="">全部状态</option>
          {Object.entries(STATUS_MAP).map(([key, value]) => (
            <option key={key} value={key}>{value.label}</option>
          ))}
        </select>
      </div>
      <Table
        columns={columns}
        dataSource={orders.list}
        rowKey="id"
        pagination={{
          current: orders.pagination.page,
          pageSize: orders.pagination.pageSize,
          total: orders.pagination.total,
          onChange: fetchOrders
        }}
      />
      <Modal
        title="发货"
        visible={shipModalVisible}
        onCancel={() => setShipModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleShipSubmit} layout="vertical">
          <Form.Item name="logisticsCompany" label="物流公司" rules={[{ required: true, message: '请输入物流公司' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="trackingNo" label="运单号" rules={[{ required: true, message: '请输入运单号' }]}>
            <Input />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确定发货</Button>
              <Button onClick={() => setShipModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="退款"
        visible={refundModalVisible}
        onCancel={() => setRefundModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleRefundSubmit} layout="vertical">
          <Form.Item name="refundAmount" label="退款金额">
            <Input type="number" placeholder={`默认全额退款 ¥${selectedOrder?.payAmount}`} />
          </Form.Item>
          <Form.Item name="refundReason" label="退款原因">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确定退款</Button>
              <Button onClick={() => setRefundModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
