<template>
  <div class="al-root">
    <!-- Mobile overlay -->
    <div v-if="mobileOpen" class="al-mob-overlay" @click="mobileOpen = false"></div>

    <aside class="al-sidebar" :class="{ collapsed, 'mob-open': mobileOpen }">
      <div class="al-logo">
        <svg width="26" height="26" viewBox="0 0 40 40" fill="none">
          <rect width="40" height="40" rx="8" fill="#d4601a"/>
          <path d="M10 30L20 10L30 30" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M14 23h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
        </svg>
        <div v-if="!collapsed" class="al-brand">
          <div class="al-brand-name">AutoTaller Pro</div>
          <div class="al-brand-tag">Admin</div>
        </div>
      </div>

      <nav class="al-nav">
        <div v-for="sec in navSections" :key="sec.label" class="al-section">
          <div v-if="!collapsed" class="al-sec-label">{{ sec.label }}</div>
          <RouterLink v-for="item in sec.items" :key="item.to" :to="item.to" class="al-item"
            :title="collapsed ? item.label : ''" @click="mobileOpen = false">
            <span class="al-icon" v-html="item.svg"></span>
            <span v-if="!collapsed" class="al-label">{{ item.label }}</span>
          </RouterLink>
        </div>
      </nav>

      <div class="al-footer">
        <div class="al-user">
          <div class="al-av">{{ auth.usuario?.nombre?.charAt(0)?.toUpperCase() }}</div>
          <div v-if="!collapsed" class="al-user-info">
            <div class="al-user-name">{{ auth.usuario?.nombre?.split(' ')[0] }}</div>
            <div class="al-user-rol">Administrador</div>
          </div>
        </div>
        <div v-if="!collapsed" class="al-footer-actions">
          <RouterLink to="/perfil" class="al-foot-btn" title="Perfil">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </RouterLink>
          <button class="al-foot-btn" @click="salir" title="Salir">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      </div>
    </aside>

    <div class="al-main" :class="{ expanded: collapsed }">
      <header class="al-topbar">
        <!-- Hamburger para móvil -->
        <button class="al-hamburger" @click="mobileOpen = !mobileOpen">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <!-- Colapsar sidebar en desktop -->
        <button class="al-collapse" @click="collapsed = !collapsed">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <div class="al-tb-right">
          <div class="al-status-dot"></div>
          <span class="al-clock">{{ time }}</span>
          <div class="al-sep"></div>
          <span class="badge badge-or" style="font-size:9px">Administrador</span>
        </div>
      </header>
      <main class="al-content">
        <RouterView v-slot="{ Component }">
          <Transition name="page-fade" mode="out-in">
            <component :is="Component" :key="$route.path" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const collapsed = ref(false)
const mobileOpen = ref(false)
const time = ref('')

function salir() { auth.logout(); router.push('/login') }

const svgs = {
  grid:    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  plus:    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
  clip:    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  users:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
  car:     '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v9a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
  box:     '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>',
  truck:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
  wrench:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>',
  dollar:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>',
  bell:    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>',
  shield:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  star:    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  msg:     '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
  list:    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  log:     '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
}

const navSections = computed(() => [
  { label: 'Principal', items: [
    { to: '/dashboard',    label: 'Dashboard',    svg: svgs.grid },
    { to: '/recepcion',    label: 'Nueva orden',  svg: svgs.plus },
    { to: '/ordenes',      label: 'Órdenes',      svg: svgs.clip },
  ]},
  { label: 'Gestión', items: [
    { to: '/clientes',     label: 'Clientes',     svg: svgs.users },
    { to: '/vehiculos',    label: 'Vehículos',    svg: svgs.car },
    { to: '/inventario',   label: 'Inventario',   svg: svgs.box },
    { to: '/proveedores',  label: 'Proveedores',  svg: svgs.truck },
    { to: '/tecnicos',     label: 'Técnicos',     svg: svgs.wrench },
  ]},
  { label: 'Operaciones', items: [
    { to: '/facturacion',  label: 'Facturación',  svg: svgs.dollar },
    { to: '/reclamos',     label: 'Reclamos',     svg: svgs.msg },
    { to: '/recordatorios',label: 'Recordatorios',svg: svgs.bell },
    { to: '/servicios',    label: 'Catálogo',     svg: svgs.star },
  ]},
  { label: 'Sistema', items: [
    { to: '/usuarios',     label: 'Usuarios',     svg: svgs.shield },
    { to: '/auditoria',    label: 'Auditoría',    svg: svgs.log },
  ]},
])

