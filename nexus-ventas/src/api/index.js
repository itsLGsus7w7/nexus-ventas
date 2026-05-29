import { api } from './client'

export const authApi = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  me:    ()                   => api.get('/auth/me'),
}

export const productsApi = {
  list:         (params = {}) => { const qs = new URLSearchParams(params).toString(); return api.get(`/products${qs ? '?' + qs : ''}`) },
  create:       (data)        => api.post('/products', data),
  update:       (id, data)    => api.patch(`/products/${id}`, data),
  remove:       (id)          => api.delete(`/products/${id}`),
  calcSubtotal: (body)        => api.post('/products/calculate-subtotal', body),
}

export const salesApi = {
  create: (body) => api.post('/sales', body),
  today:  ()     => api.get('/sales/today'),
  get:    (id)   => api.get(`/sales/${id}`),
  cancel: (id)   => api.patch(`/sales/${id}/cancel`, {}),
}

export const tenantApi = {
  get:              ()                    => api.get('/tenant'),
  deactivateModule: (module)              => api.patch('/tenant/modules/deactivate', { module, active: false }),
  listUsers:        ()                    => api.get('/tenant/users'),
  createUser:       (data)               => api.post('/tenant/users', data),
  updateUser:       (id, data)           => api.patch(`/tenant/users/${id}`, data),
  deactivateUser:   (id)                 => api.delete(`/tenant/users/${id}`),
  reactivateUser: (id) => api.patch(`/tenant/users/${id}/reactivate`, {}),
}

export const perishablesApi = {
  list:   (params = {}) => { const qs = new URLSearchParams(params).toString(); return api.get(`/perishables${qs ? '?' + qs : ''}`) },
  alerts: ()            => api.get('/perishables/alerts'),
  create: (data)        => api.post('/perishables', data),
  update: (id, data)    => api.patch(`/perishables/${id}`, data),
  remove: (id)          => api.delete(`/perishables/${id}`),
}

export const inventoryApi = {
  stock:    (params = {}) => { const qs = new URLSearchParams(params).toString(); return api.get(`/inventory/stock${qs ? '?' + qs : ''}`) },
  entries:  (product_id)  => api.get(`/inventory/entries${product_id ? '?product_id=' + product_id : ''}`),
  addEntry: (data)        => api.post('/inventory/entries', data),
}

export const expensesApi = {
  list:   ()     => api.get('/expenses'),
  create: (data) => api.post('/expenses', data),
  remove: (id)   => api.delete(`/expenses/${id}`),
  cut:    (date) => api.get(`/expenses/cut${date ? '?target_date=' + date : ''}`),
}
