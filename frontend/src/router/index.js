import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  { path: '/login', component: () => import('@/views/LoginView.vue'), meta: { guest: true } },

  // ADMIN
  {
    path: '/',
    component: () => import('@/views/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true, roles: ['admin'] },
    children: [
      { path: '',              redirect: '/dashboard' },
      { path: 'dashboard',    component: () => import('@/views/admin/DashboardView.vue') },
      { path: 'recepcion',    component: () => import('@/views/admin/RecepcionView.vue') },
      { path: 'ordenes',      component: () => import('@/views/admin/OrdenesView.vue') },
      { path: 'ordenes/:id',  component: () => import('@/views/admin/OrdenDetalleView.vue') },
      { path: 'clientes',     component: () => import('@/views/admin/ClientesView.vue') },
      { path: 'vehiculos',    component: () => import('@/views/admin/VehiculosView.vue') },
      { path: 'inventario',   component: () => import('@/views/admin/InventarioView.vue') },
      { path: 'proveedores',  component: () => import('@/views/admin/ProveedoresView.vue') },
      { path: 'tecnicos',     component: () => import('@/views/admin/TecnicosView.vue') },
      { path: 'facturacion',  component: () => import('@/views/admin/FacturacionView.vue') },
      { path: 'reclamos',     component: () => import('@/views/admin/ReclamosView.vue') },
      { path: 'recordatorios',component: () => import('@/views/admin/RecordatoriosView.vue') },
      { path: 'usuarios',     component: () => import('@/views/admin/UsuariosView.vue') },
      { path: 'auditoria',    component: () => import('@/views/admin/AuditoriaView.vue') },
      { path: 'servicios',    component: () => import('@/views/admin/ServiciosView.vue') },
      { path: 'perfil',       component: () => import('@/views/shared/PerfilView.vue') },
    ]
  },

  // TECNICO
  {
    path: '/tecnico',
    component: () => import('@/views/layouts/TecnicoLayout.vue'),
    meta: { requiresAuth: true, roles: ['tecnico'] },
    children: [
      { path: '',             component: () => import('@/views/tecnico/DashboardView.vue') },
      { path: 'mis-ordenes',  component: () => import('@/views/tecnico/MisOrdenesView.vue') },
      { path: 'orden/:id',    component: () => import('@/views/tecnico/OrdenDetalleView.vue') },
      { path: 'nueva-orden',  component: () => import('@/views/tecnico/NuevaOrdenView.vue') },
      { path: 'inventario',   component: () => import('@/views/tecnico/InventarioView.vue') },
      { path: 'clientes',     component: () => import('@/views/tecnico/ClientesView.vue') },
      { path: 'perfil',       component: () => import('@/views/shared/PerfilView.vue') },
    ]
  },

  // USUARIO (cliente)
  {
    path: '/portal',
    component: () => import('@/views/layouts/UsuarioLayout.vue'),
    meta: { requiresAuth: true, roles: ['usuario'] },
    children: [
      { path: '',              redirect: '/portal/inicio' },
      { path: 'inicio',        component: () => import('@/views/usuario/InicioView.vue') },
      { path: 'mis-autos',     component: () => import('@/views/usuario/MisAutosView.vue') },
      { path: 'mis-ordenes',   component: () => import('@/views/usuario/MisOrdenesView.vue') },
      { path: 'historial',     component: () => import('@/views/usuario/HistorialView.vue') },
      { path: 'orden/:id',     component: () => import('@/views/usuario/OrdenDetalleView.vue') },
      { path: 'facturas',      component: () => import('@/views/usuario/FacturasView.vue') },
      { path: 'reclamos',      component: () => import('@/views/usuario/ReclamosView.vue') },
      { path: 'soporte',       component: () => import('@/views/usuario/SoporteView.vue') },
      { path: 'servicios',     component: () => import('@/views/usuario/ServiciosView.vue') },
      { path: 'perfil',        component: () => import('@/views/shared/PerfilView.vue') },
    ]
  },

  // ATENCIÓN AL CLIENTE
  {
    path: '/atencion',
    component: () => import('@/views/layouts/AtencionLayout.vue'),
    meta: { requiresAuth: true, roles: ['atencion'] },
    children: [
      { path: '',          component: () => import('@/views/atencion/DashboardView.vue') },
      { path: 'chat',      component: () => import('@/views/atencion/ChatView.vue') },
      { path: 'reclamos',  component: () => import('@/views/atencion/ReclamosView.vue') },
      { path: 'clientes',  component: () => import('@/views/atencion/ClientesView.vue') },
      { path: 'perfil',    component: () => import('@/views/shared/PerfilView.vue') },
    ]
  },

  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuth) return '/login'
  if (to.meta.guest && auth.isAuth) {
    const destinos = { admin: '/', tecnico: '/tecnico', usuario: '/portal', atencion: '/atencion' }
    return destinos[auth.rol] || '/'
  }
  if (to.meta.roles && auth.isAuth && !to.meta.roles.includes(auth.rol)) {
    const destinos = { admin: '/', tecnico: '/tecnico', usuario: '/portal', atencion: '/atencion' }
    return destinos[auth.rol] || '/login'
  }
})

export default router
