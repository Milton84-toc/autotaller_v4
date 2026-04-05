<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Vehículos</h1><p class="page-subtitle">Registro y historial por vehículo</p></div>
      <button class="btn btn-primary" @click="showModal = true">Registrar vehículo</button>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="search-wrap" style="flex:1;max-width:340px">
          <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="q" placeholder="Placa, marca, modelo..." @input="buscar" />
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Placa</th><th>Vehículo</th><th>Año</th><th>VIN</th><th>Cliente</th><th>Km</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!vehiculos.length"><td colspan="6"><div class="empty-state"><span class="empty-title">Sin vehículos</span></div></td></tr>
            <tr v-for="v in vehiculos" :key="v.id">
              <td><span style="font-family:var(--fd);font-weight:800;color:var(--amber);font-size:12px">{{ v.placa }}</span></td>
              <td>
                <div style="font-weight:600;color:var(--text);font-size:13px">{{ v.marca }} {{ v.modelo }}</div>
                <div style="font-size:11px;color:var(--text-3)">{{ v.color }} · {{ v.tipo }}</div>
              </td>
              <td>{{ v.anio }}</td>
              <td style="font-size:11px;color:var(--text-3);font-family:monospace">{{ v.vin ? v.vin.slice(-8) : '—' }}</td>
              <td style="font-size:13px">{{ v.cliente_nombre }}</td>
              <td style="font-size:12px;color:var(--text-3)">{{ v.kilometraje ? v.kilometraje.toLocaleString() + ' km' : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal modal-lg">
        <div class="modal-header"><h3>Registrar vehículo</h3><button class="btn btn-ghost btn-sm" @click="showModal = false">✕</button></div>
        <div class="modal-body">
          <div class="form-group" style="margin-bottom:12px">
            <label>Cliente *</label>
            <input v-model="cSearch" placeholder="Buscar cliente..." @input="buscCli" />
            <div v-if="cSug.length" style="background:var(--bg-3);border:1px solid var(--border-2);border-radius:var(--r-sm);margin-top:4px">
              <div v-for="c in cSug" :key="c.id" @click="selCli(c)" style="padding:9px 13px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--border)">{{ c.nombre }} — {{ c.telefono }}</div>
            </div>
            <div v-if="cSel" style="font-size:12px;color:var(--green);margin-top:4px">{{ cSel.nombre }}</div>
          </div>
          <div class="form-grid form-grid-3">
            <div class="form-group"><label>Marca *</label><input v-model="form.marca" /></div>
            <div class="form-group"><label>Modelo *</label><input v-model="form.modelo" /></div>
            <div class="form-group"><label>Año *</label><input v-model.number="form.anio" type="number" /></div>
            <div class="form-group"><label>Placa *</label><input v-model="form.placa" style="text-transform:uppercase" /></div>
            <div class="form-group"><label>VIN</label><input v-model="form.vin" /></div>
            <div class="form-group"><label>Color</label><input v-model="form.color" /></div>
            <div class="form-group"><label>Tipo</label>
              <select v-model="form.tipo">
                <option value="sedan">Sedán</option><option value="suv">SUV</option><option value="pickup">Pickup</option><option value="moto">Moto</option><option value="camion">Camión</option><option value="otro">Otro</option>
              </select>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showModal = false">Cancelar</button>
          <button class="btn btn-primary" @click="guardar" :disabled="act"><span v-if="act" class="spinner"></span>Guardar</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { vehiculosAPI, clientesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const vehiculos = ref([]), loading = ref(true), act = ref(false), showModal = ref(false), q = ref('')
const cSearch = ref(''), cSug = ref([]), cSel = ref(null)
const form = ref({ marca:'', modelo:'', anio:new Date().getFullYear(), placa:'', vin:'', color:'', tipo:'sedan' })
let timer
function buscar() { clearTimeout(timer); timer = setTimeout(async () => { vehiculos.value = await vehiculosAPI.listar({ q: q.value }) }, 300) }
function buscCli() { clearTimeout(timer); timer = setTimeout(async () => { if (cSearch.value.length > 1) cSug.value = (await clientesAPI.listar({ q: cSearch.value })).slice(0,5) }, 300) }
function selCli(c) { cSel.value = c; cSearch.value = c.nombre; cSug.value = [] }
async function cargar() { try { vehiculos.value = await vehiculosAPI.listar() } catch {} finally { loading.value = false } }
async function guardar() {
  if (!cSel.value) { toast.error('Selecciona un cliente'); return }
  act.value = true
  try { await vehiculosAPI.crear({ ...form.value, cliente_id: cSel.value.id }); toast.success('Vehículo registrado'); showModal.value = false; cSel.value = null; cSearch.value = ''; form.value = { marca:'', modelo:'', anio:new Date().getFullYear(), placa:'', vin:'', color:'', tipo:'sedan' }; await cargar() }
  catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
