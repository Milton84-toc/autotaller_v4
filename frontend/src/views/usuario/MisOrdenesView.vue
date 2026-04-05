<template>
  <div>
    <div class="u-page-header">
      <h1 class="u-page-title">Mis órdenes</h1>
      <p class="u-page-sub">Seguimiento en tiempo real de tus reparaciones</p>
    </div>
    <div class="filtros">
      <button v-for="f in filtros" :key="f.val" class="f-btn" :class="{ active: filtro === f.val }" @click="filtro = f.val">{{ f.label }}</button>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else-if="!filtradas.length" class="empty-state"><span class="empty-title">Sin órdenes en esta categoría</span></div>
    <div v-else class="ordenes-list">
      <div v-for="o in filtradas" :key="o.id" class="orden-item">
        <div class="oi-header">
          <div class="oi-num">{{ o.numero_orden }}</div>
          <span :class="['badge', estadoBadge(o.estado)]">{{ estadoLabel(o.estado) }}</span>
        </div>
        <div class="oi-vehicle">{{ o.marca }} {{ o.modelo }} <span class="oi-placa">{{ o.placa }}</span></div>
        <div class="oi-date">{{ fmtFecha(o.creado_en) }}</div>
        <!-- Tracker -->
        <div class="oi-track">
          <div class="prog-track">
            <div v-for="(s,i) in pasos" :key="s.val" class="prog-step"
              :class="{ done: pasoIdx(o.estado) > i, active: pasoIdx(o.estado) === i }">
              <div class="prog-dot"></div>
              <div class="prog-lbl">{{ s.short }}</div>
            </div>
          </div>
        </div>
        <div class="oi-footer">
          <div v-if="o.pres_total" class="oi-price">
            <div class="oi-price-label">Presupuesto</div>
            <div class="oi-price-val">${{ fmt(o.pres_total) }}</div>
          </div>
          <RouterLink v-if="o.pres_estado === 'pendiente'" :to="'/mi-taller/cotizacion/' + o.id" class="oi-cta">
            Revisar y aprobar
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
          </RouterLink>
          <div v-else-if="o.pres_estado === 'aprobado'" class="oi-approved">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            Cotización aprobada
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { ordenesAPI } from '@/services/api'
const ordenes = ref([]), loading = ref(true), filtro = ref('todas')
const filtros = [{ val:'todas', label:'Todas' }, { val:'activas', label:'En proceso' }, { val:'terminadas', label:'Completadas' }]
const pasos = [{ val:'recibido', short:'Recibido' }, { val:'diagnostico', short:'Diagnóst.' }, { val:'en_reparacion', short:'Reparación' }, { val:'terminado', short:'Listo' }, { val:'entregado', short:'Entregado' }]
const filtradas = computed(() => {
  if (filtro.value === 'activas') return ordenes.value.filter(o => !['terminado','listo_recoger','entregado','cancelado'].includes(o.estado))
  if (filtro.value === 'terminadas') return ordenes.value.filter(o => ['terminado','listo_recoger','entregado'].includes(o.estado))
  return ordenes.value
})
const estadoBadge = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-orange', en_reparacion:'badge-orange', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray', cancelado:'badge-red' })[e] || 'badge-gray'
const estadoLabel = e => ({ recibido:'Recibido', diagnostico:'En diagnóstico', esperando_repuestos:'Esperando repuestos', en_reparacion:'En reparación', terminado:'Terminado', listo_recoger:'Listo para recoger', entregado:'Entregado', cancelado:'Cancelado' })[e] || e
const pasoIdx = e => pasos.findIndex(p => p.val === e)
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { day:'numeric', month:'long', year:'numeric' }) : '—'
onMounted(async () => { try { ordenes.value = await ordenesAPI.misOrdenes() } catch {} finally { loading.value = false } })
</script>
<style scoped>
.u-page-header { margin-bottom: 18px; }
.u-page-title { font-family: var(--fd); font-size: 1.7rem; font-weight: 800; text-transform: uppercase; }
.u-page-sub { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-top: 3px; }
.filtros { display: flex; gap: 6px; margin-bottom: 16px; }
.f-btn { font-family: var(--fd); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; padding: 6px 14px; border-radius: 4px; border: 1px solid var(--border-2); background: transparent; color: var(--text-3); cursor: pointer; transition: all .12s; }
.f-btn.active { background: var(--amber); border-color: var(--amber); color: #0c0c0e; }
.ordenes-list { display: flex; flex-direction: column; gap: 10px; }
.orden-item { background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); padding: 16px; }
.oi-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.oi-num { font-family: var(--fd); font-size: 12px; font-weight: 800; letter-spacing: .06em; color: var(--amber); }
.oi-vehicle { font-weight: 600; font-size: 15px; color: var(--text); }
.oi-placa { font-family: var(--fd); font-weight: 700; color: var(--text-3); letter-spacing: .06em; margin-left: 8px; font-size: 12px; }
.oi-date { font-size: 11px; color: var(--text-3); margin: 4px 0 12px; }
.prog-track { display: flex; justify-content: space-between; position: relative; }
.prog-track::before { content: ''; position: absolute; top: 5px; left: 0; right: 0; height: 2px; background: var(--bg-4); z-index: 0; }
.prog-step { display: flex; flex-direction: column; align-items: center; gap: 4px; z-index: 1; flex: 1; }
.prog-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--bg-4); border: 2px solid var(--bg-2); }
.prog-step.done .prog-dot { background: var(--green); }
.prog-step.active .prog-dot { background: var(--amber); box-shadow: 0 0 0 3px var(--amber-glow); }
.prog-lbl { font-family: var(--fd); font-size: 7px; font-weight: 700; text-transform: uppercase; color: var(--text-3); }
.prog-step.active .prog-lbl { color: var(--amber); }
.prog-step.done .prog-lbl { color: var(--green); }
.oi-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); }
.oi-price-label { font-family: var(--fd); font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); }
.oi-price-val { font-family: var(--fd); font-size: 1.1rem; font-weight: 800; color: var(--text); }
.oi-cta { display: flex; align-items: center; gap: 4px; font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; background: var(--amber); color: #0c0c0e; padding: 6px 12px; border-radius: 4px; text-decoration: none; }
.oi-approved { display: flex; align-items: center; gap: 5px; font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--green); background: var(--green-dim); border: 1px solid rgba(77,184,114,.2); padding: 5px 10px; border-radius: 4px; }
</style>
