import { useEffect, useState, useCallback } from 'react'
import { ShoppingCart, TrendingUp, Package, RefreshCw, Loader } from 'lucide-react'
import { salesApi } from '../api/index'
import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setSummary(await salesApi.today()) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  // Cargar al montar y cada vez que el componente recibe foco (vuelves del POS)
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const onFocus = () => load()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [load])

  if (loading && !summary) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)' }}>
      <Loader size={26} style={{ animation: 'spin 1s linear infinite' }}/>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
  if (error) return (
    <div style={{ padding: 32 }}>
      <div style={{ padding: '12px 16px', background: 'var(--color-error-light)', border: '1px solid #F5C6C2', borderRadius: 10, color: 'var(--color-error)', fontSize: 14 }}>
        Error al cargar: {error} — <button onClick={load} style={{ background: 'none', color: 'var(--color-error)', fontWeight: 700, textDecoration: 'underline' }}>Reintentar</button>
      </div>
    </div>
  )

  const { total_sales, total_transactions, cash_total, card_total, cancelled_count, sales } = summary || {}

  return (
    <div style={{ padding: '28px 32px', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Resumen del día</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 3 }}>
            {new Date().toLocaleDateString('es-MX', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
            {user && <span style={{ marginLeft: 10, color: 'var(--color-primary)', fontWeight: 500 }}>· {user.tenantName}</span>}
          </p>
        </div>
        <button onClick={load} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1.5px solid var(--color-border)', background: 'var(--color-surface)', fontSize: 13, fontWeight: 500, color: 'var(--color-text-muted)', cursor: loading ? 'not-allowed' : 'pointer' }}>
          <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}/>
          Actualizar
        </button>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        <KpiCard icon={<TrendingUp size={18}/>}    label="Ventas totales"   value={`$${(total_sales||0).toFixed(2)}`}    color="var(--color-primary)"   bg="#EAFAF1"/>
        <KpiCard icon={<ShoppingCart size={18}/>}  label="Transacciones"   value={total_transactions||0}                  color="var(--color-secondary)" bg="#E0F2F1"/>
        <KpiCard icon={<Package size={18}/>}       label="Efectivo"        value={`$${(cash_total||0).toFixed(2)}`}       color="#8B5CF6"                bg="#F3F0FF"/>
        <KpiCard icon={<Package size={18}/>}       label="Tarjeta"         value={`$${(card_total||0).toFixed(2)}`}       color="#F39C12"                bg="#FEF9E7"/>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 14, fontWeight: 600 }}>Ventas de hoy</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <Badge color="#27AE60" bg="#EAFAF1">{total_transactions||0} ventas</Badge>
            {cancelled_count > 0 && <Badge color="var(--color-error)" bg="var(--color-error-light)">{cancelled_count} canceladas</Badge>}
          </div>
        </div>
        {!sales?.length
          ? <div style={{ padding: '50px 20px', textAlign: 'center', color: 'var(--color-text-muted)' }}>No hay ventas registradas hoy — ve al Punto de Venta para registrar la primera</div>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-surface-2)' }}>
                  {['Folio','Hora','Artículos','Cajero','Método','Total','Estado'].map(h => (
                    <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sales.map(sale => (
                  <tr key={sale.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '10px 16px', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--color-secondary)' }}>{sale.folio}</td>
                    <td style={{ padding: '10px 16px', fontSize: 13, color: 'var(--color-text-muted)' }}>
                      {new Date(sale.created_at).toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' })}
                    </td>
                    <td style={{ padding: '10px 16px', fontSize: 13 }}>{sale.item_count} art.</td>
                    <td style={{ padding: '10px 16px', fontSize: 13, color: 'var(--color-text-muted)' }}>{sale.cashier_username}</td>
                    <td style={{ padding: '10px 16px' }}>
                      <Badge color={sale.payment_method === 'efectivo' ? '#27AE60' : '#5B6CF0'} bg={sale.payment_method === 'efectivo' ? '#EAF7F0' : '#EEF2FF'}>{sale.payment_method}</Badge>
                    </td>
                    <td style={{ padding: '10px 16px', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14, color: sale.is_cancelled ? 'var(--color-text-muted)' : 'var(--color-primary-dark)' }}>
                      ${sale.total.toFixed(2)}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      {sale.is_cancelled
                        ? <Badge color="var(--color-error)" bg="var(--color-error-light)">cancelada</Badge>
                        : <Badge color="#27AE60" bg="#EAFAF1">completada</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function KpiCard({ icon, label, value, color, bg }) {
  return (
    <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 40, height: 40, background: bg, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 3 }}>{label}</div>
        <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-mono)', letterSpacing: '-0.5px' }}>{value}</div>
      </div>
    </div>
  )
}

function Badge({ children, color, bg }) {
  return <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: bg, color }}>{children}</span>
}
