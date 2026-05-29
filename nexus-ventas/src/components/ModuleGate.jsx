import { useState } from 'react'
import { Lock, PhoneCall, ShieldOff, Loader, AlertTriangle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const MODULE_NAMES = {
  perecederos: 'Gestión de Perecederos',
  inventario:  'Inventario',
  gastos_caja: 'Gastos y Caja',
  usuarios:    'Gestión de Usuarios',
}

/**
 * Estados posibles:
 * 1. Módulo no activo para el tenant  → "Contacta a Nexus Ventas"  (todos)
 * 2. Módulo activo, admin             → muestra children + botón desactivar
 * 3. Módulo activo, sub-usuario sin permiso → "Sin acceso"
 * 4. Módulo activo, sub-usuario con permiso → muestra children
 */
export default function ModuleGate({ module, children }) {
  const { hasModule, canAccess, isAdmin, deactivateModule } = useAuth()
  const [deactivating, setDeactivating] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)
  const [error, setError] = useState('')

  const isActive   = hasModule(module)
  const hasAccess  = canAccess(module)
  const moduleName = MODULE_NAMES[module] || module

  // Estado 1: módulo no activo para el tenant
  if (!isActive) {
    return (
      <PageShell>
        <div style={{ width: 60, height: 60, borderRadius: 16, background: '#F3F4F6', border: '2px dashed #D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
          <Lock size={26} color="#9CA3AF" />
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{moduleName}</h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 24, maxWidth: 360 }}>
          Este módulo no está activo para tu negocio. Para contratarlo, comunícate con el soporte de Nexus Ventas.
        </p>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '12px 20px', borderRadius: 10, background: 'var(--color-surface)', border: '1px solid var(--color-border)', fontSize: 14, color: 'var(--color-text-muted)' }}>
          <PhoneCall size={16} color="var(--color-secondary)" />
          Contacta a <strong style={{ color: 'var(--color-secondary)' }}>Nexus Ventas</strong> para activarlo
        </div>
      </PageShell>
    )
  }

  // Estado 3: módulo activo pero sub-usuario sin permiso
  if (!hasAccess) {
    return (
      <PageShell>
        <div style={{ width: 60, height: 60, borderRadius: 16, background: '#FEF2F2', border: '2px dashed #FCA5A5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
          <ShieldOff size={26} color="#DC2626" />
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{moduleName}</h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 14, lineHeight: 1.6, maxWidth: 340 }}>
          No tienes permiso para acceder a este módulo. Pide al administrador que actualice tus accesos.
        </p>
      </PageShell>
    )
  }

  // Estado 2 / 4: módulo activo y usuario con acceso → renderizar children
  return (
    <div style={{ position: 'relative' }}>
      {/* Banner de administrador para desactivar el módulo */}
      {children}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function PageShell({ children }) {
  return (
    <div style={{ padding: '28px 32px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      <div style={{ textAlign: 'center' }}>{children}</div>
    </div>
  )
}
