import { Leaf, Wallet, Users, Lock } from 'lucide-react'

function ModulePlaceholder({ icon: Icon, title, description, color, features }) {
  return (
    <div style={{ padding: '28px 32px', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ maxWidth: 500, margin: '50px auto 0', textAlign: 'center' }}>
        <div style={{ width: 68, height: 68, borderRadius: 16, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', border: `2px dashed ${color}40` }}>
          <Icon size={28} color={color} />
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'var(--color-surface-2)', borderRadius: 99, padding: '3px 12px', fontSize: 10, fontWeight: 700, letterSpacing: '1px', color: 'var(--color-text-muted)', marginBottom: 12, textTransform: 'uppercase' }}>
          <Lock size={9}/>Módulo opcional
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.5px', marginBottom: 10 }}>{title}</h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>{description}</p>
        <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '18px 22px', textAlign: 'left', marginBottom: 22 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 10 }}>Funcionalidades</div>
          {features.map((f, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '6px 0', borderBottom: i < features.length - 1 ? '1px solid var(--color-border)' : 'none', fontSize: 13 }}>
              <span style={{ color: 'var(--color-primary)', marginTop: 1 }}>✓</span>{f}
            </div>
          ))}
        </div>
        <button disabled style={{ padding: '10px 26px', borderRadius: 9, background: 'var(--color-border)', color: 'var(--color-text-muted)', fontSize: 13, fontWeight: 600, cursor: 'not-allowed' }}>
          Próximamente — En desarrollo
        </button>
      </div>
    </div>
  )
}

export function PerishablesPage() {
  return <ModulePlaceholder icon={Leaf} title="Gestión de Perecederos" color="#2ECC71"
    description="Registra fechas de caducidad y recibe alertas antes de que tus productos venzan."
    features={['Registro de fecha de caducidad por lote','Alertas visuales de vencimiento próximo','Marcado rápido de productos en liquidación','Vista de productos por vencer en N días']}/>
}
export function CajaPage() {
  return <ModulePlaceholder icon={Wallet} title="Gastos y Caja" color="#008080"
    description="Control básico del flujo de efectivo diario con corte de caja y exportación."
    features={['Registro de gastos por categoría','Corte de caja: ingresos vs egresos','Fondo de caja inicial configurable','Exportación en PDF o CSV']}/>
}
export function UsuariosPage() {
  return <ModulePlaceholder icon={Users} title="Gestión de Usuarios" color="#8B5CF6"
    description="Crea cajeros y controla quién puede hacer qué dentro del sistema."
    features={['Sub-usuarios con contraseña individual','Roles: Administrador, Cajero, Solo lectura','Registro de quién realizó cada venta','Restricción de cancelaciones al admin']}/>
}
