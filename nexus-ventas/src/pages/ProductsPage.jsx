import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Search, X, Check, Loader, ImageOff } from 'lucide-react'
import { productsApi } from '../api/index'
import { useAuth } from '../context/AuthContext'

const CATEGORIES = ['Frutas','Verduras','Lácteos','Bebidas','Panadería','Botanas','Higiene','Abarrotes','General']
const ALL_CATS   = ['Todas', ...CATEGORIES]

const EMPTY_FORM = { name:'', code:'', price:'', unit_type:'unit', category:'General', image_url:'', is_perishable:false }

export default function ProductsPage() {
  const { isAdmin } = useAuth()
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [catFilter, setCatFilter] = useState('Todas')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)
  const [apiError, setApiError] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const data = await productsApi.list({ active_only: false })
      setProducts(data)
    } catch (e) { setApiError(e.message) }
    finally { setLoading(false) }
  }

  const filtered = products.filter(p => {
    const matchCat  = catFilter === 'Todas' || p.category === catFilter
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.code.includes(search)
    return matchCat && matchSearch
  })

  const openNew = () => { setForm(EMPTY_FORM); setEditingId(null); setErrors({}); setApiError(''); setShowForm(true) }
  const openEdit = (p) => {
    setForm({ name: p.name, code: p.code, price: String(p.price), unit_type: p.unit_type, category: p.category, image_url: p.image_url || '', is_perishable: p.is_perishable })
    setEditingId(p.id); setErrors({}); setApiError(''); setShowForm(true)
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Requerido'
    if (!form.code.trim()) e.code = 'Requerido'
    if (!form.price || isNaN(parseFloat(form.price)) || parseFloat(form.price) <= 0) e.price = 'Precio inválido'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true); setApiError('')
    try {
      const payload = {
        name: form.name.trim(), code: form.code.trim(),
        price: parseFloat(form.price), unit_type: form.unit_type,
        category: form.category,
        image_url: form.image_url.trim() || null,
        is_perishable: form.is_perishable,
      }
      if (editingId) {
        const updated = await productsApi.update(editingId, payload)
        setProducts(prev => prev.map(p => p.id === editingId ? updated : p))
      } else {
        const created = await productsApi.create(payload)
        setProducts(prev => [...prev, created])
      }
      setShowForm(false)
    } catch (e) { setApiError(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('¿Marcar este producto como inactivo?')) return
    try {
      await productsApi.remove(id)
      setProducts(prev => prev.map(p => p.id === id ? { ...p, is_active: false } : p))
    } catch (e) { alert(e.message) }
  }

  const f = (k) => (v) => setForm(prev => ({ ...prev, [k]: v }))

  return (
    <div style={{ padding: '28px 32px', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Catálogo de productos</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 3 }}>{products.filter(p=>p.is_active).length} activos · {products.length} total</p>
        </div>
        {isAdmin && (
          <button onClick={openNew} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600 }}>
            <Plus size={15}/>Nuevo producto
          </button>
        )}
      </div>

      {apiError && <div style={{ padding: '10px 14px', background: 'var(--color-error-light)', border: '1px solid #F5C6C2', borderRadius: 8, fontSize: 13, color: 'var(--color-error)', marginBottom: 14 }}>{apiError}</div>}

      {/* Filters */}
      <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px 14px', marginBottom: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative' }}>
          <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar..." style={{ padding: '7px 10px 7px 28px', border: '1.5px solid var(--color-border)', borderRadius: 7, fontSize: 13, width: 200 }}/>
        </div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {ALL_CATS.map(cat => (
            <button key={cat} onClick={() => setCatFilter(cat)} style={{ padding: '4px 11px', borderRadius: 99, border: '1.5px solid', fontSize: 11, fontWeight: 500, borderColor: catFilter === cat ? 'var(--color-secondary)' : 'var(--color-border)', background: catFilter === cat ? 'var(--color-secondary)' : 'transparent', color: catFilter === cat ? '#fff' : 'var(--color-text-muted)' }}>{cat}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        {loading
          ? <div style={{ padding: 50, textAlign: 'center', color: 'var(--color-text-muted)' }}><Loader size={22} style={{ animation: 'spin 1s linear infinite' }}/></div>
          : <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
                  {['Imagen','Código','Producto','Categoría','Tipo','Precio','Estado','Acciones'].map(h => (
                    <th key={h} style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)', opacity: p.is_active ? 1 : 0.5 }}>
                    <td style={{ padding: '10px 14px' }}>
                      {p.image_url
                        ? <img src={p.image_url} alt={p.name} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6 }} onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex' }}/>
                        : null}
                      <div style={{ width: 40, height: 40, background: 'var(--color-surface-2)', borderRadius: 6, display: p.image_url ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ImageOff size={16} style={{ color: 'var(--color-text-muted)' }}/>
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--color-secondary)' }}>#{p.code}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 500, fontSize: 13 }}>{p.name}</td>
                    <td style={{ padding: '10px 14px' }}><span style={{ background: 'var(--color-surface-2)', color: 'var(--color-text-muted)', fontSize: 11, padding: '2px 9px', borderRadius: 99 }}>{p.category}</span></td>
                    <td style={{ padding: '10px 14px' }}><span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: p.unit_type === 'weight' ? '#E0F2F1' : '#F3F0FF', color: p.unit_type === 'weight' ? 'var(--color-secondary-dark)' : '#7C3AED' }}>{p.unit_type === 'weight' ? 'Peso' : 'Unidad'}</span></td>
                    <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14, color: 'var(--color-primary-dark)' }}>{p.price_label}</td>
                    <td style={{ padding: '10px 14px' }}><span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: p.is_active ? '#EAFAF1' : 'var(--color-surface-2)', color: p.is_active ? '#27AE60' : 'var(--color-text-muted)' }}>{p.is_active ? 'Activo' : 'Inactivo'}</span></td>
                    <td style={{ padding: '10px 14px' }}>
                      {isAdmin && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => openEdit(p)} style={{ padding: '4px 9px', borderRadius: 6, border: '1px solid var(--color-border)', background: 'transparent', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, color: 'var(--color-text-muted)' }}><Pencil size={11}/>Editar</button>
                          {p.is_active && <button onClick={() => handleDelete(p.id)} style={{ padding: '4px 9px', borderRadius: 6, border: '1px solid #F5C6C2', background: '#FEF2F2', fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, color: 'var(--color-error)' }}><Trash2 size={11}/>Dar de baja</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        }
        {!loading && filtered.length === 0 && <div style={{ padding: 50, textAlign: 'center', color: 'var(--color-text-muted)' }}>Sin productos</div>}
      </div>

      {/* Modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: '26px 30px', width: 460, boxShadow: 'var(--shadow-lg)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>{editingId ? 'Editar producto' : 'Nuevo producto'}</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', color: 'var(--color-text-muted)' }}><X size={19}/></button>
            </div>

            {apiError && <div style={{ padding: '9px 12px', background: 'var(--color-error-light)', border: '1px solid #F5C6C2', borderRadius: 7, fontSize: 12, color: 'var(--color-error)', marginBottom: 14 }}>{apiError}</div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <Field label="Nombre" error={errors.name}>
                <input value={form.name} onChange={e => f('name')(e.target.value)} placeholder="ej. Manzana Roja" style={inp(errors.name)}/>
              </Field>
              <Field label="Código de barras" error={errors.code}>
                <input value={form.code} onChange={e => f('code')(e.target.value)} placeholder="ej. 001" style={inp(errors.code)}/>
              </Field>

              {/* Unit type toggle */}
              <div>
                <div style={lbl}>Tipo de venta</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[{ k:'unit', l:'Por pieza' }, { k:'weight', l:'Por peso (kg)' }].map(({ k, l }) => (
                    <button key={k} onClick={() => f('unit_type')(k)} style={{ flex: 1, padding: '8px', borderRadius: 8, fontSize: 13, fontWeight: 500, border: '1.5px solid', borderColor: form.unit_type === k ? 'var(--color-secondary)' : 'var(--color-border)', background: form.unit_type === k ? '#E0F2F1' : 'transparent', color: form.unit_type === k ? 'var(--color-secondary-dark)' : 'var(--color-text-muted)' }}>{l}</button>
                  ))}
                </div>
              </div>

              <Field label={form.unit_type === 'weight' ? 'Precio por kg (MXN)' : 'Precio unitario (MXN)'} error={errors.price}>
                <input type="number" value={form.price} onChange={e => f('price')(e.target.value)} placeholder="0.00" style={inp(errors.price)}/>
              </Field>

              <div>
                <div style={lbl}>Categoría</div>
                <select value={form.category} onChange={e => f('category')(e.target.value)} style={{ ...inp(), background: 'var(--color-surface)', width: '100%' }}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <Field label="URL de imagen (opcional)">
                <input value={form.image_url} onChange={e => f('image_url')(e.target.value)} placeholder="https://ejemplo.com/imagen.jpg" style={inp()}/>
                {form.image_url && (
                  <div style={{ marginTop: 8, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--color-border)', height: 80 }}>
                    <img src={form.image_url} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.style.opacity=0.2}/>
                  </div>
                )}
              </Field>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '10px 12px', borderRadius: 8, border: '1.5px solid', borderColor: form.is_perishable ? 'var(--color-primary)' : 'var(--color-border)', background: form.is_perishable ? '#EAFAF1' : 'transparent' }}>
                <input type="checkbox" checked={form.is_perishable} onChange={e => f('is_perishable')(e.target.checked)} style={{ display: 'none' }}/>
                <div style={{ width: 18, height: 18, borderRadius: 5, border: `2px solid ${form.is_perishable ? 'var(--color-primary)' : 'var(--color-border)'}`, background: form.is_perishable ? 'var(--color-primary)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {form.is_perishable && <Check size={11} color="#fff"/>}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>Producto perecedero</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Tiene fecha de caducidad</div>
                </div>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: '10px', borderRadius: 9, border: '1.5px solid var(--color-border)', fontSize: 13, fontWeight: 600, background: 'transparent' }}>Cancelar</button>
              <button onClick={handleSave} disabled={saving} style={{ flex: 1, padding: '10px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                {saving && <Loader size={14} style={{ animation: 'spin 1s linear infinite' }}/>}
                {editingId ? 'Guardar cambios' : 'Crear producto'}
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function Field({ label, error, children }) {
  return (
    <div>
      <div style={lbl}>{label}</div>
      {children}
      {error && <div style={{ fontSize: 11, color: 'var(--color-error)', marginTop: 3 }}>{error}</div>}
    </div>
  )
}

const lbl = { fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.5px' }
const inp = (err) => ({ width: '100%', padding: '9px 11px', border: `1.5px solid ${err ? 'var(--color-error)' : 'var(--color-border)'}`, borderRadius: 7, fontSize: 13, background: err ? 'var(--color-error-light)' : 'var(--color-surface)', boxSizing: 'border-box' })
