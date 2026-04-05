<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Mis órdenes</h1>
        <p class="page-subtitle">{{ ordenes.length }} órdenes asignadas a ti</p>
      </div>
    </div>

    <div class="filtros-bar">
      <div class="search-wrap" style="flex:1;max-width:300px">
        <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="q" placeholder="Placa, cliente..." />
      </div>
      <div class="estado-chips">
        <button v-for="e in filtroOpts" :key="e.val" class="e-chip" :class="{ active: filtro === e.val }" @click="filtro = filtro === e.val ? '' : e.val">{{ e.label }}</button>
      </div>
    </div>

    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>

    <div v-else-if="!filtradas.length" class="empty-state">
      <span class="empty-title">Sin órdenes que coincidan</span>
    </div>

    <div v-else class="orden-cards-grid">
      <OrdenCard v-for="o in filtradas" :key="o.id" :orden="o" :urgente="o.prioridad === 'urgente'" @cambio="cargar" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { ordenesAPI } from '@/services/api'
import OrdenCard from './components/OrdenCard.vue'

const auth = useAuthStore()
const ordenes = ref([]), loading = ref(true), q = ref(''), filtro = ref('')

const filtroOpts = [
  { val: 'recibido', label: 'Recibido' },
  { val: 'diagnostico', label: 'Diagnóstico' },
  { val: 'en_reparacion', label: 'En reparación' },
  { val: 'terminado', label: 'Terminado' },
]

const filtradas = computed(() => ordenes.value.filter(o => {
  const sq = q.value.toLowerCase()
  return (!sq || o.placa?.toLowerCase().includes(sq) || o.cliente_nombre?.toLowerCase().includes(sq) || o.numero_orden?.toLowerCase().includes(sq)) &&
         (!filtro.value || o.estado === filtro.value)
}))

async function cargar() { try { ordenes.value = await ordenesAPI.listar({ tecnico_id: auth.usuario?.id }) } catch {} finally { loading.value = false } }
onMounted(cargar)
</script>

<style scoped>
.filtros-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
.estado-chips { display: flex; gap: 5px; flex-wrap: wrap; }
.e-chip { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; padding: 5px 11px; border-radius: 99px; border: 1px solid var(--border-2); background: transparent; color: var(--text-3); cursor: pointer; transition: all .12s; }
.e-chip:hover, .e-chip.active { background: var(--amber-dim); color: var(--amber); border-color: var(--amber-bdr); }
.orden-cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
</style>
