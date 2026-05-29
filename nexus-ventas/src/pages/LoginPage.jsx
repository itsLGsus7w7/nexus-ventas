import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShoppingCart, AlertCircle, Loader } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate   = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username || !password) { setError('Completa todos los campos'); return }
    setError('')
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--color-bg)',
    }}>
      <div style={{
        width: 380, background: 'var(--color-surface)',
        borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)',
        padding: '40px 36px', boxShadow: 'var(--shadow-lg)',
        animation: 'fadeIn 0.3s ease',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 52, height: 52, background: 'var(--color-primary)',
            borderRadius: 14, display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 14px',
          }}>
            <ShoppingCart size={24} color="#fff" />
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 20 }}>
            Nexus<span style={{ color: 'var(--color-primary)' }}>Ventas</span>
          </div>
          <div style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 4 }}>
            Inicia sesión para continuar
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Usuario</label>
            <input
              autoFocus
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="miscelaneajuan  ó  miscelaneajuan@cajero"
              style={inputStyle}
            />
            <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 4 }}>
              Admin: nombre del negocio · Cajero: negocio@tuusuario
            </div>
          </div>

          <div>
            <label style={labelStyle}>Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              style={inputStyle}
            />
          </div>

          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 12px', borderRadius: 8,
              background: 'var(--color-error-light)',
              border: '1px solid #F5C6C2',
              fontSize: 13, color: 'var(--color-error)',
            }}>
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 6, padding: '12px',
              borderRadius: 10, fontSize: 15, fontWeight: 700,
              background: loading ? 'var(--color-border)' : 'var(--color-primary)',
              color: loading ? 'var(--color-text-muted)' : '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {loading && <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} />}
            {loading ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

const labelStyle = {
  display: 'block', fontSize: 12, fontWeight: 700,
  color: 'var(--color-text-muted)', marginBottom: 6,
  textTransform: 'uppercase', letterSpacing: '0.5px',
}
const inputStyle = {
  width: '100%', padding: '10px 12px', boxSizing: 'border-box',
  border: '1.5px solid var(--color-border)', borderRadius: 8, fontSize: 14,
}
