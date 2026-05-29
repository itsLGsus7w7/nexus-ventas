import { useState, useEffect } from 'react'
import { Plus, X, UserX, Pencil, Loader, Shield, Check } from 'lucide-react'
import { tenantApi } from '../api/index'
import { useAuth } from '../context/AuthContext'
import ModuleGate from '../components/ModuleGate'

const MODULE_OPTIONS = [
  { key: 'perecederos', label: 'Perecederos',   desc: 'Ver y gestionar lotes con caducidad' },
  { key: 'inventario',  label: 'Inventario',    desc: 'Consultar y registrar stock' },
  { key: 'gastos_caja', label: 'Gastos y Caja', desc: 'Registrar egresos y ver corte de caja' },
]

const EMPTY_FORM = { username: '', password: '', role: 'Cajero', allowed_pages: ['core'] }

export default function UsuariosPage() {
  return (
    <ModuleGate module="usuarios">
      <UsersContent />
    </ModuleGate>
  )
}

function UsersContent() {
  const { isAdmin, hasModule, user: authUser } = useAuth()
  const [users, setUsers]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState(null) // null = crear, User = editar
  const [form, setForm]         = useState(EMPTY_FORM)
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)
  const [apiError, setApiError] = useState('')

  // Módulos opcionales activos para este tenant (los que se pueden asignar)
  const availableModules = MODULE_OPTIONS.filter(m => hasModule(m.key))

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try { setUsers(await tenantApi.listUsers()) }
    catch (e) { setApiError(e.message) }
    finally { setLoading(false) }
  }

  const openCreate = () => {
    setForm(EMPTY_FORM); setEditingUser(null); setErrors({}); setApiError(''); setShowForm(true)
  }

  const openEdit = (u) => {
    setForm({
      username: u.username,
      password: '',
      role: u.role,
      allowed_pages: u.allowed_pages || ['core'],
    })
    setEditingUser(u); setErrors({}); setApiError(''); setShowForm(true)
  }

  const togglePage = (key) => {
    if (key === 'core') return // core no se puede quitar
    setForm(prev => ({
      ...prev,
      allowed_pages: prev.allowed_pages.includes(key)
        ? prev.allowed_pages.filter(p => p !== key)
        : [...prev.allowed_pages, key],
    }))
  }

  const validate = () => {
    const e = {}
    if (!editingUser && !form.username.trim()) e.username = 'Requerido'
    if (form.username.includes('@')) e.username = 'Sin @ — el sistema lo agrega'
    if (!editingUser && form.password.length < 4) e.password = 'Mínimo 4 caracteres'
    if (!form.role.trim()) e.role = 'Requerido'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true); setApiError('')
    try {
      const payload = {
        username:      form.username.trim().toLowerCase(),
        password:      form.password,
        role:          form.role.trim(),
        allowed_pages: form.allowed_pages,
      }
      if (editingUser) {
        const updated = await tenantApi.updateUser(editingUser.id, payload)
        setUsers(prev => prev.map(u => u.id === editingUser.id ? updated : u))
      } else {
        const created = await tenantApi.createUser(payload)
        setUsers(prev => [...prev, created])
      }
      setShowForm(false)
    } catch (e) { setApiError(e.message) }
    finally { setSaving(false) }
  }

  const handleDeactivate = async (id) => {
    if (!window.confirm('¿Desactivar este usuario?')) return
    try {
      await tenantApi.deactivateUser(id)
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_active: false } : u))
    } catch (e) { alert(e.message) }
  }

  const handleReactivate = async (id) => {
    try {
      const updated = await tenantApi.reactivateUser(id)
      setUsers(prev => prev.map(u => u.id === id ? updated : u))
    } catch (e) { alert(e.message) }
  }

  const subUsers = users.filter(u => u.role !== 'admin')
  const adminUser = users.find(u => u.role === 'admin')

  return (
    <div style={{ padding: '28px 32px', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Usuarios</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 3 }}>
            {subUsers.filter(u => u.is_active).length} activos · {subUsers.length} sub-usuarios
          </p>
        </div>
        {isAdmin && (
          <button onClick={openCreate} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600 }}>
            <Plus size={15}/>Nuevo usuario
          </button>
        )}
      </div>

      {apiError && <ErrBanner msg={apiError} />}

      {/* Admin card */}
      {adminUser && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 8 }}>Administrador</div>
          <div style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-primary)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#EAFAF1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={18} color="var(--color-primary-dark)"/>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{adminUser.full_username}</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>Acceso total a todos los módulos activos</div>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: '#EAFAF1', color: 'var(--color-primary-dark)' }}>Admin</span>
          </div>
        </div>
      )}

      {/* Sub-users */}
      {loading
        ? <Spinner />
        : subUsers.length === 0
          ? (
            <div style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--color-text-muted)', background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)' }}>
              No hay sub-usuarios creados todavía
            </div>
          )
          : (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 8 }}>Sub-usuarios</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
                {subUsers.map(u => (
                  <UserCard key={u.id} user={u} isAdmin={isAdmin}
                    onEdit={() => openEdit(u)}
                    onDeactivate={() => handleDeactivate(u.id)}
                    onReactivate={() => handleReactivate(u.id)}
                    availableModules={availableModules}
                  />
                ))}
              </div>
            </div>
          )
      }

      {/* Modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: '24px 28px', width: 440, boxShadow: 'var(--shadow-lg)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>{editingUser ? 'Editar usuario' : 'Nuevo usuario'}</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', color: 'var(--color-text-muted)' }}><X size={18}/></button>
            </div>

            {apiError && <ErrBanner msg={apiError} />}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              {/* Username — solo editable al crear */}
              {!editingUser && (
                <Field label="Nombre de usuario" error={errors.username}>
                  <input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                    placeholder="ej. panchito" style={inp(errors.username)}/>
                  <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 4 }}>
                    Accederá como <strong>{authUser?.tenantSlug}@{form.username || 'usuario'}</strong>
                  </div>
                </Field>
              )}

              {/* Password */}
              <Field label={editingUser ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña'} error={errors.password}>
                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder={editingUser ? 'Dejar vacío para no cambiar' : 'Mínimo 4 caracteres'} style={inp(errors.password)}/>
              </Field>

              {/* Cargo / etiqueta */}
              <Field label="Cargo (etiqueta visible)" error={errors.role}>
                <input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  placeholder="ej. Cajero, Encargado, Familiar..." style={inp(errors.role)}/>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 4 }}>
                  Solo es una etiqueta — no define permisos
                </div>
              </Field>

              {/* Checklist de accesos */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Módulos a los que puede acceder
                </div>

                {/* Core — siempre activo, no se puede quitar */}
                <CheckItem
                  checked={true} disabled={true}
                  label="Punto de Venta + Productos" desc="Siempre incluido — no se puede quitar"
                  onToggle={() => {}}
                />

                {availableModules.length > 0
                  ? availableModules.map(m => (
                    <CheckItem
                      key={m.key}
                      checked={form.allowed_pages.includes(m.key)}
                      label={m.label} desc={m.desc}
                      onToggle={() => togglePage(m.key)}
                    />
                  ))
                  : (
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)', padding: '10px 0', fontStyle: 'italic' }}>
                      No hay módulos opcionales activos para este negocio
                    </div>
                  )
                }
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: '10px', borderRadius: 9, border: '1.5px solid var(--color-border)', fontSize: 13, fontWeight: 600, background: 'transparent' }}>Cancelar</button>
              <button onClick={handleSave} disabled={saving} style={{ flex: 1, padding: '10px', borderRadius: 9, background: 'var(--color-primary)', color: '#fff', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                {saving && <Loader size={14} style={{ animation: 'spin 1s linear infinite' }}/>}
                {editingUser ? 'Guardar cambios' : 'Crear usuario'}
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function UserCard({ user, isAdmin, onEdit, onDeactivate, onReactivate, availableModules }) {
  const pageNames = { core: 'POS', perecederos: 'Perecederos', inventario: 'Inventario', gastos_caja: 'Caja' }
  const pages = (user.allowed_pages || []).map(p => pageNames[p] || p)

  return (
    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '16px 18px', opacity: user.is_active ? 1 : 0.5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{user.full_username}</div>
          <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>
            Cargo: <strong>{user.role}</strong>
          </div>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: user.is_active ? '#EAFAF1' : 'var(--color-surface-2)', color: user.is_active ? '#27AE60' : 'var(--color-text-muted)' }}>
          {user.is_active ? 'Activo' : 'Inactivo'}
        </span>
      </div>

      {/* Permisos */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 12 }}>
        {pages.map(p => (
          <span key={p} style={{ fontSize: 11, fontWeight: 600, padding: '2px 9px', borderRadius: 99, background: 'var(--color-surface-2)', color: 'var(--color-text-muted)' }}>{p}</span>
        ))}
      </div>

      {isAdmin && (
        <div style={{ display: 'flex', gap: 8 }}>
          {user.is_active ? (
            <>
              <button onClick={onEdit} style={{ flex: 1, padding: '6px', borderRadius: 7, border: '1px solid var(--color-border)', fontSize: 12, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, color: 'var(--color-text-muted)', background: 'transparent' }}>
                <Pencil size={12}/>Editar accesos
              </button>
              <button onClick={onDeactivate} style={{ padding: '6px 10px', borderRadius: 7, border: '1px solid #F5C6C2', background: '#FEF2F2', color: 'var(--color-error)' }}>
                <UserX size={13}/>
              </button>
            </>
          ) : (
            <button onClick={onReactivate} style={{ flex: 1, padding: '6px', borderRadius: 7, border: '1px solid var(--color-primary)', fontSize: 12, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, color: 'var(--color-primary-dark)', background: '#EAFAF1' }}>
              <Check size={12}/>Reactivar
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function CheckItem({ checked, disabled, label, desc, onToggle }) {
  return (
    <label onClick={disabled ? undefined : onToggle} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', marginBottom: 6, borderRadius: 8, border: '1.5px solid', cursor: disabled ? 'default' : 'pointer', borderColor: checked ? 'var(--color-primary)' : 'var(--color-border)', background: checked ? '#EAFAF1' : 'transparent' }}>
      <div style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${checked ? 'var(--color-primary)' : 'var(--color-border)'}`, background: checked ? 'var(--color-primary)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {checked && <Check size={12} color="#fff"/>}
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{desc}</div>
      </div>
      {disabled && <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--color-text-muted)', fontStyle: 'italic' }}>siempre activo</span>}
    </label>
  )
}

function Field({ label, error, children }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
      {children}
      {error && <div style={{ fontSize: 11, color: 'var(--color-error)', marginTop: 3 }}>{error}</div>}
    </div>
  )
}

function ErrBanner({ msg }) {
  return <div style={{ padding: '9px 12px', background: 'var(--color-error-light)', border: '1px solid #F5C6C2', borderRadius: 7, fontSize: 13, color: 'var(--color-error)', marginBottom: 14 }}>{msg}</div>
}

function Spinner() {
  return <div style={{ textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}><Loader size={22} style={{ animation: 'spin 1s linear infinite' }}/></div>
}

const inp = (err) => ({ width: '100%', padding: '9px 11px', border: `1.5px solid ${err ? 'var(--color-error)' : 'var(--color-border)'}`, borderRadius: 7, fontSize: 13, background: err ? 'var(--color-error-light)' : 'var(--color-surface)', boxSizing: 'border-box' })
