import { useState } from 'react'
import { Layout as AntLayout, Menu, Avatar, Dropdown, message } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  DashboardOutlined,
  UserOutlined,
  ShoppingCartOutlined,
  FileTextOutlined,
  TagOutlined,
  BarChartOutlined,
  LogoutOutlined,
  UserGroupOutlined,
  StarOutlined,
  GiftOutlined,
  MapOutlined
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { logout } from '../api/auth'

const { Header, Sider, Content } = AntLayout

const menuItems = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '仪表盘' },
  {
    key: '/users',
    icon: <UserOutlined />,
    label: '用户管理',
    children: [
      { key: '/users', icon: <UserGroupOutlined />, label: '用户列表' },
      { key: '/user-levels', icon: <StarOutlined />, label: '用户等级' },
      { key: '/addresses', icon: <MapOutlined />, label: '配送地址' }
    ]
  },
  {
    key: '/products',
    icon: <ShoppingCartOutlined />,
    label: '商品管理',
    children: [
      { key: '/categories', icon: <TagOutlined />, label: '商品分类' },
      { key: '/products', icon: <ShoppingCartOutlined />, label: '商品列表' }
    ]
  },
  { key: '/orders', icon: <FileTextOutlined />, label: '订单管理' },
  {
    key: '/marketing',
    icon: <GiftOutlined />,
    label: '营销管理',
    children: [
      { key: '/coupons', icon: <GiftOutlined />, label: '优惠券' },
      { key: '/promotions', icon: <TagOutlined />, label: '促销活动' },
      { key: '/recommendations', icon: <StarOutlined />, label: '商品推荐' }
    ]
  },
  { key: '/stats', icon: <BarChartOutlined />, label: '数据统计' }
]

export default function Layout() {
  const { admin, logout: handleLogout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  const handleLogoutClick = async () => {
    try {
      await logout()
      handleLogout()
      message.success('退出成功')
      window.location.href = '/login'
    } catch (error) {
      message.error('退出失败')
    }
  }

  const userMenu = [
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogoutClick }
  ]

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed} theme="dark" style={{ position: 'fixed', left: 0, top: 0, height: '100vh' }}>
        <div className="h-16 flex items-center justify-center">
          <span className="text-white text-lg font-bold">电商后台</span>
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={[location.pathname]} items={menuItems} onClick={handleMenuClick} />
      </Sider>
      <AntLayout style={{ marginLeft: collapsed ? 80 : 200, transition: 'margin-left 0.3s' }}>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', boxShadow: '0 1px 4px rgba(0,21,41,.08)' }}>
          <Dropdown menu={{ items: userMenu }} placement="bottomRight">
            <div className="flex items-center cursor-pointer">
              <Avatar size="small" icon={<UserOutlined />} />
              <span className="ml-2">{admin?.username}</span>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: '24px 16px', padding: 24, background: '#f0f2f5', minHeight: 280 }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  )
}
