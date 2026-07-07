import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Admin } from '../types'

interface AuthContextType {
  admin: Admin | null
  token: string | null
  login: (token: string, admin: Admin) => void
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))
  const [admin, setAdmin] = useState<Admin | null>(() => {
    const saved = localStorage.getItem('admin')
    return saved ? JSON.parse(saved) : null
  })

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token)
    } else {
      localStorage.removeItem('token')
    }
  }, [token])

  useEffect(() => {
    if (admin) {
      localStorage.setItem('admin', JSON.stringify(admin))
    } else {
      localStorage.removeItem('admin')
    }
  }, [admin])

  const login = (newToken: string, newAdmin: Admin) => {
    setToken(newToken)
    setAdmin(newAdmin)
  }

  const logout = () => {
    setToken(null)
    setAdmin(null)
    localStorage.removeItem('token')
    localStorage.removeItem('admin')
  }

  return (
    <AuthContext.Provider value={{ admin, token, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