let timer
onMounted(() => {
  const tick = () => { time.value = new Date().toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }
  tick(); timer = setInterval(tick, 1000)
})
onUnmounted(() => clearInterval(timer))
</script>

<style scoped>
.al-root { display: flex; min-height: 100vh; }

.al-mob-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 99; }

.al-sidebar {
  width: var(--sw); min-height: 100vh;
  background: var(--s1); border-right: 1px solid var(--b1);
  display: flex; flex-direction: column;
  position: fixed; left: 0; top: 0; bottom: 0;
  z-index: 100; transition: width .2s ease;
  overflow: hidden;
}
.al-sidebar.collapsed { width: 52px; }

.al-logo {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 12px 12px;
  border-bottom: 1px solid var(--b1);
  flex-shrink: 0; white-space: nowrap; overflow: hidden;
}
.al-brand-name { font-size: .88rem; font-weight: 800; letter-spacing: -0.01em; line-height: 1; }
.al-brand-tag { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .2em; color: var(--or); margin-top: 1px; }

.al-nav { flex: 1; overflow-y: auto; padding: 10px 7px; display: flex; flex-direction: column; gap: 12px; }
.al-section { display: flex; flex-direction: column; gap: 1px; }
.al-sec-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; color: var(--t3); padding: 4px 9px 5px; white-space: nowrap; }
.al-item { display: flex; align-items: center; gap: 9px; padding: 7px 9px; border-radius: 5px; color: var(--t3); transition: all .12s; text-decoration: none; white-space: nowrap; overflow: hidden; }
.al-item:hover { background: var(--s3); color: var(--t2); }
.al-item.router-link-active { background: var(--or-dim); color: var(--or-2); border: 1px solid var(--or-bdr); }
.al-icon { flex-shrink: 0; width: 16px; display: flex; align-items: center; justify-content: center; }
.al-label { font-size: 12px; font-weight: 600; }

.al-footer { border-top: 1px solid var(--b1); padding: 10px 9px; display: flex; flex-direction: column; gap: 8px; flex-shrink: 0; }
.al-user { display: flex; align-items: center; gap: 8px; overflow: hidden; }
.al-av { width: 28px; height: 28px; border-radius: 6px; background: var(--or); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; flex-shrink: 0; }
.al-user-name { font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.al-user-rol { font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: var(--t3); }
.al-footer-actions { display: flex; gap: 4px; }
.al-foot-btn { background: none; border: 1px solid var(--b1); border-radius: var(--rs); padding: 5px; cursor: pointer; color: var(--t3); display: flex; align-items: center; justify-content: center; transition: all .12s; text-decoration: none; }
.al-foot-btn:hover { color: var(--or-2); border-color: var(--or-bdr); background: var(--or-dim); }

.al-main { flex: 1; margin-left: var(--sw); min-height: 100vh; display: flex; flex-direction: column; transition: margin-left .2s ease; }
.al-main.expanded { margin-left: 52px; }

.al-topbar { height: var(--hh); background: var(--s1); border-bottom: 1px solid var(--b1); display: flex; align-items: center; padding: 0 16px; gap: 10px; position: sticky; top: 0; z-index: 50; flex-shrink: 0; }
.al-hamburger { display: none; background: none; border: none; cursor: pointer; color: var(--t2); padding: 5px; border-radius: var(--rs); }
.al-collapse { background: none; border: none; cursor: pointer; color: var(--t3); padding: 5px; border-radius: var(--rs); transition: all .12s; display: flex; }
.al-collapse:hover { color: var(--t1); background: var(--s3); }
.al-tb-right { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.al-status-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); box-shadow: 0 0 5px var(--green); }
.al-clock { font-size: 12px; font-weight: 600; color: var(--t3); font-family: var(--fm); letter-spacing: .03em; }
.al-sep { width: 1px; height: 14px; background: var(--b2); }

.al-content { flex: 1; }

/* Mobile */
@media (max-width: 768px) {
  .al-hamburger { display: flex; }
  .al-collapse { display: none; }
  .al-mob-overlay { display: block; }
  .al-sidebar {
    transform: translateX(-100%);
    transition: transform .22s ease;
    width: var(--sw) !important;
  }
  .al-sidebar.mob-open { transform: translateX(0); }
  .al-main { margin-left: 0 !important; }
}

.page-fade-enter-active, .page-fade-leave-active { transition: opacity .15s ease; }
.page-fade-enter-from, .page-fade-leave-to { opacity: 0; }
</style>
