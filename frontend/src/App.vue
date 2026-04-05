<template>
  <RouterView />

  <!-- Cookie Banner -->
  <Transition name="cookie-slide">
    <div v-if="showCookieBanner" class="cookie-banner">
      <div class="cookie-inner">
        <div class="cookie-text">
          <div class="cookie-title">Usamos cookies</div>
          <div class="cookie-desc">
            Utilizamos cookies esenciales para el funcionamiento del sistema y cookies analíticas para mejorar tu experiencia.
            Consulta nuestra <a href="#" @click.prevent="showPolicy = true">política de privacidad</a>.
          </div>
        </div>
        <div class="cookie-actions">
          <button class="btn btn-ghost btn-sm" @click="rechazarCookies">Solo esenciales</button>
          <button class="btn btn-primary btn-sm" @click="aceptarCookies">Aceptar todas</button>
        </div>
      </div>
    </div>
  </Transition>

  <!-- Política de privacidad modal -->
  <div v-if="showPolicy" class="overlay" @click.self="showPolicy = false">
    <div class="modal modal-lg">
      <div class="modal-header">
        <h3>Política de privacidad</h3>
        <button class="btn btn-ghost btn-sm btn-icon" @click="showPolicy = false">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="modal-body">
        <div class="policy-content" v-if="politica">
          <h2 style="margin-bottom:12px">{{ politica.titulo }}</h2>
          <p style="font-size:13px;color:var(--t2);line-height:1.8">{{ politica.contenido }}</p>
        </div>
        <div class="policy-legal">
          <div class="pl-title">Información legal — El Salvador</div>
          <div class="pl-items">
            <div>Empresa: AutoTaller Pro</div>
            <div>NIT: {{ empresa.nit }}</div>
            <div>NRC: {{ empresa.nrc }}</div>
            <div>Dirección: {{ empresa.dir }}</div>
            <div>Teléfono: {{ empresa.tel }}</div>
            <div>Responsable de datos: Administrador del sistema</div>
            <div>Base legal: Ley de Protección al Consumidor de El Salvador</div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" @click="showPolicy = false">Cerrar</button>
        <button class="btn btn-primary" @click="aceptarCookies(); showPolicy = false">Aceptar y cerrar</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { authAPI } from '@/services/api'

const auth = useAuthStore()
const showCookieBanner = ref(false)
const showPolicy = ref(false)
const politica = ref(null)

const empresa = {
  nit: import.meta.env.VITE_EMPRESA_NIT || '0000-000000-000-0',
  nrc: import.meta.env.VITE_EMPRESA_NRC || '000000-0',
  dir: 'Col. Escalón, San Salvador',
  tel: '7890-1234'
}

onMounted(async () => {
  await auth.cargarPerfil()
  // Mostrar banner de cookies si no ha aceptado
  const cookiesAceptadas = localStorage.getItem('cookies_aceptadas')
  if (!cookiesAceptadas) showCookieBanner.value = true
  // Cargar política
  try {
    const data = await fetch('/api/politicas/vigente').then(r => r.json())
    if (data?.contenido) {
      const c = typeof data.contenido === 'string' ? JSON.parse(data.contenido) : data.contenido
      politica.value = c
    }
  } catch {}
})

async function aceptarCookies() {
  localStorage.setItem('cookies_aceptadas', 'all')
  showCookieBanner.value = false
  if (auth.isAuth) {
    try { await authAPI.aceptarCookies() } catch {}
  }
}

function rechazarCookies() {
  localStorage.setItem('cookies_aceptadas', 'essential')
  showCookieBanner.value = false
}
</script>

<style scoped>
.cookie-banner {
  position: fixed; bottom: 0; left: 0; right: 0; z-index: 9999;
  background: var(--s3);
  border-top: 1px solid var(--b2);
  padding: 14px 24px;
  box-shadow: 0 -4px 30px rgba(0,0,0,0.4);
}
.cookie-inner { max-width: 1200px; margin: 0 auto; display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.cookie-text { flex: 1; min-width: 200px; }
.cookie-title { font-size: 13px; font-weight: 700; margin-bottom: 3px; }
.cookie-desc { font-size: 12px; color: var(--t2); line-height: 1.5; }
.cookie-desc a { color: var(--or-2); }
.cookie-actions { display: flex; gap: 8px; flex-shrink: 0; }

.cookie-slide-enter-active, .cookie-slide-leave-active { transition: transform .3s ease, opacity .3s ease; }
.cookie-slide-enter-from, .cookie-slide-leave-to { transform: translateY(100%); opacity: 0; }

.policy-content { margin-bottom: 20px; }
.policy-legal { background: var(--s3); border: 1px solid var(--b1); border-radius: var(--rs); padding: 14px; }
.pl-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .07em; color: var(--t3); margin-bottom: 10px; }
.pl-items { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--t2); }
</style>
