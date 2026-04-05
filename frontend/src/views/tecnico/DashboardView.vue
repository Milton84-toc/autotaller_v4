<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Mi tablero</h1>
        <p class="page-subtitle">{{ ordenes.length }} órdenes asignadas</p>
      </div>
    </div>

    <!-- Stats del técnico -->
    <div class="tec-kpis">
      <div class="tkpi" :class="{ urgent: urgentes > 0 }">
        <div class="tkpi-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
        <div class="tkpi-body">
          <div class="tkpi-v">{{ activas }}</div>
          <div class="tkpi-l">Trabajos activos</div>
        </div>
      </div>
      <div class="tkpi red-kpi" v-if="urgentes > 0">
        <div class="tkpi-icon red-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </div>
        <div class="tkpi-body">
          <div class="tkpi-v" style="color:var(--red)">{{ urgentes }}</div>
          <div class="tkpi-l">Urgentes</div>
        </div>
      </div>
      <div class="tkpi">
        <div class="tkpi-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <div class="tkpi-body">
          <div class="tkpi-v">{{ terminados }}</div>
          <div class="tkpi-l">Terminados hoy</div>
        </div>
      </div>
      <div class="tkpi">
        <div class="tkpi-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </div>
        <div class="tkpi-body">
          <div class="tkpi-v">{{ totalCompletados }}</div>
          <div class="tkpi-l">Total completados</div>
        </div>
      </div>
    </div>

    <!-- Órdenes en curso agrupadas por prioridad -->
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px">
      <div class="spinner spinner-lg"></div>
    </div>

    <div v-else>
      <!-- Urgentes primero -->
      <div v-if="ordenesUrgentes.length" class="orden-group">
        <div class="og-title urgent-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>
          Urgentes — acción requerida
        </div>
        <div class="orden-cards">
          <OrdenCard v-for="o in ordenesUrgentes" :key="o.id" :orden="o" urgente @cambio="cargar" />
        </div>
      </div>

      <!-- Normales -->
      <div v-if="ordenesNormales.length" class="orden-group">
        <div class="og-title">En progreso</div>
        <div class="orden-cards">
          <OrdenCard v-for="o in ordenesNormales" :key="o.id" :orden="o" @cambio="cargar" />
        </div>
      </div>

      <!-- Sin asignadas -->
      <div v-if="!ordenes.length" class="empty-taller">
        <img src="https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?w=400&q=70&auto=format&fit=crop" alt="Taller vacío" class="empty-img" />
        <div class="empty-taller-title">Sin órdenes asignadas</div>
        <div class="empty-taller-sub">Cuando el administrador te asigne trabajo, aparecerá aquí</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { ordenesAPI } from '@/services/api'
import OrdenCard from '@/views/tecnico/components/OrdenCard.vue'

const auth = useAuthStore()
const ordenes = ref([])
const loading = ref(true)

const activas = computed(() => ordenes.value.filter(o => ['recibido','diagnostico','en_reparacion','esperando_repuestos'].includes(o.estado)).length)
const urgentes = computed(() => ordenes.value.filter(o => o.prioridad === 'urgente' && !['entregado','cancelado'].includes(o.estado)).length)
const terminados = computed(() => ordenes.value.filter(o => o.estado === 'terminado').length)
const totalCompletados = computed(() => ordenes.value.filter(o => ['terminado','listo_recoger','entregado'].includes(o.estado)).length)

const ordenesUrgentes = computed(() => ordenes.value.filter(o =>
  o.prioridad === 'urgente' && !['entregado','cancelado','terminado','listo_recoger'].includes(o.estado)
))
const ordenesNormales = computed(() => ordenes.value.filter(o =>
  o.prioridad !== 'urgente' && !['entregado','cancelado'].includes(o.estado)
))

async function cargar() {
  try {
    ordenes.value = await ordenesAPI.listar({ tecnico_id: auth.usuario?.id })
  } catch {} finally { loading.value = false }
}

onMounted(cargar)
</script>

<style scoped>
.tec-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 22px; }
.tkpi {
  background: var(--bg-2); border: 1px solid var(--border);
  border-radius: var(--r); padding: 16px;
  display: flex; align-items: center; gap: 13px;
  transition: border-color .15s;
}
.tkpi.urgent { border-color: var(--amber-bdr); background: var(--amber-dim); }
.tkpi.red-kpi { border-color: rgba(224,80,80,.25); background: var(--red-dim); }
.tkpi-icon { width: 36px; height: 36px; border-radius: 8px; background: var(--bg-4); display: flex; align-items: center; justify-content: center; color: var(--amber); flex-shrink: 0; }
.tkpi.red-kpi .tkpi-icon { background: rgba(224,80,80,.15); color: var(--red); }
.tkpi-v { font-family: var(--fd); font-size: 2rem; font-weight: 900; line-height: 1; }
.tkpi-l { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-top: 2px; }

.orden-group { margin-bottom: 22px; }
.og-title {
  font-family: var(--fd); font-size: 11px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .1em; color: var(--text-3);
  margin-bottom: 10px; display: flex; align-items: center; gap: 6px;
}
.urgent-title { color: var(--red); }

.orden-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }

.empty-taller { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 60px 20px; text-align: center; }
.empty-img { width: 200px; height: 130px; object-fit: cover; border-radius: var(--r); opacity: .4; }
.empty-taller-title { font-family: var(--fd); font-size: 1.1rem; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--text-2); }
.empty-taller-sub { font-size: 13px; color: var(--text-3); }

@media (max-width: 900px) { .tec-kpis { grid-template-columns: 1fr 1fr; } }
</style>
