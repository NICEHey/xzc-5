import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, message, Popconfirm, InputNumber } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { getUserLevelList, createUserLevel, updateUserLevel, deleteUserLevel } from '../api/users'
import { UserLevel } from '../types'

export default function UserLevelList() {
  const [levels, setLevels] = useState<UserLevel[]>([])
  const [modalVisible, setModalVisible] = useState(false)
  const [editingLevel, setEditingLevel] = useState<UserLevel | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchLevels()
  }, [])

  const fetchLevels = async () => {
    try {
      const response = await getUserLevelList()
      setLevels(response.data)
    } catch (error) {
      console.error('获取用户等级失败:', error)
    }
  }

  const handleAdd = () => {
    setEditingLevel(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (level: UserLevel) => {
    setEditingLevel(level)
    form.setFieldsValue(level)
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteUserLevel(id)
      message.success('删除成功')
      fetchLevels()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingLevel) {
        await updateUserLevel(editingLevel.id, values)
        message.success('更新成功')
      } else {
        await createUserLevel(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchLevels()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '等级名称', dataIndex: 'name', key: 'name' },
    { title: '描述', dataIndex: 'description', key: 'description' },
    { title: '折扣', dataIndex: 'discount', key: 'discount', render: (d: number) => `${(d * 100).toFixed(0)}%` },
    { title: '最低积分', dataIndex: 'minPoints', key: 'minPoints' },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: UserLevel) => (
        <Space>
          <Button onClick={() => handleEdit(record)}><EditOutlined /></Button>
          <Popconfirm title="确定删除该等级？" onConfirm={() => handleDelete(record.id)}>
            <Button danger><DeleteOutlined /></Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">用户等级</h2>
        <Button type="primary" onClick={handleAdd}><PlusOutlined />新增等级</Button>
      </div>
      <Table
        columns={columns}
        dataSource={levels}
        rowKey="id"
        pagination={false}
      />
      <Modal
        title={editingLevel ? '编辑等级' : '新增等级'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="name" label="等级名称" rules={[{ required: true, message: '请输入等级名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input />
          </Form.Item>
          <Form.Item name="discount" label="折扣" rules={[{ required: true, message: '请输入折扣' }]}>
            <InputNumber min={0.1} max={1} step={0.01} />
          </Form.Item>
          <Form.Item name="minPoints" label="最低积分">
            <InputNumber min={0} />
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
