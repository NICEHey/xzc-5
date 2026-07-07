import { useState, useEffect } from 'react'
import { Table, Button, Input, Space, Tag, Modal, Form, message, Popconfirm, Tree } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { getCategoryTree, createCategory, updateCategory, deleteCategory } from '../api/products'
import { Category } from '../types'

export default function CategoryList() {
  const [categories, setCategories] = useState<Category[]>([])
  const [modalVisible, setModalVisible] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await getCategoryTree()
      setCategories(response.data)
    } catch (error) {
      console.error('获取分类失败:', error)
    }
  }

  const handleAdd = () => {
    setEditingCategory(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    form.setFieldsValue(category)
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteCategory(id)
      message.success('删除成功')
      fetchCategories()
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, values)
        message.success('更新成功')
      } else {
        await createCategory(values)
        message.success('创建成功')
      }
      setModalVisible(false)
      fetchCategories()
    } catch (error) {
      message.error('操作失败')
    }
  }

  const treeData = categories.map(cat => ({
    title: (
      <div className="flex items-center justify-between">
        <span>{cat.name}</span>
        <Space>
          <Button size="small" onClick={() => handleEdit(cat)}><EditOutlined /></Button>
          <Popconfirm title="确定删除该分类？" onConfirm={() => handleDelete(cat.id)}>
            <Button size="small" danger><DeleteOutlined /></Button>
          </Popconfirm>
        </Space>
      </div>
    ),
    key: cat.id,
    children: cat.children?.map(child => ({
      title: (
        <div className="flex items-center justify-between">
          <span>{child.name}</span>
          <Space>
            <Button size="small" onClick={() => handleEdit(child)}><EditOutlined /></Button>
            <Popconfirm title="确定删除该分类？" onConfirm={() => handleDelete(child.id)}>
              <Button size="small" danger><DeleteOutlined /></Button>
            </Popconfirm>
          </Space>
        </div>
      ),
      key: child.id,
      children: child.children?.map(sub => ({
        title: (
          <div className="flex items-center justify-between">
            <span>{sub.name}</span>
            <Space>
              <Button size="small" onClick={() => handleEdit(sub)}><EditOutlined /></Button>
              <Popconfirm title="确定删除该分类？" onConfirm={() => handleDelete(sub.id)}>
                <Button size="small" danger><DeleteOutlined /></Button>
              </Popconfirm>
            </Space>
          </div>
        ),
        key: sub.id
      }))
    }))
  }))

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">商品分类</h2>
        <Button type="primary" onClick={handleAdd}><PlusOutlined />新增分类</Button>
      </div>
      <div className="bg-white p-6 rounded-lg">
        <Tree treeData={treeData} defaultExpandAll />
      </div>
      <Modal
        title={editingCategory ? '编辑分类' : '新增分类'}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="parentId" label="父分类">
            <SelectCategoryTree categories={categories} />
          </Form.Item>
          <Form.Item name="sortOrder" label="排序">
            <Input type="number" />
          </Form.Item>
          {editingCategory && (
            <Form.Item name="status" label="状态" valuePropName="checked">
              <Select options={[{ value: true, label: '启用' }, { value: false, label: '禁用' }]} />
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

function SelectCategoryTree({ categories }: { categories: Category[] }) {
  const [selected, setSelected] = useState<number | undefined>()

  const buildOptions = (items: Category[], prefix = ''): { value: number; label: string }[] => {
    let options: { value: number; label: string }[] = []
    items.forEach(item => {
      options.push({ value: item.id, label: `${prefix}${item.name}` })
      if (item.children) {
        options = options.concat(buildOptions(item.children, prefix + '└─ '))
      }
    })
    return options
  }

  return (
    <select
      className="w-full border rounded-lg px-3 py-2"
      onChange={(e) => setSelected(e.target.value ? Number(e.target.value) : undefined)}
    >
      <option value="">无父分类（顶级分类）</option>
      {buildOptions(categories).map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  )
}

import { Select } from 'antd'
