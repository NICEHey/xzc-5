import { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, Select } from 'antd'
import ReactECharts from 'echarts-for-react'
import { getSalesStats, getUserStats, getProductStats, getOrderStats, getSalesTrend } from '../api/stats'
import { SalesTrend } from '../types'

export default function Stats() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week')
  const [salesStats, setSalesStats] = useState<any>(null)
  const [userStats, setUserStats] = useState<any>(null)
  const [productStats, setProductStats] = useState<any>(null)
  const [orderStats, setOrderStats] = useState<any>(null)
  const [salesTrend, setSalesTrend] = useState<SalesTrend | null>(null)

  useEffect(() => {
    fetchStats()
  }, [period])

  const fetchStats = async () => {
    try {
      const [salesRes, userRes, productRes, orderRes, trendRes] = await Promise.all([
        getSalesStats({ type: period }),
        getUserStats({ type: period }),
        getProductStats({ type: period }),
        getOrderStats({ type: period }),
        getSalesTrend({ type: period })
      ])
      setSalesStats(salesRes.data)
      setUserStats(userRes.data)
      setProductStats(productRes.data)
      setOrderStats(orderRes.data)
      setSalesTrend(trendRes.data)
    } catch (error) {
      console.error('获取统计数据失败:', error)
    }
  }

  const chartOption = salesTrend ? {
    tooltip: { trigger: 'axis' },
    legend: { data: ['销售额'] },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: salesTrend.labels },
    yAxis: { type: 'value' },
    series: [{
      name: '销售额',
      type: 'bar',
      data: salesTrend.data,
      itemStyle: { color: '#1890ff' }
    }]
  } : {}

  const salesPieOption = {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [{
      name: '订单状态',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 10 },
      label: { show: false },
      emphasis: { label: { show: true } },
      data: orderStats ? [
        { value: orderStats.completedOrders, name: '已完成', itemStyle: { color: '#52c41a' } },
        { value: orderStats.cancelledOrders, name: '已取消', itemStyle: { color: '#f5222d' } },
        { value: orderStats.pendingOrders, name: '处理中', itemStyle: { color: '#1890ff' } }
      ] : []
    }]
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">数据统计</h2>
        <Select
          value={period}
          onChange={(value) => setPeriod(value)}
          options={[
            { value: 'day', label: '今日' },
            { value: 'week', label: '本周' },
            { value: 'month', label: '本月' }
          ]}
        />
      </div>
      <Row gutter={16} className="mb-6">
        <Col span={6}>
          <Card>
            <Statistic
              title="销售额"
              value={salesStats?.totalAmount || 0}
              suffix="元"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="订单量"
              value={salesStats?.orderCount || 0}
              suffix="单"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="客单价"
              value={salesStats?.avgOrderAmount || 0}
              suffix="元"
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="转化率"
              value={orderStats?.conversionRate || 0}
              suffix="%"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>
      <Row gutter={16} className="mb-6">
        <Col span={6}>
          <Card>
            <Statistic
              title="新增用户"
              value={userStats?.newUserCount || 0}
              suffix="人"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="活跃用户"
              value={userStats?.activeUserCount || 0}
              suffix="人"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总用户"
              value={userStats?.totalUserCount || 0}
              suffix="人"
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="库存预警"
              value={productStats?.stockAlertCount || 0}
              suffix="项"
              valueStyle={{ color: '#f5222d' }}
            />
          </Card>
        </Col>
      </Row>
      <Row gutter={16}>
        <Col span={12}>
          <Card title="销售趋势">
            <ReactECharts option={chartOption} style={{ height: '350px' }} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="订单状态分布">
            <ReactECharts option={salesPieOption} style={{ height: '350px' }} />
          </Card>
        </Col>
      </Row>
      <Row gutter={16} className="mt-6">
        <Col span={12}>
          <Card title="销量排行">
            {productStats?.topProducts?.length ? (
              <div className="space-y-3">
                {productStats.topProducts.slice(0, 5).map((p: any, i: number) => (
                  <div key={p.productId} className="flex items-center justify-between">
                    <span className="flex items-center">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${i === 0 ? 'bg-yellow-400' : i === 1 ? 'bg-gray-300' : i === 2 ? 'bg-orange-300' : 'bg-gray-100'}`}>
                        {i + 1}
                      </span>
                      <span className="ml-3 truncate max-w-[200px]">{p.name}</span>
                    </span>
                    <span className="font-bold">{p.sales}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-400">暂无数据</p>
            )}
          </Card>
        </Col>
        <Col span={12}>
          <Card title="订单统计">
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>总订单数</span>
                <span className="font-bold">{orderStats?.totalOrders || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>已完成</span>
                <span className="text-green-600">{orderStats?.completedOrders || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>已取消</span>
                <span className="text-red-600">{orderStats?.cancelledOrders || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>处理中</span>
                <span className="text-blue-600">{orderStats?.pendingOrders || 0}</span>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
