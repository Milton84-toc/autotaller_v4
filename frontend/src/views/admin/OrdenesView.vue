<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Órdenes de Trabajo</h1>
        <p class="page-subtitle">{{ ordenes.length }} órdenes registradas</p>
      </div>
      <RouterLink to="/recepcion" class="btn btn-primary">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nueva Orden
      </RouterLink>
    </div>

    <!-- Filtros -->
    <div class="filtros-bar">
      <div class="search-wrap" style="flex:1;max-width:340px">
        <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="q" placeholder="Placa, cliente, número..." />
      </div>
      <div class="estado-chips">
        <button v-for="e in estadosFiltro" :key="e.val"
          class="e-chip" :class="{ active: estadoFiltro === e.val }"
          @click="estadoFiltro = estadoFiltro === e.val ? '' : e.val">
          {{ e.label }}
        </button>
      </div>
      <div class="vista-btns">
        <button class="btn btn-ghost btn-sm" :class="{ 'btn-primary': vista === 'lista' }" @click="vista = 'lista'">Lista</button>
        <button class="btn btn-ghost btn-sm" :class="{ 'btn-primary': vista === 'kanban' }" @click="vista = 'kanban'">Kanban</button>
      </div>
    </div>

    <!-- Lista -->
    <div v-if="vista === 'lista'" class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Orden</th><th>Vehículo</th><th>Cliente</th>
              <th>Técnico</th><th>Estado</th><th>Prioridad</th>
              <th>Total Est.</th><th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" style="text-align:center;padding:40px">
                <div class="spinner" style="margin:0 auto"></div>
              </td>
            </tr>
            <tr v-else-if="!filtradas.length">
              <td colspan="8">
                <div class="empty-state">
                  <span class="empty-title">Sin órdenes que coincidan</span>
                </div>
              </td>
            </tr>
            <tr v-for="o in filtradas" :key="o.id" style="cursor:pointer"
              @click="$router.push('/ordenes/' + o.id)">
              <td>
                <span style="font-family:var(--fd);font-weight:800;font-size:12px;color:var(--amber)">
                  {{ o.numero_orden }}
                </span>
              </td>
              <td>
                <div style="font-weight:600;color:var(--text);font-size:13px">{{ o.marca }} {{ o.modelo }}</div>
                <div style="font-size:11px;color:var(--text-3)">{{ o.placa }}</div>
              </td>
              <td style="font-size:13px">{{ o.cliente_nombre }}</td>
              <td style="font-size:12px;color:var(--text-3)">{{ o.tecnico_nombre || '—' }}</td>
              <td><span :class="['badge', estadoBadge(o.estado)]">{{ estadoLabel(o.estado) }}</span></td>
              <td><span :class="['badge', prioridadBadge(o.prioridad)]">{{ o.prioridad }}</span></td>
              <td style="font-family:var(--fd);font-weight:700">${{ fmt(o.pres_total) }}</td>
              <td style="font-size:11px;color:var(--text-3)">{{ fmtFecha(o.creado_en) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Kanban -->
    <div v-else class="kanban">
      <div v-for="col in columnas" :key="col.estado" class="k-col">
        <div class="k-col-header">
          <span :class="['badge', col.badge]">{{ col.label }}</span>
          <span class="k-count">{{ byEstado(col.estado).length }}</span>
        </div>
        <div class="k-cards">
          <div v-for="o in byEstado(col.estado)" :key="o.id"
            class="k-card" @click="$router.push('/ordenes/' + o.id)">
            <div class="k-card-top">
              <span style="font-family:var(--fd);font-size:10px;font-weight:800;color:var(--amber)">{{ o.numero_orden }}</span>
              <span :class="['badge', prioridadBadge(o.prioridad)]">{{ o.prioridad }}</span>
            </div>
            <div style="font-weight:600;font-size:13px;margin:4px 0 2px">{{ o.marca }} {{ o.modelo }}</div>
            <div style="font-size:11px;color:var(--text-3)">{{ o.placa }}</div>
            <div style="font-size:11px;color:var(--text-3);margin-top:3px">{{ o.cliente_nombre }}</div>
            <div v-if="o.tecnico_nombre" style="font-size:11px;color:var(--text-3)">{{ o.tecnico_nombre }}</div>
            <div style="font-size:10px;color:var(--text-3);margin-top:6px">{{ fmtFecha(o.creado_en) }}</div>
          </div>
          <div v-if="!byEstado(col.estado).length" class="k-empty">Sin órdenes</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ordenesAPI } from '@/services/api'

const ordenes = ref([]), loading = ref(true), q = ref(''), estadoFiltro = ref(''), vista = ref('lista')

const estadosFiltro = [
  { val: 'recibido', label: 'Recibido' },
  { val: 'diagnostico', label: 'Diagnóstico' },
  { val: 'esperando_repuestos', label: 'Esperando' },
  { val: 'en_reparacion', label: 'En reparación' },
  { val: 'terminado', label: 'Terminado' },
  { val: 'listo_recoger', label: 'Listo' },
]
const columnas = [
  { estado: 'recibido',           label: 'Recibido',          badge: 'badge-blue' },
  { estado: 'diagnostico',        label: 'Diagnóstico',       badge: 'badge-amber' },
  { estado: 'esperando_repuestos',label: 'Esp. Repuestos',    badge: 'badge-orange' },
  { estado: 'en_reparacion',      label: 'En Reparación',     badge: 'badge-orange' },
  { estado: 'terminado',          label: 'Terminado',         badge: 'badge-green' },
  { estado: 'listo_recoger',      label: 'Listo p/Recoger',   badge: 'badge-green' },
]

const filtradas = computed(() => ordenes.value.filter(o => {
  const sq = q.value.toLowerCase()
  const mq = !sq || o.numero_orden?.toLowerCase().includes(sq) || o.placa?.toLowerCase().includes(sq) || o.cliente_nombre?.toLowerCase().includes(sq)
  return mq && (!estadoFiltro.value || o.estado === estadoFiltro.value)
}))
const byEstado = e => filtradas.value.filter(o => o.estado === e)

const fmt = v => v ? '$' + Number(v).toLocaleString('es-SV', { minimumFractionDigits: 2 }) : '—'
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' }) : '—'
const estadoBadge  = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-orange', en_reparacion:'badge-orange', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray', cancelado:'badge-red' })[e] || 'badge-gray'
const estadoLabel  = e => ({ recibido:'Recibido', diagnostico:'Diagnóstico', esperando_repuestos:'Esp. Repuestos', en_reparacion:'En Reparación', terminado:'Terminado', listo_recoger:'Listo', entregado:'Entregado', cancelado:'Cancelado' })[e] || e
const prioridadBadge = p => ({ baja:'badge-blue', normal:'badge-gray', alta:'badge-amber', urgente:'badge-red' })[p] || 'badge-gray'

