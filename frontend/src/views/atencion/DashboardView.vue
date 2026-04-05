<template>
  <div class="page">
    <div class="page-header"><div><h1 class="page-title">Panel de atención</h1><p class="page-sub">Gestión de soporte y reclamos</p></div></div>
    <div class="kpis">
      <div class="stat-card"><div class="stat-l">Conversaciones abiertas</div><div class="stat-v" style="color:var(--or-2)">{{ stats.convAbiertas }}</div></div>
      <div class="stat-card"><div class="stat-l">Reclamos pendientes</div><div class="stat-v" style="color:var(--red)">{{ stats.reclPendientes }}</div></div>
      <div class="stat-card"><div class="stat-l">Resueltos hoy</div><div class="stat-v" style="color:var(--green)">{{ stats.resueltosHoy }}</div></div>
    </div>
    <div class="card">
      <div class="card-header"><span class="card-title">Reclamos recientes</span><RouterLink to="/atencion/reclamos" class="btn btn-ghost btn-sm">Ver todos</RouterLink></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>N°</th><th>Cliente</th><th>Tipo</th><th>Estado</th><th>Fecha</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" style="text-align:center;padding:36px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-for="r in reclamos.slice(0,8)" :key="r.id">
              <td><span style="font-family:var(--fm);font-size:11px;color:var(--or-2)">{{ r.numero_reclamo }}</span></td>
              <td style="font-weight:600;font-size:13px">{{ r.cliente_nombre }}</td>
              <td><span class="badge badge-gray">{{ r.tipo }}</span></td>
              <td><span :class="['badge', estBadge(r.estado)]">{{ r.estado.replace(/_/g,' ') }}</span></td>
              <td style="font-size:11px;color:var(--t3)">{{ fmtFecha(r.creado_en) }}</td>
              <td><RouterLink to="/atencion/reclamos" class="btn btn-ghost btn-sm">Atender</RouterLink></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { reclamosAPI, chatAPI } from '@/services/api'
const reclamos = ref([]), loading = ref(true)
const stats = ref({ convAbiertas: 0, reclPendientes: 0, resueltosHoy: 0 })
const estBadge = e => ({ recibido:'badge-blue', en_proceso:'badge-amber', resuelto:'badge-green', cerrado:'badge-gray', rechazado:'badge-red' })[e] || 'badge-gray'
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { dateStyle:'medium' }) : '—'
onMounted(async () => {
  try {
    [reclamos.value] = await Promise.all([reclamosAPI.listar()])
    stats.value.reclPendientes = reclamos.value.filter(r => r.estado === 'recibido').length
    stats.value.resueltosHoy = reclamos.value.filter(r => r.estado === 'resuelto').length
  } catch {} finally { loading.value = false }
})
</script>
<style scoped>
.kpis { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-bottom:18px; }
.page-sub { font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--t3) }
</style>
