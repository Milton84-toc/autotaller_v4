<template>
  <div>
    <div style="margin-bottom:22px">
      <h1 class="page-title" style="font-size:1.7rem;font-weight:800">Nuestros servicios</h1>
      <p style="font-size:12px;color:var(--t3);margin-top:4px">Catálogo de servicios disponibles en AutoTaller Pro</p>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else class="servicios-grid">
      <div v-for="s in servicios" :key="s.id" class="srv">
        <div class="srv-top">
          <div class="srv-cat">{{ s.categoria }}</div>
          <span v-if="s.popular" class="badge badge-or">Popular</span>
        </div>
        <div class="srv-name">{{ s.nombre }}</div>
        <div v-if="s.descripcion" class="srv-desc">{{ s.descripcion }}</div>
        <div class="srv-footer">
          <div class="srv-precio">
            <div v-if="s.precio_base" class="srv-desde">Desde <strong>${{ fmt(s.precio_base) }}</strong><span v-if="s.precio_max"> hasta ${{ fmt(s.precio_max) }}</span></div>
          </div>
          <div v-if="s.duracion_estimada_horas" class="srv-dur">{{ s.duracion_estimada_horas }}h aprox.</div>
        </div>
      </div>
    </div>
    <div class="cta-banner">
      <div class="cta-text">
        <div class="cta-title">¿Necesitas un servicio?</div>
        <p>Visítanos o contáctanos para agendar tu cita. Nuestros técnicos certificados están listos para atenderte.</p>
      </div>
      <div class="cta-contact">
        <div class="cc-row"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 014.69 12 19.79 19.79 0 011.71 3.38 2 2 0 013.68 1h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 8.9a16 16 0 006.06 6.06l1.07-1.07a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg> 7890-1234</div>
        <div class="cc-row"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="10" r="3"/><path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 10-16 0c0 3 2.7 6.9 8 11.7z"/></svg> Col. Escalón, San Salvador</div>
        <div class="cc-row"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Lun–Sáb 7AM–6PM</div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { serviciosAPI } from '@/services/api'
const servicios = ref([]), loading = ref(true)
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
onMounted(async () => { try { servicios.value = await serviciosAPI.listar() } catch {} finally { loading.value = false } })
</script>
<style scoped>
.servicios-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:12px; margin-bottom:24px; }
.srv { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); padding:16px; transition:border-color .15s; display:flex; flex-direction:column; gap:8px; }
.srv:hover { border-color:var(--b2); }
.srv-top { display:flex; align-items:center; justify-content:space-between; }
.srv-cat { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.1em; color:var(--or-2); }
.srv-name { font-size:14px; font-weight:700; color:var(--t1); }
.srv-desc { font-size:11px; color:var(--t3); line-height:1.5; flex:1; }
.srv-footer { display:flex; align-items:center; justify-content:space-between; padding-top:8px; border-top:1px solid var(--b1); margin-top:auto; }
.srv-desde { font-size:12px; color:var(--t2); }
.srv-desde strong { color:var(--t1); font-family:var(--fm); font-size:14px; }
.srv-dur { font-size:10px; color:var(--t3); font-weight:600; }
.cta-banner { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); padding:22px; display:flex; gap:24px; align-items:flex-start; flex-wrap:wrap; }
.cta-text { flex:1; }
.cta-title { font-size:16px; font-weight:700; margin-bottom:6px; }
.cta-text p { font-size:13px; color:var(--t2); line-height:1.6; }
.cta-contact { display:flex; flex-direction:column; gap:8px; flex-shrink:0; }
.cc-row { display:flex; align-items:center; gap:8px; font-size:12px; color:var(--t2); }
</style>
