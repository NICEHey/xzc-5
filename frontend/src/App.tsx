import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import UserList from './pages/UserList'
import UserLevelList from './pages/UserLevelList'
import CategoryList from './pages/CategoryList'
import ProductList from './pages/ProductList'
import OrderList from './pages/OrderList'
import CouponList from './pages/CouponList'
import PromotionList from './pages/PromotionList'
import RecommendationList from './pages/RecommendationList'
import Stats from './pages/Stats'
import Addresses from './pages/Addresses'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  return token ? children : <Navigate to="/login" />
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  return token ? <Navigate to="/dashboard" /> : children
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="users" element={<UserList />} />
          <Route path="user-levels" element={<UserLevelList />} />
          <Route path="categories" element={<CategoryList />} />
          <Route path="products" element={<ProductList />} />
          <Route path="orders" element={<OrderList />} />
          <Route path="coupons" element={<CouponList />} />
          <Route path="promotions" element={<PromotionList />} />
          <Route path="recommendations" element={<RecommendationList />} />
          <Route path="stats" element={<Stats />} />
          <Route path="addresses" element={<Addresses />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </AuthProvider>
  )
}
