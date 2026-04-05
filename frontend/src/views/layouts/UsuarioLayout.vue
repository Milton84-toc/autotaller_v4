<template>
  <div class="ul-root">
    <!-- Mobile overlay -->
    <div v-if="mobileMenuOpen" class="ul-overlay" @click="mobileMenuOpen = false"></div>

    <!-- Header -->
    <header class="ul-header">
      <div class="ul-header-inner">
        <div class="ul-logo">
          <svg width="24" height="24" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="8" fill="#d4601a"/>
            <path d="M10 30L20 10L30 30" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M14 23h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
          </svg>
          <div>
            <div class="ul-logo-name">AutoTaller Pro</div>
            <div class="ul-logo-sub">Mi Portal</div>
          </div>
        </div>

        <!-- Desktop nav -->
        <nav class="ul-nav">
          <RouterLink to="/portal/inicio"      class="ul-link">Inicio</RouterLink>
          <RouterLink to="/portal/mis-autos"   class="ul-link">Mis vehículos</RouterLink>
          <RouterLink to="/portal/mis-ordenes" class="ul-link">Mis órdenes</RouterLink>
          <RouterLink to="/portal/facturas"    class="ul-link">Facturas</RouterLink>
          <RouterLink to="/portal/reclamos"    class="ul-link">Reclamos</RouterLink>
          <RouterLink to="/portal/soporte"     class="ul-link">
            Soporte
            <span v-if="mensajesNuevos > 0" class="ul-notif">{{ mensajesNuevos }}</span>
          </RouterLink>
          <RouterLink to="/portal/servicios"   class="ul-link">Servicios</RouterLink>
        </nav>

        <div class="ul-header-right">
          <div class="ul-user">
            <div class="ul-av">{{ auth.usuario?.nombre?.charAt(0)?.toUpperCase() }}</div>
            <div class="ul-user-name">{{ auth.usuario?.nombre?.split(' ')[0] }}</div>
          </div>
          <RouterLink to="/portal/perfil" class="ul-icon-btn" title="Mi perfil">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0"/></svg>
          </RouterLink>
          <button class="ul-icon-btn" @click="salir" title="Salir">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
          <!-- Hamburger móvil -->
          <button class="ul-burger" @click="mobileMenuOpen = !mobileMenuOpen">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
      </div>
    </header>

    <!-- Mobile drawer -->
    <div class="ul-drawer" :class="{ open: mobileMenuOpen }">
      <div class="ul-drawer-inner">
        <div class="ul-drawer-header">
          <div class="ul-av-big">{{ auth.usuario?.nombre?.charAt(0)?.toUpperCase() }}</div>
          <div>
            <div class="ul-drawer-name">{{ auth.usuario?.nombre }}</div>
            <div class="ul-drawer-email">{{ auth.usuario?.email }}</div>
          </div>
          <button class="ul-drawer-close" @click="mobileMenuOpen = false">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <nav class="ul-drawer-nav">
          <RouterLink v-for="l in mobileLinks" :key="l.to" :to="l.to" class="ul-drawer-link" @click="mobileMenuOpen = false">
            <span v-html="l.icon"></span>
            {{ l.label }}
          </RouterLink>
        </nav>
        <button class="ul-drawer-out" @click="salir">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Cerrar sesión
        </button>
      </div>
    </div>

    <!-- Contenido -->
    <main class="ul-main">
      <div class="ul-container">
        <RouterView v-slot="{ Component }">
          <Transition name="uf" mode="out-in">
            <component :is="Component" :key="$route.path" />
          </Transition>
        </RouterView>
      </div>
    </main>

    <!-- Bottom nav móvil -->
    <nav class="ul-bottom-nav">
      <RouterLink to="/portal/inicio"      class="ubn-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><span>Inicio</span></RouterLink>
      <RouterLink to="/portal/mis-ordenes" class="ubn-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg><span>Órdenes</span></RouterLink>
      <RouterLink to="/portal/facturas"    class="ubn-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg><span>Facturas</span></RouterLink>
      <RouterLink to="/portal/soporte"     class="ubn-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg><span>Soporte</span></RouterLink>
      <RouterLink to="/portal/mis-autos"   class="ubn-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v9a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg><span>Autos</span></RouterLink>
    </nav>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const mobileMenuOpen = ref(false)
const mensajesNuevos = ref(0)

function salir() { auth.logout(); router.push('/login') }

