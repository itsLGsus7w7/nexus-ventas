import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi, tenantApi } from '../api/index'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('nexus_user')
    if (stored) { try { setUser(JSON.parse(stored)) } catch {} }
    setLoading(false)
  }, [])

  const login = useCallback(async (username, password) => {
    const data = await authApi.login(username, password)
    const userData = {
      userId:        data.user_id,
      username:      data.username,
      role:          data.role,
      isAdmin:       data.is_admin,
      tenantSlug:    data.tenant_slug,
      tenantName:    data.tenant_name,
      activeModules: data.active_modules,
      // null = acceso total (admin); array = páginas permitidas (sub-usuario)
      allowedPages:  data.allowed_pages,
    }
    localStorage.setItem('nexus_token', data.access_token)
    localStorage.setItem('nexus_user',  JSON.stringify(userData))
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('nexus_token')
    localStorage.removeItem('nexus_user')
    setUser(null)
  }, [])

  /** ¿El módulo está activo para el tenant? */
  const hasModule = useCallback((module) => {
    return user?.activeModules?.includes(module) ?? false
  }, [user])

  /** ¿El usuario (sub o admin) tiene permiso para acceder a la página? */
  const canAccess = useCallback((module) => {
    if (!user) return false
    if (user.isAdmin) return true          // admin: acceso total a módulos activos
    if (user.allowedPages === null) return true  // compatibilidad
    return user.allowedPages?.includes(module) ?? false
  }, [user])

  /** Refresca los módulos activos del tenant desde el servidor */
  const refreshModules = useCallback(async () => {
    try {
      const tenant = await tenantApi.get()
      setUser(prev => {
        if (!prev) return prev
        const updated = { ...prev, activeModules: tenant.active_modules }
        localStorage.setItem('nexus_user', JSON.stringify(updated))
        return updated
      })
    } catch {}
  }, [])

  const isAdmin = user?.isAdmin ?? false

  return (
    <AuthContext.Provider value={{
      user, loading, login, logout,
      hasModule, canAccess, isAdmin,
      refreshModules,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
