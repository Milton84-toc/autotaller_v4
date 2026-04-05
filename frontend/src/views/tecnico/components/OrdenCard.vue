<template>
  <div class="orden-card" :class="{ urgente, 'esperando': orden.estado === 'esperando_repuestos' }">
    <div class="oc-header">
      <div class="oc-num">{{ orden.numero_orden }}</div>
      <span :class="['badge', estadoBadge(orden.estado)]">{{ estadoLabel(orden.estado) }}</span>
    </div>

    <div class="oc-vehicle">
      <div class="oc-vehicle-name">{{ orden.marca }} {{ orden.modelo }}</div>
      <div class="oc-vehicle-placa">{{ orden.placa }} · {{ orden.color || '' }}</div>
    </div>

    <div class="oc-cliente">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      {{ orden.cliente_nombre }}
    </div>

    <div class="oc-meta">
      <span :class="['badge', prioridadBadge(orden.prioridad)]">{{ orden.prioridad }}</span>
      <span class="oc-fecha">{{ fmtFecha(orden.creado_en) }}</span>
    </div>

    <div class="oc-actions">
      <RouterLink :to="'/tecnico/orden/' + orden.id" class="btn btn-primary btn-sm" style="flex:1;justify-content:center">
        Ver detalles
      </RouterLink>
      <div class="oc-estado-sel">
        <select @change="cambiarEstado($event.target.value)" :value="orden.estado" class="mini-sel">
          <option v-for="e in estadosDisponibles" :key="e.val" :value="e.val">{{ e.label }}</option>
        </select>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ordenesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'

const props = defineProps({ orden: Object, urgente: Boolean })
const emit = defineEmits(['cambio'])
const toast = useToast()

const estadosBadge = { recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-orange', en_reparacion:'badge-orange', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray', cancelado:'badge-red' }
const estadosLabel = { recibido:'Recibido', diagnostico:'Diagnóstico', esperando_repuestos:'Esperando repuestos', en_reparacion:'En reparación', terminado:'Terminado', listo_recoger:'Listo', entregado:'Entregado', cancelado:'Cancelado' }
const estadoBadge = e => estadosBadge[e] || 'badge-gray'
const estadoLabel = e => estadosLabel[e] || e
const prioridadBadge = p => ({ baja:'badge-blue', normal:'badge-gray', alta:'badge-amber', urgente:'badge-red' })[p] || 'badge-gray'
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : '—'

const estadosDisponibles = [
  { val:'diagnostico',         label:'→ En diagnóstico' },
  { val:'esperando_repuestos', label:'→ Esperando repuestos' },
  { val:'en_reparacion',       label:'→ En reparación' },
  { val:'terminado',           label:'→ Terminado' },
]

async function cambiarEstado(nuevoEstado) {
  if (!nuevoEstado || nuevoEstado === props.orden.estado) return
  try {
    await ordenesAPI.cambiarEstado(props.orden.id, { estado: nuevoEstado })
    toast.success('Estado actualizado')
    emit('cambio')
  } catch { toast.error('Error al cambiar estado') }
}
</script>

<style scoped>
.orden-card {
  background: var(--bg-2); border: 1px solid var(--border);
  border-radius: var(--r); padding: 14px;
  display: flex; flex-direction: column; gap: 10px;
  transition: all .15s;
}
.orden-card:hover { border-color: var(--border-2); }
.orden-card.urgente { border-color: rgba(224,80,80,.3); border-left: 3px solid var(--red); }
.orden-card.esperando { border-left: 3px solid var(--amber); }

.oc-header { display: flex; align-items: center; justify-content: space-between; }
.oc-num { font-family: var(--fd); font-size: 12px; font-weight: 800; color: var(--amber); letter-spacing: .05em; }

.oc-vehicle-name { font-weight: 700; font-size: 15px; color: var(--text); line-height: 1.2; }
.oc-vehicle-placa { font-family: var(--fd); font-size: 11px; color: var(--text-3); letter-spacing: .04em; margin-top: 2px; }

.oc-cliente { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-3); }

.oc-meta { display: flex; align-items: center; justify-content: space-between; }
.oc-fecha { font-size: 10px; color: var(--text-3); }

.oc-actions { display: flex; gap: 6px; margin-top: 2px; }
.mini-sel {
  background: var(--bg-3); border: 1px solid var(--border-2);
  color: var(--text-2); border-radius: var(--r-sm);
  padding: 6px 8px; font-family: var(--fd); font-size: 10px;
  font-weight: 700; text-transform: uppercase; letter-spacing: .04em;
  cursor: pointer; width: 100%;
}
.mini-sel:focus { border-color: var(--amber); outline: none; }
.oc-estado-sel { flex: 1; }
</style>
