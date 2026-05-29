import { useState, useEffect } from 'react'
import { Plus, X, Loader, AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react'
import { inventoryApi, productsApi } from '../api/index'
import ModuleGate from '../components/ModuleGate'

export default function InventarioPage() {
  return (
    <ModuleGate module="inventario" title="Inventario"
      description="Controla el stock de tus productos, registra entradas de mercancía y recibe alertas de stock mínimo.">
      <InventoryContent />
    </ModuleGate>
  )
}

function InventoryContent() {
  const [stock, setStock]       = useState([])
  const [entries, setEntries]   = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [tab, setTab]           = useState('stock')  // 'stock' | 'entries'
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState({ product_id: '', quantity: '', entry_type: 'restock', note: '' })
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)
  const [apiError, setApiError] = useState('')

  useEffect(() => { load() }, [tab])

  async function load() {
    setLoading(true)
    try {
      if (tab === 'stock') {
        const [s, p] = await Promise.all([inventoryApi.stock(), productsApi.list({ active_only: true })])
        setStock(s); setProducts(p)
      } else {
        const [e, p] = await Promise.all([inventoryApi.entries(), productsApi.list({ active_only: true })])
        setEntries(e); setProducts(p)
      }
    } catch (e) { setApiError(e.message) }
    finally { setLoading(false) }
  }

  const validate = () => {
    const e = {}
    if (!form.product_id) e.product_id = 'Selecciona un producto'
    if (!form.quantity || isNaN(parseFloat(form.quantity))) e.quantity = 'Cantidad inválida'
    setErrors(e); return Object.keys(e).length === 0
  }

  const handleAddEntry = async () => {
    if (!validate()) return
    setSaving(true); setApiError('')
    try {
      await inventoryApi.addEntry({
        product_id: parseInt(form.product_id),
        quantity: parseFloat(form.quantity),
        entry_type: form.entry_type,
        note: form.note || null,
      })
      setShowForm(false)
      setForm({ product_id: '', quantity: '', entry_type: 'restock', note: '' })
      await load()
    } catch (e) { setApiError(e.message) }
    finally { setSaving(false) }
  }

  const lowStock = stock.filter(s => s.is_low)

  return (
    <div style={{ padding: '28px 32px', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Inventario</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 3 }}>{stock.length} productos con movimientos</p>
        </div>
        <button onClick={() => { setShowForm(true); setApiError('') }} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600 }}>
          <Plus size={15}/>Registrar entrada
        </button>
      </div>

      {lowStock.length > 0 && (
        <div style={{ background: '#FEF9E7', border: '1px solid #FDE68A', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={16} color="#F39C12"/>
          <span style={{ fontSize: 13, fontWeight: 500, color: '#92400E' }}>
            {lowStock.length} producto{lowStock.length > 1 ? 's' : ''} con stock bajo: {lowStock.map(s => s.product_name).join(', ')}
          </span>
        </div>
      )}

      {apiError && <div style={{ padding: '9px 12px', background: 'var(--color-error-light)', borderRadius: 7, fontSize: 13, color: 'var(--color-error)', marginBottom: 14 }}>{apiError}</div>}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: 'var(--color-surface-2)', padding: 4, borderRadius: 10, width: 'fit-content' }}>
        {[['stock', 'Stock actual'], ['entries', 'Movimientos']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} style={{ padding: '7px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, background: tab === k ? 'var(--color-surface)' : 'transparent', color: tab === k ? 'var(--color-text)' : 'var(--color-text-muted)', boxShadow: tab === k ? 'var(--shadow-sm)' : 'none' }}>{l}</button>
        ))}
      </div>

      {loading
        ? <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}><Loader size={22} style={{ animation: 'spin 1s linear infinite' }}/></div>
        : tab === 'stock'
          ? <StockTable data={stock} />
          : <EntriesTable data={entries} />
      }

      {/* Modal entrada */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: '24px 28px', width: 400, boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Registrar movimiento</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', color: 'var(--color-text-muted)' }}><X size={18}/></button>
            </div>
            {apiError && <div style={{ padding: '8px 12px', background: 'var(--color-error-light)', borderRadius: 7, fontSize: 12, color: 'var(--color-error)', marginBottom: 12 }}>{apiError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <FField label="Tipo" >
                <div style={{ display: 'flex', gap: 8 }}>
                  {[['restock','Entrada de mercancía'], ['adjustment','Ajuste manual']].map(([k, l]) => (
                    <button key={k} onClick={() => setForm(f => ({ ...f, entry_type: k }))} style={{ flex: 1, padding: '8px', borderRadius: 8, fontSize: 12, fontWeight: 500, border: '1.5px solid', borderColor: form.entry_type === k ? 'var(--color-secondary)' : 'var(--color-border)', background: form.entry_type === k ? '#E0F2F1' : 'transparent', color: form.entry_type === k ? 'var(--color-secondary-dark)' : 'var(--color-text-muted)' }}>{l}</button>
                  ))}
                </div>
              </FField>
              <FField label="Producto" error={errors.product_id}>
                <select value={form.product_id} onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))} style={si(errors.product_id)}>
                  <option value="">— Selecciona —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
                </select>
              </FField>
              <FField label={form.entry_type === 'adjustment' ? 'Cantidad (+entrada / -salida)' : 'Cantidad a ingresar'} error={errors.quantity}>
                <input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} placeholder={form.entry_type === 'adjustment' ? 'ej. -5 o +20' : 'ej. 50'} style={si(errors.quantity)}/>
              </FField>
              <FField label="Nota (opcional)">
                <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="ej. Compra proveedor Mercado" style={si()}/>
              </FField>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: '10px', borderRadius: 9, border: '1.5px solid var(--color-border)', fontSize: 13, fontWeight: 600, background: 'transparent' }}>Cancelar</button>
              <button onClick={handleAddEntry} disabled={saving} style={{ flex: 1, padding: '10px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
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

function StockTable({ data }) {
  if (!data.length) return <Empty text="Sin movimientos de stock registrados" />
  return (
    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
            {['Código','Producto','Tipo','Stock actual','Estado'].map(h => (
              <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(item => (
            <tr key={item.product_id} style={{ borderBottom: '1px solid var(--color-border)' }}>
              <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--color-secondary)' }}>#{item.product_code}</td>
              <td style={{ padding: '11px 16px', fontWeight: 500, fontSize: 13 }}>{item.product_name}</td>
              <td style={{ padding: '11px 16px', fontSize: 12, color: 'var(--color-text-muted)' }}>{item.unit_type === 'weight' ? 'Peso (kg)' : 'Unidades'}</td>
              <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 15, color: item.is_low ? 'var(--color-error)' : 'var(--color-primary-dark)' }}>
                {item.current_stock}
              </td>
              <td style={{ padding: '11px 16px' }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 9px', borderRadius: 99, background: item.is_low ? '#FEF2F2' : '#EAFAF1', color: item.is_low ? 'var(--color-error)' : '#27AE60' }}>
                  {item.is_low ? '⚠ Stock bajo' : 'OK'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function EntriesTable({ data }) {
  if (!data.length) return <Empty text="Sin movimientos registrados" />
  return (
    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
            {['Fecha','Producto','Tipo','Cantidad','Nota'].map(h => (
              <th key={h} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(e => (
            <tr key={e.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
              <td style={{ padding: '10px 16px', fontSize: 12, color: 'var(--color-text-muted)' }}>
                {new Date(e.created_at).toLocaleString('es-MX', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
              </td>
              <td style={{ padding: '10px 16px', fontWeight: 500, fontSize: 13 }}>{e.product_name}</td>
              <td style={{ padding: '10px 16px' }}>
                <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: e.entry_type === 'sale' ? '#FEF2F2' : '#EAFAF1', color: e.entry_type === 'sale' ? '#DC2626' : '#27AE60' }}>
                  {e.entry_type === 'restock' ? 'Entrada' : e.entry_type === 'sale' ? 'Venta' : 'Ajuste'}
                </span>
              </td>
              <td style={{ padding: '10px 16px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: e.quantity > 0 ? 'var(--color-primary-dark)' : 'var(--color-error)' }}>
                {e.quantity > 0 ? '+' : ''}{e.quantity}
              </td>
              <td style={{ padding: '10px 16px', fontSize: 13, color: 'var(--color-text-muted)' }}>{e.note || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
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

function Empty({ text }) {
  return <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)', background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)' }}>{text}</div>
}

const si = (err) => ({ width: '100%', padding: '9px 11px', border: `1.5px solid ${err ? 'var(--color-error)' : 'var(--color-border)'}`, borderRadius: 7, fontSize: 13, boxSizing: 'border-box', background: 'var(--color-surface)' })