const mobileLinks = [
  { to:'/portal/inicio',      label:'Inicio',         icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>' },
  { to:'/portal/mis-autos',   label:'Mis vehículos',  icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v9a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>' },
  { to:'/portal/mis-ordenes', label:'Mis órdenes',    icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/></svg>' },
  { to:'/portal/facturas',    label:'Facturas',       icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>' },
  { to:'/portal/historial',   label:'Historial',      icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' },
  { to:'/portal/reclamos',    label:'Reclamos',       icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>' },
  { to:'/portal/soporte',     label:'Soporte',        icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' },
  { to:'/portal/servicios',   label:'Nuestros servicios', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' },
  { to:'/portal/perfil',      label:'Mi perfil',      icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0"/></svg>' },
]
</script>

<style scoped>
.ul-root { min-height: 100vh; background: var(--s0); display: flex; flex-direction: column; }

.ul-header { background: var(--s1); border-bottom: 1px solid var(--b1); position: sticky; top: 0; z-index: 100; }
.ul-header-inner { max-width: 1200px; margin: 0 auto; padding: 0 20px; height: 52px; display: flex; align-items: center; gap: 16px; }
.ul-logo { display: flex; align-items: center; gap: 9px; flex-shrink: 0; }
.ul-logo-name { font-size: .85rem; font-weight: 800; letter-spacing: -0.01em; line-height: 1; }
.ul-logo-sub { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .15em; color: var(--or); }
.ul-nav { display: flex; gap: 1px; flex: 1; margin-left: 16px; }
.ul-link { font-size: 12px; font-weight: 600; color: var(--t3); padding: 6px 10px; border-radius: 5px; text-decoration: none; transition: all .12s; position: relative; display: inline-flex; align-items: center; gap: 5px; }
.ul-link:hover { color: var(--t2); background: var(--s3); }
.ul-link.router-link-active { color: var(--or-2); background: var(--or-dim); }
.ul-notif { background: var(--red); color: #fff; font-size: 9px; font-weight: 800; border-radius: 99px; padding: 1px 5px; min-width: 16px; text-align: center; }
.ul-header-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.ul-user { display: flex; align-items: center; gap: 7px; }
.ul-av { width: 26px; height: 26px; border-radius: 5px; background: var(--or); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; }
.ul-user-name { font-size: 12px; font-weight: 600; color: var(--t2); }
.ul-icon-btn { background: none; border: 1px solid var(--b2); border-radius: var(--rs); padding: 6px; cursor: pointer; color: var(--t3); display: flex; align-items: center; justify-content: center; transition: all .12s; text-decoration: none; }
.ul-icon-btn:hover { color: var(--or-2); border-color: var(--or-bdr); background: var(--or-dim); }
.ul-burger { display: none; background: none; border: none; cursor: pointer; color: var(--t2); padding: 5px; }

.ul-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 199; }
.ul-drawer { position: fixed; top: 0; right: -100%; bottom: 0; width: 280px; background: var(--s2); border-left: 1px solid var(--b2); z-index: 200; transition: right .25s ease; overflow-y: auto; box-shadow: var(--sh-lg); }
.ul-drawer.open { right: 0; }
.ul-drawer-inner { padding: 16px; display: flex; flex-direction: column; gap: 16px; height: 100%; }
.ul-drawer-header { display: flex; align-items: center; gap: 10px; padding-bottom: 14px; border-bottom: 1px solid var(--b1); }
.ul-av-big { width: 40px; height: 40px; border-radius: 9px; background: var(--or); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 800; flex-shrink: 0; }
.ul-drawer-name { font-size: 13px; font-weight: 700; }
.ul-drawer-email { font-size: 11px; color: var(--t3); }
.ul-drawer-close { margin-left: auto; background: none; border: none; cursor: pointer; color: var(--t3); padding: 4px; }
.ul-drawer-nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.ul-drawer-link { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--rs); color: var(--t2); font-size: 13px; font-weight: 600; text-decoration: none; transition: all .12s; }
.ul-drawer-link:hover { background: var(--s3); color: var(--t1); }
.ul-drawer-link.router-link-active { background: var(--or-dim); color: var(--or-2); }
.ul-drawer-out { display: flex; align-items: center; gap: 7px; padding: 10px 12px; border-radius: var(--rs); background: var(--red-dim); border: 1px solid rgba(200,75,75,.2); color: var(--red); font-size: 12px; font-weight: 600; cursor: pointer; transition: all .12s; }
.ul-drawer-out:hover { background: var(--red); color: #fff; }

.ul-main { flex: 1; }
.ul-container { max-width: 1200px; margin: 0 auto; padding: 22px 20px 80px; }

.ul-bottom-nav { display: none; background: var(--s1); border-top: 1px solid var(--b1); position: fixed; bottom: 0; left: 0; right: 0; z-index: 100; }
.ubn-link { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 9px 4px 7px; font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--t3); text-decoration: none; transition: color .12s; }
.ubn-link.router-link-active { color: var(--or-2); }

@media (max-width: 860px) {
  .ul-nav { display: none; }
  .ul-user-name { display: none; }
  .ul-burger { display: flex; }
  .ul-overlay { display: block; }
  .ul-bottom-nav { display: flex; }
  .ul-container { padding-bottom: 80px; }
}

.uf-enter-active, .uf-leave-active { transition: opacity .15s ease; }
.uf-enter-from, .uf-leave-to { opacity: 0; }
</style>
