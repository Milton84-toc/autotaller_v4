<template>
  <div class="page">
    <div class="page-header"><div><h1 class="page-title">Clientes</h1><p class="page-subtitle">Consulta de clientes y vehículos</p></div></div>
    <div class="card">
      <div class="card-header">
        <div class="search-wrap" style="flex:1;max-width:340px">
          <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="q" placeholder="Nombre, teléfono, placa..." @input="buscar" />
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nombre</th><th>Teléfono</th><th>Email</th><th>Vehículos</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="4" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!clientes.length"><td colspan="4"><div class="empty-state"><span class="empty-title">Sin resultados</span></div></td></tr>
            <tr v-for="c in clientes" :key="c.id">
              <td style="font-weight:600;color:var(--text)">{{ c.nombre }}</td>
              <td>{{ c.telefono }}</td>
              <td style="font-size:12px;color:var(--text-3)">{{ c.email || '—' }}</td>
              <td><span class="badge badge-blue">{{ c.total_vehiculos }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { clientesAPI } from '@/services/api'
const clientes = ref([]), loading = ref(true), q = ref('')
let timer
function buscar() { clearTimeout(timer); timer = setTimeout(async () => { try { clientes.value = await clientesAPI.listar({ q: q.value }) } catch {} }, 300) }
onMounted(async () => { try { clientes.value = await clientesAPI.listar() } catch {} finally { loading.value = false } })
</script>
