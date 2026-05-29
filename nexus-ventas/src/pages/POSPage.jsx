import { useState, useEffect, useRef } from 'react'
import { Search, Plus, Minus, Trash2, CreditCard, Banknote, CheckCircle, Scale, X, Loader } from 'lucide-react'
import { productsApi, salesApi } from '../api/index'

const CATEGORIES = ['Todas', 'Frutas', 'Verduras', 'Lácteos', 'Bebidas', 'Panadería', 'Botanas', 'Higiene', 'Abarrotes', 'General']

export default function POSPage() {
  const [products, setProducts]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [activeCategory, setActiveCategory] = useState('Todas')
  const [cart, setCart]             = useState([])
  const [paidAmount, setPaidAmount] = useState('')
  const [payMethod, setPayMethod]   = useState('efectivo')
  const [showSuccess, setShowSuccess] = useState(false)
  const [lastSale, setLastSale]     = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState('')
  // Modal de peso
  const [weightModal, setWeightModal] = useState(null) // { product }
  const [weightInput, setWeightInput] = useState('')
  const [weightMode, setWeightMode]   = useState('weight') // 'weight' | 'price'
  const searchRef = useRef(null)

  useEffect(() => { loadProducts() }, [])

  async function loadProducts() {
    try {
      const data = await productsApi.list({ active_only: true })
      setProducts(data)
    } catch (e) {
      setError('Error al cargar productos: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  // Filtra por búsqueda y categoría en el frontend (ya cargados)
  const filtered = products.filter(p => {
    const matchCat = activeCategory === 'Todas' || p.category === activeCategory
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.code.includes(search)
    return matchCat && matchSearch
  })

  // Agrega al carrito — si es por peso abre modal
  const handleProductClick = (product) => {
    if (product.unit_type === 'weight') {
      setWeightModal(product)
      setWeightInput('')
      setWeightMode('weight')
    } else {
      addUnitToCart(product)
    }
  }

  const addUnitToCart = (product) => {
    setCart(prev => {
      const exists = prev.find(i => i.id === product.id)
      if (exists) return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1, subtotal: (i.qty + 1) * i.unitPrice } : i)
      return [...prev, { id: product.id, name: product.name, unitPrice: product.price, unit_type: 'unit', qty: 1, weight: null, subtotal: product.price, imageUrl: product.image_url }]
    })
  }

  const confirmWeightAdd = () => {
    const val = parseFloat(weightInput)
    if (!val || val <= 0) return
    const product = weightModal
    let kg, subtotal
    if (weightMode === 'price') {
      subtotal = val
      kg = parseFloat((val / product.price).toFixed(4))
    } else {
      kg = val
      subtotal = parseFloat((val * product.price).toFixed(2))
    }
    setCart(prev => [...prev, {
      id: product.id, name: product.name, unitPrice: product.price,
      unit_type: 'weight', qty: null, weight: kg, subtotal,
      imageUrl: product.image_url,
      _inputValue: val, _inputMode: weightMode,
    }])
    setWeightModal(null)
  }

  const removeItem  = (idx) => setCart(prev => prev.filter((_, i) => i !== idx))
  const updateQty   = (idx, delta) => {
    setCart(prev => prev.map((item, i) => {
      if (i !== idx) return item
      const newQty = (item.qty || 1) + delta
      if (newQty <= 0) return null
      return { ...item, qty: newQty, subtotal: parseFloat((newQty * item.unitPrice).toFixed(2)) }
    }).filter(Boolean))
  }

  const total  = parseFloat(cart.reduce((s, i) => s + i.subtotal, 0).toFixed(2))
  const paid   = parseFloat(paidAmount) || 0
  const change = parseFloat((paid - total).toFixed(2))

  const handlePay = async () => {
    if (cart.length === 0) return
    if (payMethod === 'efectivo' && paid < total) return
    setSubmitting(true)
    setError('')
    try {
      const items = cart.map(i => ({
        product_id:  i.id,
        input_value: i.unit_type === 'weight' ? (i._inputValue ?? i.weight) : i.qty,
        input_mode:  i.unit_type === 'weight' ? (i._inputMode ?? 'weight') : 'qty',
      }))
      const sale = await salesApi.create({ items, payment_method: payMethod, paid_amount: paid })
      setLastSale(sale)
      setShowSuccess(true)
    } catch (e) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleNewSale = () => {
    setCart([]); setPaidAmount(''); setPayMethod('efectivo')
    setShowSuccess(false); setLastSale(null)
    searchRef.current?.focus()
  }

  const quickAmounts = [20, 50, 100, 200, 500].filter(a => a >= total && total > 0)

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', position: 'relative' }}>

      {/* ── Left: Products ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--color-border)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input
              ref={searchRef} autoFocus
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Buscar por nombre o código..."
              style={{ width: '100%', padding: '9px 12px 9px 34px', border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius-md)', fontSize: 14, boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10, overflowX: 'auto', paddingBottom: 2 }}>
            {CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setActiveCategory(cat)} style={{
                padding: '4px 11px', borderRadius: 99, border: '1.5px solid', fontSize: 12, fontWeight: 500, flexShrink: 0,
                borderColor: activeCategory === cat ? 'var(--color-secondary)' : 'var(--color-border)',
                background: activeCategory === cat ? 'var(--color-secondary)' : 'transparent',
                color: activeCategory === cat ? '#fff' : 'var(--color-text-muted)',
              }}>{cat}</button>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 10, alignContent: 'start' }}>
          {loading
            ? <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}><Loader size={24} style={{ animation: 'spin 1s linear infinite' }}/></div>
            : filtered.length === 0
              ? <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}>Sin resultados</div>
              : filtered.map(p => <ProductCard key={p.id} product={p} onClick={handleProductClick}/>)
          }
        </div>
      </div>

      {/* ── Right: Cart ── */}
      <div style={{ width: 330, display: 'flex', flexDirection: 'column', background: 'var(--color-surface)' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700 }}>Carrito</h2>
          {cart.length > 0 && <button onClick={() => setCart([])} style={{ fontSize: 12, color: 'var(--color-error)', background: 'none' }}>Vaciar</button>}
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '0 8px' }}>
          {cart.length === 0
            ? <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--color-text-muted)', gap: 10 }}>
                <div style={{ fontSize: 34 }}>🛒</div>
                <div style={{ fontSize: 13 }}>Agrega productos</div>
              </div>
            : <div style={{ padding: '6px 4px' }}>
                {cart.map((item, idx) => <CartItem key={idx} item={item} onUpdateQty={(d) => updateQty(idx, d)} onRemove={() => removeItem(idx)} />)}
              </div>
          }
        </div>

        <div style={{ borderTop: '1px solid var(--color-border)', padding: '14px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Total</span>
            <span style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>${total.toFixed(2)}</span>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            {[{ k: 'efectivo', icon: <Banknote size={13}/> }, { k: 'tarjeta', icon: <CreditCard size={13}/> }].map(({ k, icon }) => (
              <button key={k} onClick={() => setPayMethod(k)} style={{
                flex: 1, padding: '7px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, border: '1.5px solid',
                borderColor: payMethod === k ? 'var(--color-secondary)' : 'var(--color-border)',
                background: payMethod === k ? '#E0F2F1' : 'transparent',
                color: payMethod === k ? 'var(--color-secondary-dark)' : 'var(--color-text-muted)',
              }}>{icon}{k}</button>
            ))}
          </div>

          {payMethod === 'efectivo' && (
            <>
              <label style={{ fontSize: 11, color: 'var(--color-text-muted)', display: 'block', marginBottom: 5 }}>Monto recibido</label>
              <input type="number" value={paidAmount} onChange={e => setPaidAmount(e.target.value)} placeholder="$0.00"
                style={{ width: '100%', padding: '9px 12px', border: '1.5px solid var(--color-border)', borderRadius: 8, fontSize: 16, fontFamily: 'var(--font-mono)', fontWeight: 700, textAlign: 'right', marginBottom: 8, boxSizing: 'border-box' }} />
              {quickAmounts.length > 0 && (
                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  {quickAmounts.slice(0,4).map(a => (
                    <button key={a} onClick={() => setPaidAmount(String(a))} style={{ flex: 1, padding: '5px 4px', borderRadius: 6, border: '1px solid var(--color-border)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-mono)', background: 'var(--color-surface-2)' }}>${a}</button>
                  ))}
                </div>
              )}
              {paid > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', borderRadius: 8, marginBottom: 10, background: change >= 0 ? '#EAFAF1' : '#FDECEA', border: `1px solid ${change >= 0 ? 'var(--color-primary-light)' : '#F5C6C2'}` }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: change >= 0 ? '#27AE60' : 'var(--color-error)' }}>{change >= 0 ? '✓ Cambio' : '⚠ Falta'}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 15, color: change >= 0 ? '#27AE60' : 'var(--color-error)' }}>${Math.abs(change).toFixed(2)}</span>
                </div>
              )}
            </>
          )}

          {error && <div style={{ fontSize: 12, color: 'var(--color-error)', marginBottom: 8, padding: '7px 10px', background: 'var(--color-error-light)', borderRadius: 7 }}>{error}</div>}

          <button onClick={handlePay} disabled={cart.length === 0 || (payMethod === 'efectivo' && paid < total) || submitting}
            style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              background: cart.length === 0 || (payMethod === 'efectivo' && paid < total) ? 'var(--color-border)' : 'var(--color-primary)',
              color: cart.length === 0 || (payMethod === 'efectivo' && paid < total) ? 'var(--color-text-muted)' : '#fff' }}>
            {submitting && <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} />}
            Cobrar ${total.toFixed(2)}
          </button>
        </div>
      </div>

      {/* ── Weight Modal ── */}
      {weightModal && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 40 }}>
          <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: '28px 32px', width: 340, boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Scale size={18} color="var(--color-secondary)" />
                <h3 style={{ fontSize: 15, fontWeight: 700 }}>{weightModal.name}</h3>
              </div>
              <button onClick={() => setWeightModal(null)} style={{ background: 'none', color: 'var(--color-text-muted)' }}><X size={18}/></button>
            </div>
            <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 14 }}>
              Precio: <strong style={{ color: 'var(--color-primary-dark)', fontFamily: 'var(--font-mono)' }}>${weightModal.price.toFixed(2)}/kg</strong>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {[{ k: 'weight', label: 'Ingresar kg' }, { k: 'price', label: 'Ingresar $' }].map(({ k, label }) => (
                <button key={k} onClick={() => { setWeightMode(k); setWeightInput('') }} style={{
                  flex: 1, padding: '8px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  border: '1.5px solid', borderColor: weightMode === k ? 'var(--color-secondary)' : 'var(--color-border)',
                  background: weightMode === k ? '#E0F2F1' : 'transparent',
                  color: weightMode === k ? 'var(--color-secondary-dark)' : 'var(--color-text-muted)',
                }}>{label}</button>
              ))}
            </div>

            <input autoFocus type="number" value={weightInput} onChange={e => setWeightInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && confirmWeightAdd()}
              placeholder={weightMode === 'weight' ? 'Ej. 0.500 (kg)' : 'Ej. 35.00 (pesos)'}
              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid var(--color-border)', borderRadius: 8, fontSize: 15, fontFamily: 'var(--font-mono)', marginBottom: 12, boxSizing: 'border-box' }} />

            {weightInput && parseFloat(weightInput) > 0 && (
              <div style={{ padding: '10px 14px', background: '#EAFAF1', borderRadius: 8, marginBottom: 14, display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: '#27AE60' }}>{weightMode === 'weight' ? `${weightInput} kg` : `${(parseFloat(weightInput)/weightModal.price).toFixed(3)} kg`}</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-primary-dark)' }}>
                  ${weightMode === 'weight' ? (parseFloat(weightInput) * weightModal.price).toFixed(2) : parseFloat(weightInput).toFixed(2)}
                </strong>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setWeightModal(null)} style={{ flex: 1, padding: '10px', borderRadius: 9, border: '1.5px solid var(--color-border)', fontSize: 13, fontWeight: 600, background: 'transparent' }}>Cancelar</button>
              <button onClick={confirmWeightAdd} style={{ flex: 1, padding: '10px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600 }}>Agregar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Success overlay ── */}
      {showSuccess && lastSale && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: '32px 36px', maxWidth: 340, width: '90%', textAlign: 'center', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ width: 58, height: 58, background: '#EAFAF1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <CheckCircle size={28} color="var(--color-primary)" />
            </div>
            <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 4 }}>¡Venta registrada!</h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginBottom: 18 }}>{lastSale.folio}</p>
            <div style={{ background: 'var(--color-bg)', borderRadius: 10, padding: '14px', marginBottom: 18, textAlign: 'left' }}>
              {lastSale.items?.map(i => (
                <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '3px 0' }}>
                  <span>{i.product_name} {i.weight ? `(${i.weight}kg)` : `×${i.qty}`}</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>${i.subtotal.toFixed(2)}</span>
                </div>
              ))}
              <div style={{ borderTop: '1px dashed var(--color-border)', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15 }}>
                <span>Total</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-primary-dark)' }}>${lastSale.total.toFixed(2)}</span>
              </div>
              {lastSale.payment_method === 'efectivo' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
                  <span>Cambio</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>${lastSale.change_amount.toFixed(2)}</span>
                </div>
              )}
            </div>
            <button onClick={handleNewSale} style={{ width: '100%', padding: '11px', background: 'var(--color-primary)', color: '#fff', borderRadius: 10, fontSize: 14, fontWeight: 700 }}>
              Nueva venta
            </button>
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function ProductCard({ product, onClick }) {
  const [pressed, setPressed] = useState(false)
  const emoji = { Frutas:'🍎', Verduras:'🥦', Bebidas:'🥤', Lácteos:'🥛', Panadería:'🍞', Botanas:'🍿', Higiene:'🧴' }

  return (
    <button onClick={() => { onClick(product); setPressed(true); setTimeout(() => setPressed(false), 180) }}
      style={{ background: pressed ? '#EAFAF1' : 'var(--color-surface)', border: `1.5px solid ${pressed ? 'var(--color-primary)' : 'var(--color-border)'}`, borderRadius: 'var(--radius-md)', padding: '10px 8px', textAlign: 'left', cursor: 'pointer', transition: 'all 0.15s', transform: pressed ? 'scale(0.96)' : 'scale(1)' }}>
      {product.image_url
        ? <img src={product.image_url} alt={product.name} style={{ width: '100%', height: 64, objectFit: 'cover', borderRadius: 6, marginBottom: 8 }} onError={e => { e.target.style.display='none' }} />
        : <div style={{ width: '100%', height: 48, background: '#F0FFF4', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8, fontSize: 22 }}>
            {emoji[product.category] || '📦'}
          </div>
      }
      <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.3, marginBottom: 4 }}>{product.name}</div>
      <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--color-primary-dark)' }}>{product.price_label}</div>
      {product.unit_type === 'weight' && (
        <div style={{ fontSize: 10, color: 'var(--color-secondary)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 3 }}>
          <Scale size={10}/>por peso
        </div>
      )}
    </button>
  )
}

function CartItem({ item, onUpdateQty, onRemove }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 6px', borderBottom: '1px solid var(--color-border)', animation: 'fadeIn 0.2s ease' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>
          {item.unit_type === 'weight' ? `${item.weight}kg × $${item.unitPrice}/kg` : `$${item.unitPrice.toFixed(2)} c/u`}
        </div>
      </div>
      {item.unit_type === 'unit' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <Btn onClick={() => onUpdateQty(-1)}><Minus size={11}/></Btn>
          <span style={{ minWidth: 22, textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13 }}>{item.qty}</span>
          <Btn onClick={() => onUpdateQty(1)}><Plus size={11}/></Btn>
        </div>
      )}
      <div style={{ minWidth: 54, textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 12 }}>${item.subtotal.toFixed(2)}</div>
      <button onClick={onRemove} style={{ background: 'none', padding: 3, color: 'var(--color-text-muted)' }}><Trash2 size={12}/></button>
    </div>
  )
}

function Btn({ onClick, children }) {
  return <button onClick={onClick} style={{ width: 22, height: 22, borderRadius: 5, background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</button>
}
