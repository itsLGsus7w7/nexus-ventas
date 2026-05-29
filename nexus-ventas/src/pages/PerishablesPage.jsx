import { useState, useEffect } from 'react'
import { Plus, X, Trash2, Loader, AlertTriangle, Tag } from 'lucide-react'
import { perishablesApi, productsApi } from '../api/index'
import ModuleGate from '../components/ModuleGate'

export default function PerishablesPage() {
  return (
    <ModuleGate module="perecederos" title="Gestión de Perecederos"
      description="Registra lotes con fecha de caducidad y recibe alertas antes de que tus productos venzan.">
      <PerishablesContent />
    </ModuleGate>
  )
}

const STATUS_STYLE = {
  vencido: { bg: '#FEF2F2', color: '#DC2626', label: 'Vencido' },
  critico: { bg: '#FEF2F2', color: '#E74C3C', label: 'Vence hoy' },
  urgente: { bg: '#FEF9E7', color: '#F39C12', label: 'Urgente' },
  pronto:  { bg: '#FFFBEB', color: '#D97706', label: 'Pronto' },
  ok:      { bg: '#EAFAF1', color: '#27AE60', label: 'OK' },
}

function PerishablesContent() {
  const [batches, setBatches]   = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [daysFilter, setDaysFilter] = useState(30)
  const [form, setForm]         = useState({ product_id: '', batch_name: '', expiry_date: '', quantity: '' })
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)
  const [apiError, setApiError] = useState('')

  useEffect(() => { load() }, [daysFilter])

  async function load() {
    setLoading(true)
    try {
      const [b, p] = await Promise.all([
        perishablesApi.list({ days_ahead: daysFilter, include_expired: true }),
        productsApi.list({ active_only: true }),
      ])
      setBatches(b)
      setProducts(p.filter(p => p.is_perishable))
    } catch (e) { setApiError(e.message) }
    finally { setLoading(false) }
  }

  const validate = () => {
    const e = {}
    if (!form.product_id) e.product_id = 'Selecciona un producto'
    if (!form.expiry_date) e.expiry_date = 'Requerido'
    if (!form.quantity || parseFloat(form.quantity) < 0) e.quantity = 'Cantidad inválida'
    setErrors(e); return Object.keys(e).length === 0
  }

  const handleCreate = async () => {
    if (!validate()) return
    setSaving(true); setApiError('')
    try {
      await perishablesApi.create({
        product_id: parseInt(form.product_id),
        batch_name: form.batch_name || `Lote ${form.expiry_date}`,
        expiry_date: form.expiry_date,
        quantity: parseFloat(form.quantity),
      })
      await load()
      setShowForm(false)
      setForm({ product_id: '', batch_name: '', expiry_date: '', quantity: '' })
    } catch (e) { setApiError(e.message) }
    finally { setSaving(false) }
  }

  const toggleLiquidation = async (batch) => {
    try {
      await perishablesApi.update(batch.id, {
        is_liquidation: !batch.is_liquidation,
        discount_pct: batch.is_liquidation ? 0 : 20,
      })
      await load()
    } catch (e) { alert(e.message) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este lote?')) return
    try { await perishablesApi.remove(id); setBatches(prev => prev.filter(b => b.id !== id)) }
    catch (e) { alert(e.message) }
  }

  const alerts = batches.filter(b => ['critico','urgente','vencido'].includes(b.status))

  return (
    <div style={{ padding: '28px 32px', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Perecederos</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 3 }}>{batches.length} lotes registrados</p>
        </div>
        <button onClick={() => { setShowForm(true); setApiError('') }} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600 }}>
          <Plus size={15}/>Registrar lote
        </button>
      </div>

      {/* Alertas */}
      {alerts.length > 0 && (
        <div style={{ background: '#FEF9E7', border: '1px solid #FDE68A', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={18} color="#F39C12" style={{ flexShrink: 0 }}/>
          <span style={{ fontSize: 13, fontWeight: 500, color: '#92400E' }}>
            {alerts.length} lote{alerts.length > 1 ? 's' : ''} requieren atención inmediata
          </span>
        </div>
      )}

      {apiError && <div style={{ padding: '9px 12px', background: 'var(--color-error-light)', borderRadius: 7, fontSize: 13, color: 'var(--color-error)', marginBottom: 14 }}>{apiError}</div>}

      {/* Filtro días */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[7, 15, 30, 60].map(d => (
          <button key={d} onClick={() => setDaysFilter(d)} style={{ padding: '5px 14px', borderRadius: 99, border: '1.5px solid', fontSize: 12, fontWeight: 500, borderColor: daysFilter === d ? 'var(--color-secondary)' : 'var(--color-border)', background: daysFilter === d ? 'var(--color-secondary)' : 'transparent', color: daysFilter === d ? '#fff' : 'var(--color-text-muted)' }}>
            {d} días
          </button>
        ))}
      </div>

      {loading
        ? <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}><Loader size={22} style={{ animation: 'spin 1s linear infinite' }}/></div>
        : batches.length === 0
          ? <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}>No hay lotes en este rango</div>
          : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
              {batches.map(b => {
                const st = STATUS_STYLE[b.status] || STATUS_STYLE.ok
                return (
                  <div key={b.id} style={{ background: 'var(--color-surface)', border: `1px solid ${b.status !== 'ok' ? st.color + '40' : 'var(--color-border)'}`, borderRadius: 'var(--radius-lg)', padding: '16px 18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{b.product_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>{b.batch_name}</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: st.bg, color: st.color }}>{st.label}</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12, marginBottom: 12 }}>
                      <div style={{ color: 'var(--color-text-muted)' }}>Vence</div>
                      <div style={{ fontWeight: 500 }}>{new Date(b.expiry_date + 'T12:00:00').toLocaleDateString('es-MX')}</div>
                      <div style={{ color: 'var(--color-text-muted)' }}>Días restantes</div>
                      <div style={{ fontWeight: 700, color: st.color }}>{b.days_until_expiry < 0 ? 'Vencido' : b.days_until_expiry}</div>
                      <div style={{ color: 'var(--color-text-muted)' }}>Cantidad</div>
                      <div style={{ fontWeight: 500 }}>{b.quantity}</div>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => toggleLiquidation(b)} style={{ flex: 1, padding: '7px', borderRadius: 8, border: '1.5px solid', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                        borderColor: b.is_liquidation ? '#F59E0B' : 'var(--color-border)',
                        background: b.is_liquidation ? '#FEF9E7' : 'transparent',
                        color: b.is_liquidation ? '#D97706' : 'var(--color-text-muted)',
                      }}>
                        <Tag size={12}/>
                        {b.is_liquidation ? `Liquidación ${b.discount_pct}%` : 'Marcar liquidación'}
                      </button>
                      <button onClick={() => handleDelete(b.id)} style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #F5C6C2', background: '#FEF2F2', color: 'var(--color-error)' }}>
                        <Trash2 size={13}/>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
      }

      {/* Modal nuevo lote */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: '24px 28px', width: 400, boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Registrar lote</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', color: 'var(--color-text-muted)' }}><X size={18}/></button>
            </div>
            {apiError && <div style={{ padding: '8px 12px', background: 'var(--color-error-light)', borderRadius: 7, fontSize: 12, color: 'var(--color-error)', marginBottom: 12 }}>{apiError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <FField label="Producto" error={errors.product_id}>
                <select value={form.product_id} onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))} style={si(errors.product_id)}>
                  <option value="">— Selecciona —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                {products.length === 0 && <div style={{ fontSize: 11, color: 'var(--color-warning)', marginTop: 3 }}>No hay productos marcados como perecederos</div>}
              </FField>
              <FField label="Nombre del lote (opcional)">
                <input value={form.batch_name} onChange={e => setForm(f => ({ ...f, batch_name: e.target.value }))} placeholder={`Lote ${new Date().toLocaleDateString('es-MX')}`} style={si()}/>
              </FField>
              <FField label="Fecha de caducidad" error={errors.expiry_date}>
                <input type="date" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} style={si(errors.expiry_date)}/>
              </FField>
              <FField label="Cantidad" error={errors.quantity}>
                <input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} placeholder="0" style={si(errors.quantity)}/>
              </FField>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: '10px', borderRadius: 9, border: '1.5px solid var(--color-border)', fontSize: 13, fontWeight: 600, background: 'transparent' }}>Cancelar</button>
              <button onClick={handleCreate} disabled={saving} style={{ flex: 1, padding: '10px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                {saving && <Loader size={14} style={{ animation: 'spin 1s linear infinite' }}/>}
                Registrar
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function FField({ label, error, children }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
      {children}
      {error && <div style={{ fontSize: 11, color: 'var(--color-error)', marginTop: 3 }}>{error}</div>}
    </div>
  )
}
const si = (err) => ({ width: '100%', padding: '9px 11px', border: `1.5px solid ${err ? 'var(--color-error)' : 'var(--color-border)'}`, borderRadius: 7, fontSize: 13, boxSizing: 'border-box', background: 'var(--color-surface)' })
