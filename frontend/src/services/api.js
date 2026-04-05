import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 30000 })

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})
api.interceptors.response.use(r => r.data, err => {
  if (err.response?.status === 401) {
    localStorage.removeItem('token'); localStorage.removeItem('usuario')
    if (!window.location.pathname.includes('/login')) window.location.href = '/login'
  }
  return Promise.reject(err.response?.data || err)
})

export default api

export const authAPI = {
  login:  d => api.post('/auth/login', d),
  register: d => api.post('/auth/register', d),
  me:     () => api.get('/auth/me'),
  actualizarPerfil: d => api.put('/auth/perfil', d),
  cambiarPassword: d => api.put('/auth/password', d),
  actualizarFoto: d => api.put('/auth/foto', d),
  aceptarCookies: () => api.post('/auth/cookies'),
  generarCodigo: d => api.post('/auth/codigos', d),
  listarCodigos: () => api.get('/auth/codigos'),
}
export const clientesAPI = {
  listar:   q => api.get('/clientes', { params: q }),
  obtener:  id => api.get(`/clientes/${id}`),
  crear:    d => api.post('/clientes', d),
  actualizar: (id, d) => api.put(`/clientes/${id}`, d),
  miPerfil: () => api.get('/clientes/mi-perfil'),
}
export const vehiculosAPI = {
  listar:  q => api.get('/vehiculos', { params: q }),
  obtener: id => api.get(`/vehiculos/${id}`),
  crear:   d => api.post('/vehiculos', d),
  actualizar: (id, d) => api.put(`/vehiculos/${id}`, d),
}
export const ordenesAPI = {
  listar:   q => api.get('/ordenes', { params: q }),
  obtener:  id => api.get(`/ordenes/${id}`),
  crear:    d => api.post('/ordenes', d),
  cambiarEstado: (id, d) => api.patch(`/ordenes/${id}/estado`, d),
  agregarDiag: (id, d) => api.post(`/ordenes/${id}/diagnostico`, d),
  guardarPresupuesto: (id, d) => api.post(`/ordenes/${id}/presupuesto`, d),
  aprobarPresupuesto: (id, d) => api.patch(`/ordenes/${id}/presupuesto/decision`, d),
  agregarFotos: (id, d) => api.post(`/ordenes/${id}/fotos`, d),
  agregarDoc: (id, d) => api.post(`/ordenes/${id}/documentos`, d),
  agregarGarantia: (id, d) => api.post(`/ordenes/${id}/garantia`, d),
}
export const inventarioAPI = {
  listar:  q => api.get('/inventario', { params: q }),
  stats:   () => api.get('/inventario/estadisticas'),
  crear:   d => api.post('/inventario', d),
  actualizar: (id, d) => api.put(`/inventario/${id}`, d),
  ajustar: (id, d) => api.post(`/inventario/${id}/stock`, d),
}
export const proveedoresAPI = {
  listar: () => api.get('/proveedores'),
  crear:  d => api.post('/proveedores', d),
}
export const facturacionAPI = {
  dashboard: () => api.get('/dashboard'),
  listar:  q => api.get('/facturas', { params: q }),
  crear:   d => api.post('/facturas', d),
  getDTE:  id => api.get(`/facturas/${id}/dte`),
  pago:    (id, d) => api.post(`/facturas/${id}/pago`, d),
}
export const reclamosAPI = {
  listar:   q => api.get('/reclamos', { params: q }),
  crear:    d => api.post('/reclamos', d),
  responder: (id, d) => api.patch(`/reclamos/${id}`, d),
}
export const serviciosAPI = {
  listar: () => api.get('/servicios'),
  crear:  d => api.post('/servicios', d),
}
export const chatAPI = {
  conversaciones: () => api.get('/chat/conversaciones'),
  nuevaConversacion: d => api.post('/chat/conversaciones', d),
  mensajes: id => api.get(`/chat/conversaciones/${id}/mensajes`),
  calificar: (id, d) => api.post(`/chat/conversaciones/${id}/calificar`, d),
}
export const tecnicosAPI   = { listar: () => api.get('/tecnicos') }
export const usuariosAPI   = { listar: () => api.get('/usuarios'), toggle: id => api.patch(`/usuarios/${id}/toggle`) }
export const auditAPI      = { listar: () => api.get('/auditoria') }
export const recordatoriosAPI = {
  listar: () => api.get('/recordatorios'),
  crear:  d => api.post('/recordatorios', d),
}