onMounted(async () => { try { ordenes.value = await ordenesAPI.listar() } catch {} finally { loading.value = false } })
</script>

<style scoped>
.filtros-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
.estado-chips { display: flex; gap: 5px; flex-wrap: wrap; }
.e-chip { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; padding: 5px 11px; border-radius: 99px; border: 1px solid var(--border-2); background: transparent; color: var(--text-3); cursor: pointer; transition: all .12s; }
.e-chip:hover, .e-chip.active { background: var(--amber-dim); color: var(--amber); border-color: var(--amber-bdr); }
.vista-btns { display: flex; gap: 4px; margin-left: auto; }
.kanban { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 12px; min-height: 500px; }
.k-col { min-width: 210px; max-width: 210px; display: flex; flex-direction: column; gap: 7px; }
.k-col-header { display: flex; align-items: center; justify-content: space-between; padding: 4px 0; }
.k-count { font-family: var(--fd); font-weight: 800; font-size: 13px; color: var(--text-3); }
.k-cards { display: flex; flex-direction: column; gap: 7px; }
.k-card { background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); padding: 11px; cursor: pointer; transition: all .12s; }
.k-card:hover { border-color: var(--border-2); transform: translateY(-1px); box-shadow: var(--shadow); }
.k-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; }
.k-empty { text-align: center; padding: 18px; color: var(--text-3); font-size: 11px; border: 1px dashed var(--border); border-radius: var(--r); }
</style>
