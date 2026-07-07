import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, Select, message, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, StarOutlined } from '@ant-design/icons'
import { getUserList, createUser, updateUser, deleteUser, toggleUserStatus, getUserLevelList } from '../api/users'
import { User, UserLevel, PaginationData } from '../types'

export default function UserList() {
  const [users, setUsers] = useState<PaginationData<User>>({ list: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0 } })
  const [levels, setLevels] = useState<UserLevel[]>([])
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<boolean | undefined>()
  const [modalVisible, setModalVisible] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchUsers()
    fetchLevels()
  }, [])

  const fetchUsers = async (page = 1, pageSize = 10) => {
    try {
      const response = await getUserList({ page, pageSize, keyword, status: statusFilter })
      setUsers(response.data)
    } catch (error) {
      console.error('获取用户列表失败:', error)
    }
  }

  const fetchLevels = async () => {
    try {
      const response = await getUserLevelList()
      setLevels(response.data)
    } catch (error) {
      console.error('获取用户等级失败:', error)
    }
  }

  const handleSearch = () => {
    fetchUsers(1)
  }

  const handleAdd = () => {
    setEditingUser(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (user: User) => {
    setEditingUser(user)
    form.setFieldsValue(user)
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteUser(id)
      message.success('删除成功')
      fetchUsers()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleToggleStatus = async (id: number) => {
    try {
      await toggleUserStatus(id)
      message.success('状态更新成功')
      fetchUsers()
    } catch (error) {
      message.error('更新失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingUser) {
        await updateUser(editingUser.id, values)
        message.success('更新成功')
      } else {
        await createUser(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchUsers()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '用户名', dataIndex: 'username', key: 'username' },
    { title: '邮箱', dataIndex: 'email', key: 'email' },
    { title: '手机号', dataIndex: 'phone', key: 'phone' },
    {
      title: '等级',
      dataIndex: 'level',
      key: 'level',
      render: (level: UserLevel) => <Tag color="blue">{level?.name}</Tag>
    },
    {
      title: '积分',
      dataIndex: 'points',
      key: 'points',
      render: (points: number) => <span className="flex items-center"><StarOutlined className="text-yellow-500 mr-1" />{points}</span>
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: boolean) => <Tag color={status ? 'green' : 'red'}>{status ? '启用' : '禁用'}</Tag>
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', render: (date: string) => new Date(date).toLocaleString() },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: User) => (
        <Space>
          <Button onClick={() => handleEdit(record)}><EditOutlined /></Button>
          <Button onClick={() => handleToggleStatus(record.id)}>{record.status ? '禁用' : '启用'}</Button>
          <Popconfirm title="确定删除该用户？" onConfirm={() => handleDelete(record.id)}>
            <Button danger><DeleteOutlined /></Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">用户列表</h2>
        <Button type="primary" onClick={handleAdd}><PlusOutlined />新增用户</Button>
      </div>
      <div className="flex gap-4 mb-4">
        <Input.Search
          placeholder="搜索用户名/邮箱/手机号"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={handleSearch}
          prefix={<SearchOutlined />}
          style={{ width: 300 }}
        />
        <Select
          placeholder="状态筛选"
          value={statusFilter === undefined ? undefined : statusFilter}
          onChange={(value) => { setStatusFilter(value); fetchUsers(1) }}
          allowClear
          style={{ width: 120 }}
          options={[
            { value: true, label: '启用' },
            { value: false, label: '禁用' }
          ]}
        />
      </div>
      <Table
        columns={columns}
        dataSource={users.list}
        rowKey="id"
        pagination={{
          current: users.pagination.page,
          pageSize: users.pagination.pageSize,
          total: users.pagination.total,
          onChange: fetchUsers
        }}
      />
      <Modal
        title={editingUser ? '编辑用户' : '新增用户'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input />
          </Form.Item>
          {!editingUser && (
            <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password />
            </Form.Item>
          )}
          <Form.Item name="email" label="邮箱">
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="手机号">
            <Input />
          </Form.Item>
          <Form.Item name="levelId" label="用户等级">
            <Select options={levels.map(l => ({ value: l.id, label: l.name }))} />
          </Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked">
            <Select options={[{ value: true, label: '启用' }, { value: false, label: '禁用' }]} />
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
