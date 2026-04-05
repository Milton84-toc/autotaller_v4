<template>
  <div>
    <div class="u-page-header">
      <h1 class="u-page-title">Historial de servicios</h1>
      <p class="u-page-sub">Registro completo de todas tus visitas al taller</p>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else-if="!ordenes.length" class="empty-state"><span class="empty-title">Sin historial de servicios aún</span></div>
    <div v-else class="historial-list">
      <div v-for="o in ordenes" :key="o.id" class="h-item">
        <div class="h-date-col">
          <div class="h-day">{{ fmtDay(o.creado_en) }}</div>
          <div class="h-month">{{ fmtMonth(o.creado_en) }}</div>
        </div>
        <div class="h-card">
          <div class="h-card-left">
            <div class="h-vehicle">{{ o.marca }} {{ o.modelo }}</div>
            <div class="h-placa">{{ o.placa }}</div>
            <div class="h-num">{{ o.numero_orden }}</div>
          </div>
          <div class="h-card-right">
            <span :class="['badge', estadoBadge(o.estado)]">{{ estadoLabel(o.estado) }}</span>
            <div v-if="o.pres_total" class="h-price">${{ fmt(o.pres_total) }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { ordenesAPI } from '@/services/api'
const ordenes = ref([]), loading = ref(true)
const estadoBadge = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-orange', en_reparacion:'badge-orange', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray', cancelado:'badge-red' })[e] || 'badge-gray'
const estadoLabel = e => ({ recibido:'Recibido', diagnostico:'Diagnóstico', esperando_repuestos:'Esp. repuestos', en_reparacion:'En reparación', terminado:'Terminado', listo_recoger:'Listo', entregado:'Entregado', cancelado:'Cancelado' })[e] || e
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
const fmtDay = f => f ? new Date(f).getDate() : ''
const fmtMonth = f => f ? new Date(f).toLocaleDateString('es-SV', { month:'short', year:'numeric' }) : ''
onMounted(async () => { try { ordenes.value = await ordenesAPI.misOrdenes() } catch {} finally { loading.value = false } })
</script>
<style scoped>
.u-page-header { margin-bottom: 18px; }
.u-page-title { font-family: var(--fd); font-size: 1.7rem; font-weight: 800; text-transform: uppercase; }
.u-page-sub { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-top: 3px; }
.historial-list { display: flex; flex-direction: column; gap: 8px; }
.h-item { display: flex; gap: 14px; align-items: center; }
.h-date-col { min-width: 52px; text-align: center; padding: 8px; background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r-sm); flex-shrink: 0; }
.h-day { font-family: var(--fd); font-size: 1.4rem; font-weight: 900; line-height: 1; color: var(--amber); }
.h-month { font-family: var(--fd); font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--text-3); margin-top: 2px; }
.h-card { flex: 1; background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; transition: border-color .12s; }
.h-card:hover { border-color: var(--border-2); }
.h-vehicle { font-weight: 600; font-size: 14px; color: var(--text); }
.h-placa { font-family: var(--fd); font-weight: 700; font-size: 11px; letter-spacing: .06em; color: var(--amber); }
.h-num { font-size: 10px; color: var(--text-3); margin-top: 2px; }
.h-card-right { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; }
.h-price { font-family: var(--fd); font-size: 1rem; font-weight: 800; color: var(--text); }
</style>
