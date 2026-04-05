<template>
  <div class="at-root">
    <div v-if="mob" class="at-overlay" @click="mob = false"></div>
    <aside class="at-sidebar" :class="{ 'mob-open': mob }">
      <div class="at-logo">
        <svg width="24" height="24" viewBox="0 0 40 40" fill="none">
          <rect width="40" height="40" rx="8" fill="#d4601a"/>
          <path d="M10 30L20 10L30 30" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M14 23h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
        </svg>
        <div>
          <div class="at-name">AutoTaller Pro</div>
          <div class="at-tag">Atención al cliente</div>
        </div>
      </div>
      <div class="at-agent">
        <div class="at-av">{{ auth.usuario?.nombre?.charAt(0) }}</div>
        <div>
          <div class="at-agent-name">{{ auth.usuario?.nombre?.split(' ')[0] }}</div>
          <div class="at-agent-status">
            <span class="at-dot"></span> En línea
          </div>
        </div>
      </div>
      <nav class="at-nav">
        <RouterLink to="/atencion"         class="at-item" exact @click="mob = false"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>Panel</RouterLink>
        <RouterLink to="/atencion/chat"    class="at-item" @click="mob = false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
          Chat en vivo
          <span v-if="pendientes > 0" class="at-badge">{{ pendientes }}</span>
        </RouterLink>
        <RouterLink to="/atencion/reclamos" class="at-item" @click="mob = false"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>Reclamos</RouterLink>
        <RouterLink to="/atencion/clientes" class="at-item" @click="mob = false"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>Clientes</RouterLink>
        <RouterLink to="/atencion/perfil"   class="at-item" @click="mob = false"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0"/></svg>Mi perfil</RouterLink>
      </nav>
      <button class="at-out" @click="salir">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Cerrar sesión
      </button>
    </aside>
    <div class="at-main">
      <header class="at-topbar">
        <button class="at-burger" @click="mob = !mob">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <div class="at-tb-r">
          <span class="badge badge-green" style="font-size:9px">Atención al cliente</span>
        </div>
      </header>
      <main class="at-content">
        <RouterView v-slot="{ Component }"><Transition name="pf" mode="out-in"><component :is="Component" :key="$route.path" /></Transition></RouterView>
      </main>
    </div>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore(), router = useRouter()
const mob = ref(false), pendientes = ref(0)
function salir() { auth.logout(); router.push('/login') }
</script>
<style scoped>
.at-root { display: flex; min-height: 100vh; }
.at-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 99; }
.at-sidebar { width: 200px; min-height: 100vh; background: var(--s1); border-right: 1px solid var(--b1); display: flex; flex-direction: column; position: fixed; left: 0; top: 0; bottom: 0; z-index: 100; }
.at-logo { display: flex; align-items: center; gap: 8px; padding: 13px 12px 11px; border-bottom: 1px solid var(--b1); flex-shrink: 0; }
.at-name { font-size: .82rem; font-weight: 800; line-height: 1; }
.at-tag { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; color: var(--green); }
.at-agent { display: flex; align-items: center; gap: 9px; padding: 12px; border-bottom: 1px solid var(--b1); flex-shrink: 0; }
.at-av { width: 32px; height: 32px; border-radius: 8px; background: var(--green); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; flex-shrink: 0; }
.at-agent-name { font-size: 12px; font-weight: 700; }
.at-agent-status { display: flex; align-items: center; gap: 5px; font-size: 10px; color: var(--t3); }
.at-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); box-shadow: 0 0 5px var(--green); }
.at-nav { flex: 1; padding: 10px 8px; display: flex; flex-direction: column; gap: 2px; }
.at-item { display: flex; align-items: center; gap: 9px; padding: 8px 9px; border-radius: 5px; color: var(--t3); font-size: 12px; font-weight: 600; text-decoration: none; transition: all .12s; position: relative; }
.at-item:hover { background: var(--s3); color: var(--t2); }
.at-item.router-link-active { background: var(--green-dim); color: var(--green); border: 1px solid rgba(62,168,110,.2); }
.at-badge { margin-left: auto; background: var(--red); color: #fff; font-size: 9px; font-weight: 800; border-radius: 99px; padding: 1px 5px; }
.at-out { display: flex; align-items: center; gap: 7px; margin: 0 8px 12px; padding: 8px 10px; border-radius: 5px; background: none; border: 1px solid var(--b2); cursor: pointer; color: var(--t3); font-size: 11px; font-weight: 600; transition: all .12s; }
.at-out:hover { color: var(--red); border-color: rgba(200,75,75,.3); background: var(--red-dim); }
.at-main { flex: 1; margin-left: 200px; min-height: 100vh; display: flex; flex-direction: column; }
.at-topbar { height: var(--hh); background: var(--s1); border-bottom: 1px solid var(--b1); display: flex; align-items: center; justify-content: space-between; padding: 0 16px; position: sticky; top: 0; z-index: 50; flex-shrink: 0; }
.at-burger { display: none; background: none; border: none; cursor: pointer; color: var(--t2); padding: 5px; }
.at-tb-r { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.at-content { flex: 1; }
@media (max-width: 768px) { .at-burger { display: flex; } .at-overlay { display: block; } .at-sidebar { transform: translateX(-100%); transition: transform .22s ease; } .at-sidebar.mob-open { transform: translateX(0); } .at-main { margin-left: 0; } }
.pf-enter-active, .pf-leave-active { transition: opacity .15s ease; }
.pf-enter-from, .pf-leave-to { opacity: 0; }
</style>
