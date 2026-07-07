import { useState, useEffect } from 'react'
import { Table, Button, Space, Tag, Modal, Form, Input, message, Popconfirm, Switch } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, MapOutlined } from '@ant-design/icons'
import { createAddress, getUserAddresses, updateAddress, deleteAddress, setDefaultAddress } from '../api/addresses'
import { Address } from '../types'

export default function Addresses() {
  const [addresses, setAddresses] = useState<Address[]>([])
  const [userId, setUserId] = useState<number>(1)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchAddresses()
  }, [userId])

  const fetchAddresses = async () => {
    try {
      const response = await getUserAddresses(userId)
      setAddresses(response.data)
    } catch (error) {
      console.error('获取地址列表失败:', error)
    }
  }

  const handleAdd = () => {
    setEditingAddress(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (address: Address) => {
    setEditingAddress(address)
    form.setFieldsValue(address)
    setModalVisible(true)
  }

  const handleDelete = async (address: Address) => {
    try {
      await deleteAddress(userId, address.id)
      message.success('删除成功')
      fetchAddresses()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSetDefault = async (addressId: number) => {
    try {
      await setDefaultAddress(userId, addressId)
      message.success('默认地址设置成功')
      fetchAddresses()
    } catch (error) {
      message.error('设置失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const addressData = {
        userId,
        name: values.name,
        phone: values.phone,
        province: values.province,
        city: values.city,
        district: values.district,
        detail: values.detail,
        isDefault: values.isDefault || false
      }
      if (editingAddress) {
        await updateAddress(userId, editingAddress.id, addressData)
        message.success('更新成功')
      } else {
        await createAddress(addressData)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchAddresses()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    {
      title: '默认',
      key: 'isDefault',
      width: 80,
      render: (_, record: Address) => (
        <Switch
          checked={record.isDefault}
          onChange={() => handleSetDefault(record.id)}
          disabled={record.isDefault}
        />
      )
    },
    { title: '收货人', dataIndex: 'name', key: 'name' },
    { title: '联系电话', dataIndex: 'phone', key: 'phone' },
    {
      title: '地址详情',
      key: 'address',
      render: (_, record: Address) => (
        <span>
          {record.province} {record.city} {record.district} {record.detail}
        </span>
      )
    },
    {
      title: '状态',
      key: 'status',
      render: (_, record: Address) => (
        <Tag color={record.isDefault ? 'green' : 'gray'}>
          {record.isDefault ? '默认地址' : '普通地址'}
        </Tag>
      )
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', render: (date: string) => new Date(date).toLocaleString() },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Address) => (
        <Space>
          <Button onClick={() => handleEdit(record)}><EditOutlined /></Button>
          {!record.isDefault && (
            <Button onClick={() => handleSetDefault(record.id)}>设为默认</Button>
          )}
          {!record.isDefault && (
            <Popconfirm title="确定删除该地址？" onConfirm={() => handleDelete(record)}>
              <Button danger><DeleteOutlined /></Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold"><MapOutlined className="inline mr-2" />配送地址管理</h2>
        <Button type="primary" onClick={handleAdd}><PlusOutlined />新增地址</Button>
      </div>
      <div className="flex gap-4 mb-4">
        <Input
          type="number"
          placeholder="输入用户ID"
          value={userId}
          onChange={(e) => setUserId(Number(e.target.value) || 1)}
          style={{ width: 150 }}
        />
        <Button onClick={fetchAddresses}>查询</Button>
      </div>
      <Table
        columns={columns}
        dataSource={addresses}
        rowKey="id"
        pagination={false}
      />
      <Modal
        title={editingAddress ? '编辑地址' : '新增地址'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="name" label="收货人" rules={[{ required: true, message: '请输入收货人姓名' }]}>
            <Input placeholder="请输入收货人姓名" />
          </Form.Item>
          <Form.Item name="phone" label="联系电话" rules={[{ required: true, message: '请输入联系电话' }]}>
            <Input placeholder="请输入联系电话" />
          </Form.Item>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <Form.Item name="province" label="省份" rules={[{ required: true, message: '请输入省份' }]}>
              <Input placeholder="省份" />
            </Form.Item>
            <Form.Item name="city" label="城市" rules={[{ required: true, message: '请输入城市' }]}>
              <Input placeholder="城市" />
            </Form.Item>
            <Form.Item name="district" label="区/县" rules={[{ required: true, message: '请输入区/县' }]}>
              <Input placeholder="区/县" />
            </Form.Item>
          </div>
          <Form.Item name="detail" label="详细地址" rules={[{ required: true, message: '请输入详细地址' }]}>
            <Input.TextArea placeholder="请输入详细地址" rows={3} />
          </Form.Item>
          <Form.Item name="isDefault" label="设为默认地址" valuePropName="checked">
            <Switch />
          </Form.Item>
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