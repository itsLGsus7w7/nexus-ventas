import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import POSPage from './pages/POSPage'
import ProductsPage from './pages/ProductsPage'
import UsuariosPage from './pages/UsuariosPage'
import PerishablesPage from './pages/PerishablesPage'
import InventarioPage from './pages/InventarioPage'
import CajaPage from './pages/CajaPage'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/*" element={
        <ProtectedRoute>
          <Layout>
            <Routes>
              <Route path="/"             element={<DashboardPage />} />
              <Route path="/pos"          element={<POSPage />} />
              <Route path="/productos"    element={<ProductsPage />} />
              <Route path="/usuarios"     element={<UsuariosPage />} />
              <Route path="/perecederos"  element={<PerishablesPage />} />
              <Route path="/inventario"   element={<InventarioPage />} />
              <Route path="/caja"         element={<CajaPage />} />
              <Route path="*"             element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>
}
