import { NavLink, useNavigate } from 'react-router-dom'
import { ShoppingCart, Package, LayoutDashboard, Leaf, Wallet, Users, LogOut, Boxes } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const ALL_NAV = [
  { to: '/',            icon: LayoutDashboard, label: 'Resumen',        module: null,          exact: true },
  { to: '/pos',         icon: ShoppingCart,    label: 'Punto de Venta', module: 'core' },
  { to: '/productos',   icon: Package,         label: 'Productos',      module: 'core' },
  { to: '/perecederos', icon: Leaf,            label: 'Perecederos',    module: 'perecederos' },
  { to: '/inventario',  icon: Boxes,           label: 'Inventario',     module: 'inventario' },
  { to: '/caja',        icon: Wallet,          label: 'Gastos y Caja',  module: 'gastos_caja' },
  { to: '/usuarios',    icon: Users,           label: 'Usuarios',       module: 'usuarios' },
]

export default function Layout({ children }) {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar />
      <main style={{ flex: 1, overflow: 'auto', background: 'var(--color-bg)' }}>{children}</main>
    </div>
  )
}

function Sidebar() {
  const { user, logout, hasModule, canAccess, isAdmin } = useAuth()
  const navigate = useNavigate()

  return (
    <nav style={{ width: 'var(--sidebar-width)', background: 'var(--sidebar-bg)', display: 'flex', flexDirection: 'column', flexShrink: 0, borderRight: '1px solid #1E2A38' }}>
      {/* Logo */}
      <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid #1E2A38' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: 'var(--color-primary)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShoppingCart size={16} color="#fff" />
          </div>
          <div>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, fontFamily: 'var(--font-mono)' }}>
              Nexus<span style={{ color: 'var(--color-primary)' }}>Ventas</span>
            </div>
            {user && <div style={{ color: '#4A5568', fontSize: 10, marginTop: 1 }}>{user.tenantName}</div>}
          </div>
        </div>
      </div>

      {/* Nav items */}
      <div style={{ flex: 1, padding: '10px 0', overflowY: 'auto' }}>
        <div style={{ padding: '4px 14px 6px', color: '#4A5568', fontSize: 10, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase' }}>Menú</div>
        {ALL_NAV.map(item => {
          if (item.module === null) return <SidebarLink key={item.to} {...item} state="active" />

          const moduleActive    = hasModule(item.module)   // activo para el tenant
          const userHasAccess   = canAccess(item.module)   // usuario tiene permiso

          if (!moduleActive) {
            // Módulo no contratado — todos pueden verlo pero no usarlo
            return <SidebarLink key={item.to} {...item} state="off" />
          }
          if (!userHasAccess) {
            // Módulo activo pero este usuario no tiene permiso
            return <SidebarLink key={item.to} {...item} state="locked" />
          }
          return <SidebarLink key={item.to} {...item} state="active" />
        })}
      </div>

      {/* Footer usuario */}
      {user && (
        <div style={{ padding: '12px 14px', borderTop: '1px solid #1E2A38' }}>
          <div style={{ color: '#9CA3AF', fontSize: 12, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.username}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: isAdmin ? '#134E2A' : '#1E2A38', color: isAdmin ? 'var(--color-primary)' : '#6B7280', textTransform: 'uppercase', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {isAdmin ? 'Admin' : user.role}
            </span>
            <button onClick={() => { logout(); navigate('/login') }} style={{ background: 'none', color: '#4A5568', padding: 4, borderRadius: 6, display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
              <LogOut size={13}/>Salir
            </button>
          </div>
        </div>
      )}
    </nav>
  )
}

/**
 * state: 'active' | 'off' | 'locked'
 * - active: navegable, muestra normal
 * - off: navegable (verá el mensaje de "no activo"), badge OFF gris
 * - locked: navegable (verá "sin permiso"), badge 🔒 rojo tenue
 */
function SidebarLink({ to, icon: Icon, label, exact, state }) {
  const badgeStyle = state === 'off'
    ? { bg: '#1E2A38', color: '#374151', text: 'OFF' }
    : state === 'locked'
    ? { bg: '#3B1C1C', color: '#9B6060', text: '🔒' }
    : null

  return (
    <NavLink to={to} end={exact} style={({ isActive }) => ({
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '8px 14px', margin: '2px 6px', borderRadius: 8,
      color: isActive ? '#fff' : state === 'active' ? '#9CA3AF' : '#374151',
      background: isActive ? 'var(--color-secondary-dark)' : 'transparent',
      fontSize: 13.5, fontWeight: isActive ? 600 : 400,
      textDecoration: 'none', transition: 'all 0.15s',
      opacity: state === 'active' ? 1 : 0.65,
    })}>
      {({ isActive }) => (
        <>
          <Icon size={15} style={{ opacity: isActive ? 1 : 0.7, flexShrink: 0 }}/>
          <span style={{ flex: 1 }}>{label}</span>
          {badgeStyle && (
            <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 4, background: badgeStyle.bg, color: badgeStyle.color }}>
              {badgeStyle.text}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}
