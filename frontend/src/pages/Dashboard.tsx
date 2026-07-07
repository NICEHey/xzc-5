import { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, Table, Button, Tag } from 'antd'
import {
  ShoppingOutlined,
  UserOutlined,
  PackageOutlined,
  ClockCircleOutlined,
  TrendingUpOutlined
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { getDashboardStats, getSalesTrend } from '../api/stats'
import { DashboardStats, SalesTrend } from '../types'

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [trend, setTrend] = useState<SalesTrend | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsRes, trendRes] = await Promise.all([
        getDashboardStats(),
        getSalesTrend({ type: 'week' })
      ])
      setStats(statsRes.data)
      setTrend(trendRes.data)
    } catch (error) {
      console.error('获取统计数据失败:', error)
    }
  }

  const columns = [
    { title: '商品名称', dataIndex: 'name', key: 'name' },
    { title: '销量', dataIndex: 'sales', key: 'sales' }
  ]

  const chartOption = trend ? {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: trend.labels },
    yAxis: { type: 'value' },
    series: [{
      name: '销售额',
      type: 'line',
      data: trend.data,
      smooth: true,
      areaStyle: { opacity: 0.3 }
    }]
  } : {}

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">仪表盘</h2>
      <Row gutter={16} className="mb-6">
        <Col span={6}>
          <Card>
            <Statistic
              title="今日销售额"
              value={stats?.todaySales || 0}
              prefix={<ShoppingOutlined />}
              suffix="元"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日订单"
              value={stats?.todayOrders || 0}
              prefix={<ClockCircleOutlined />}
              suffix="单"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日新增用户"
              value={stats?.todayNewUsers || 0}
              prefix={<UserOutlined />}
              suffix="人"
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="待处理订单"
              value={stats?.pendingOrders || 0}
              prefix={<PackageOutlined />}
              suffix="单"
              valueStyle={{ color: '#f5222d' }}
            />
          </Card>
        </Col>
      </Row>
      <Row gutter={16}>
        <Col span={12}>
          <Card title="销售趋势（近7天）">
            <ReactECharts option={chartOption} style={{ height: '300px' }} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="销量排行">
            <Table
              columns={columns}
              dataSource={stats?.topProducts || []}
              rowKey="productId"
              pagination={false}
            />
          </Card>
        </Col>
      </Row>
      <Row gutter={16} className="mt-6">
        <Col span={8}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500">总用户数</p>
                <p className="text-2xl font-bold">{stats?.totalUsers || 0}</p>
              </div>
              <UserOutlined className="text-4xl text-gray-300" />
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500">总商品数</p>
                <p className="text-2xl font-bold">{stats?.totalProducts || 0}</p>
              </div>
              <PackageOutlined className="text-4xl text-gray-300" />
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500">订单增长率</p>
                <p className="text-2xl font-bold">
                  <Tag color={Number(stats?.orderGrowth) >= 0 ? 'green' : 'red'}>
                    {Number(stats?.orderGrowth) >= 0 ? '+' : ''}{stats?.orderGrowth}%
                  </Tag>
                </p>
              </div>
              <TrendingUpOutlined className="text-4xl text-gray-300" />
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
