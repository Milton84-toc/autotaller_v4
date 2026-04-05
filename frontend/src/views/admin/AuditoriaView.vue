<template>
  <div class="page">
    <div class="page-header"><div><h1 class="page-title">Auditoría del sistema</h1><p class="page-sub">Registro de todas las acciones realizadas</p></div></div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th><th>IP</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="5" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!logs.length"><td colspan="5"><div class="empty-state"><span class="empty-title">Sin registros</span></div></td></tr>
            <tr v-for="l in logs" :key="l.id">
              <td style="font-family:var(--fm);font-size:11px;color:var(--t3);white-space:nowrap">{{ fmtFecha(l.creado_en) }}</td>
              <td style="font-size:12px">{{ l.nombre || l.email }}</td>
              <td><span :class="['badge', accionBadge(l.accion)]">{{ l.accion.replace(/_/g,' ') }}</span></td>
              <td style="font-size:11px;color:var(--t3)">{{ l.entidad || '—' }}{{ l.entidad_id ? ' #' + l.entidad_id : '' }}</td>
              <td style="font-family:var(--fm);font-size:11px;color:var(--t3)">{{ l.ip || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { auditAPI } from '@/services/api'
const logs = ref([]), loading = ref(true)
const fmtFecha = f => f ? new Date(f).toLocaleString('es-SV', { dateStyle:'short', timeStyle:'short' }) : '—'
const accionBadge = a => { if (a.includes('login_fallido')) return 'badge-red'; if (a.includes('creado') || a.includes('exitoso')) return 'badge-green'; if (a.includes('actualizado') || a.includes('cambiado')) return 'badge-amber'; return 'badge-gray' }
onMounted(async () => { try { logs.value = await auditAPI.listar() } catch {} finally { loading.value = false } })
</script>
