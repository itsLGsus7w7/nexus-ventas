import { useState, useEffect } from 'react'
import { Plus, X, Trash2, Loader, TrendingUp, TrendingDown, DollarSign } from 'lucide-react'
import { expensesApi } from '../api/index'
import ModuleGate from '../components/ModuleGate'

const CAT_LABELS = { reposicion: 'Reposición', servicios: 'Servicios', otros: 'Otros' }
const CAT_COLORS = {
  reposicion: { bg: '#EEF2FF', color: '#4F46E5' },
  servicios:  { bg: '#FEF9E7', color: '#D97706' },
  otros:      { bg: '#F3F4F6', color: '#6B7280' },
}

export default function CajaPage() {
  return (
    <ModuleGate module="gastos_caja" title="Gastos y Caja"
      description="Registra los egresos del día y consulta el corte de caja para conocer tu flujo de efectivo.">
      <CajaContent />
    </ModuleGate>
  )
}

function CajaContent() {
  const [expenses, setExpenses] = useState([])
  const [cut, setCut]           = useState(null)
  const [loading, setLoading]   = useState(true)
  const [tab, setTab]           = useState('gastos') // 'gastos' | 'corte'
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState({ amount: '', category: 'otros', description: '' })
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)
  const [apiError, setApiError] = useState('')

  useEffect(() => { load() }, [tab])

  async function load() {
    setLoading(true)
    try {
      if (tab === 'gastos') setExpenses(await expensesApi.list())
      else setCut(await expensesApi.cut())
    } catch (e) { setApiError(e.message) }
    finally { setLoading(false) }
  }

  const validate = () => {
    const e = {}
    if (!form.amount || isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) e.amount = 'Monto inválido'
    setErrors(e); return Object.keys(e).length === 0
  }

  const handleCreate = async () => {
    if (!validate()) return
    setSaving(true); setApiError('')
    try {
      const created = await expensesApi.create({ amount: parseFloat(form.amount), category: form.category, description: form.description || null })
      setExpenses(prev => [created, ...prev])
      setShowForm(false)
      setForm({ amount: '', category: 'otros', description: '' })
      // Refrescar corte si está visible
      if (tab === 'corte') await load()
    } catch (e) { setApiError(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este gasto?')) return
    try { await expensesApi.remove(id); setExpenses(prev => prev.filter(e => e.id !== id)) }
    catch (e) { alert(e.message) }
  }

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0)

  return (
    <div style={{ padding: '28px 32px', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Gastos y Caja</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 3 }}>
            {new Date().toLocaleDateString('es-MX', { weekday:'long', day:'2-digit', month:'long' })}
          </p>
        </div>
        <button onClick={() => { setShowForm(true); setApiError('') }} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 9, background: 'var(--color-error)', color: '#fff', fontSize: 13, fontWeight: 600 }}>
          <Plus size={15}/>Registrar gasto
        </button>
      </div>

      {apiError && <div style={{ padding: '9px 12px', background: 'var(--color-error-light)', borderRadius: 7, fontSize: 13, color: 'var(--color-error)', marginBottom: 14 }}>{apiError}</div>}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--color-surface-2)', padding: 4, borderRadius: 10, width: 'fit-content' }}>
        {[['gastos','Gastos del día'], ['corte','Corte de caja']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} style={{ padding: '7px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, background: tab === k ? 'var(--color-surface)' : 'transparent', color: tab === k ? 'var(--color-text)' : 'var(--color-text-muted)', boxShadow: tab === k ? 'var(--shadow-sm)' : 'none' }}>{l}</button>
        ))}
      </div>

      {loading
        ? <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}><Loader size={22} style={{ animation: 'spin 1s linear infinite' }}/></div>
        : tab === 'gastos'
          ? <GastosTab expenses={expenses} total={totalExpenses} onDelete={handleDelete} />
          : <CorteTab cut={cut} />
      }

      {/* Modal gasto */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: '24px 28px', width: 380, boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Registrar gasto</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', color: 'var(--color-text-muted)' }}><X size={18}/></button>
            </div>
            {apiError && <div style={{ padding: '8px 12px', background: 'var(--color-error-light)', borderRadius: 7, fontSize: 12, color: 'var(--color-error)', marginBottom: 12 }}>{apiError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <FField label="Monto (MXN)" error={errors.amount}>
                <input autoFocus type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" style={si(errors.amount)}/>
              </FField>
              <FField label="Categoría">
                <div style={{ display: 'flex', gap: 8 }}>
                  {Object.entries(CAT_LABELS).map(([k, l]) => (
                    <button key={k} onClick={() => setForm(f => ({ ...f, category: k }))} style={{ flex: 1, padding: '7px 4px', borderRadius: 8, fontSize: 12, fontWeight: 500, border: '1.5px solid', borderColor: form.category === k ? 'var(--color-secondary)' : 'var(--color-border)', background: form.category === k ? '#E0F2F1' : 'transparent', color: form.category === k ? 'var(--color-secondary-dark)' : 'var(--color-text-muted)' }}>{l}</button>
                  ))}
                </div>
              </FField>
              <FField label="Descripción (opcional)">
                <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="ej. Compra de verduras" style={si()}/>
              </FField>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: '10px', borderRadius: 9, border: '1.5px solid var(--color-border)', fontSize: 13, fontWeight: 600, background: 'transparent' }}>Cancelar</button>
              <button onClick={handleCreate} disabled={saving} style={{ flex: 1, padding: '10px', borderRadius: 9, background: 'var(--color-error)', color: '#fff', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                {saving && <Loader size={14} style={{ animation: 'spin 1s linear infinite' }}/>}Guardar
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function GastosTab({ expenses, total, onDelete }) {
  if (!expenses.length) return <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)', background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)' }}>No hay gastos registrados hoy</div>
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 18, color: 'var(--color-error)' }}>
          Total egresos: ${total.toFixed(2)}
        </div>
      </div>
      <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
              {['Hora','Categoría','Descripción','Monto',''].map(h => (
                <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {expenses.map(e => {
              const cs = CAT_COLORS[e.category] || CAT_COLORS.otros
              return (
                <tr key={e.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '11px 16px', fontSize: 12, color: 'var(--color-text-muted)' }}>
                    {new Date(e.created_at).toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' })}
                  </td>
                  <td style={{ padding: '11px 16px' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 99, background: cs.bg, color: cs.color }}>{CAT_LABELS[e.category]}</span>
                  </td>
                  <td style={{ padding: '11px 16px', fontSize: 13, color: 'var(--color-text-muted)' }}>{e.description || '—'}</td>
                  <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14, color: 'var(--color-error)' }}>-${e.amount.toFixed(2)}</td>
                  <td style={{ padding: '11px 16px' }}>
                    <button onClick={() => onDelete(e.id)} style={{ background: 'none', padding: 4, color: 'var(--color-text-muted)' }}><Trash2 size={13}/></button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CorteTab({ cut }) {
  if (!cut) return <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}>Sin datos</div>
  const isPositive = cut.net >= 0
  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 20 }}>
        <KpiCard icon={<TrendingUp size={18}/>} label="Ventas" value={`$${cut.sales_total.toFixed(2)}`} color="var(--color-primary)" bg="#EAFAF1"/>
        <KpiCard icon={<TrendingDown size={18}/>} label="Egresos" value={`$${cut.expenses_total.toFixed(2)}`} color="var(--color-error)" bg="#FEF2F2"/>
        <KpiCard icon={<DollarSign size={18}/>} label="Neto" value={`$${cut.net.toFixed(2)}`} color={isPositive ? 'var(--color-primary-dark)' : 'var(--color-error)'} bg={isPositive ? '#EAFAF1' : '#FEF2F2'}/>
      </div>

      <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '20px 24px' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Desglose</div>
        <Row label="Ventas en efectivo" value={`$${cut.cash_sales.toFixed(2)}`} color="var(--color-primary-dark)"/>
        <Row label="Ventas con tarjeta" value={`$${cut.card_sales.toFixed(2)}`} color="#5B6CF0"/>
        <Row label="Total transacciones" value={cut.sales_count} />
        <div style={{ borderTop: '1px dashed var(--color-border)', margin: '12px 0' }}/>
        {Object.entries(cut.expense_breakdown).map(([cat, amt]) => (
          <Row key={cat} label={`Egresos — ${CAT_LABELS[cat] || cat}`} value={`-$${amt.toFixed(2)}`} color="var(--color-error)"/>
        ))}
        <Row label="Total egresos" value={`-$${cut.expenses_total.toFixed(2)}`} color="var(--color-error)"/>
        <div style={{ borderTop: '2px solid var(--color-border)', margin: '12px 0' }}/>
        <Row label="NETO DEL DÍA" value={`$${cut.net.toFixed(2)}`} color={isPositive ? 'var(--color-primary-dark)' : 'var(--color-error)'} bold/>
      </div>
    </div>
  )
}

function Row({ label, value, color, bold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: bold ? 15 : 13, fontWeight: bold ? 700 : 400 }}>
      <span style={{ color: 'var(--color-text-muted)' }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: bold ? 700 : 600, color: color || 'var(--color-text)' }}>{value}</span>
    </div>
  )
}

function KpiCard({ icon, label, value, color, bg }) {
  return (
    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 36, height: 36, background: bg, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{value}</div>
      </div>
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
