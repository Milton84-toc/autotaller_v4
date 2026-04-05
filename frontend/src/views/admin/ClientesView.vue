<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Clientes</h1><p class="page-subtitle">{{ clientes.length }} clientes registrados</p></div>
      <button class="btn btn-primary" @click="showModal = true">Nuevo cliente</button>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="search-wrap" style="flex:1;max-width:340px">
          <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="q" placeholder="Nombre, teléfono, email..." @input="buscar" />
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nombre</th><th>Teléfono</th><th>Email</th><th>DUI</th><th>Vehículos</th><th>Acciones</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!clientes.length"><td colspan="6"><div class="empty-state"><span class="empty-title">Sin clientes registrados</span></div></td></tr>
            <tr v-for="c in clientes" :key="c.id">
              <td style="font-weight:600;color:var(--text)">{{ c.nombre }}</td>
              <td>{{ c.telefono }}</td>
              <td style="font-size:12px">{{ c.email || '—' }}</td>
              <td style="font-size:12px;color:var(--text-3)">{{ c.dui || '—' }}</td>
              <td><span class="badge badge-blue">{{ c.total_vehiculos }}</span></td>
              <td><button class="btn btn-ghost btn-sm" @click="editar(c)">Editar</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-if="showModal" class="modal-overlay" @click.self="cerrar">
      <div class="modal">
        <div class="modal-header"><h3>{{ editId ? 'Editar' : 'Nuevo' }} cliente</h3><button class="btn btn-ghost btn-sm" @click="cerrar">✕</button></div>
        <div class="modal-body">
          <div class="form-grid form-grid-2">
            <div class="form-group" style="grid-column:1/-1"><label>Nombre *</label><input v-model="form.nombre" /></div>
            <div class="form-group"><label>Teléfono *</label><input v-model="form.telefono" /></div>
            <div class="form-group"><label>Email</label><input v-model="form.email" type="email" /></div>
            <div class="form-group"><label>DUI</label><input v-model="form.dui" /></div>
            <div class="form-group"><label>NIT</label><input v-model="form.nit" /></div>
            <div class="form-group" style="grid-column:1/-1"><label>Dirección</label><input v-model="form.direccion" /></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
          <button class="btn btn-primary" @click="guardar" :disabled="act"><span v-if="act" class="spinner"></span>Guardar</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { clientesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const clientes = ref([]), loading = ref(true), act = ref(false), showModal = ref(false), editId = ref(null), q = ref('')
const form = ref({ nombre:'', telefono:'', email:'', dui:'', nit:'', direccion:'' })
let timer
function buscar() { clearTimeout(timer); timer = setTimeout(async () => { try { clientes.value = await clientesAPI.listar({ q: q.value }) } catch {} }, 300) }
async function cargar() { try { clientes.value = await clientesAPI.listar() } catch {} finally { loading.value = false } }
function editar(c) { editId.value = c.id; form.value = { nombre:c.nombre, telefono:c.telefono, email:c.email||'', dui:c.dui||'', nit:c.nit||'', direccion:c.direccion||'' }; showModal.value = true }
function cerrar() { showModal.value = false; editId.value = null; form.value = { nombre:'', telefono:'', email:'', dui:'', nit:'', direccion:'' } }
async function guardar() {
  act.value = true
  try {
    if (editId.value) await clientesAPI.actualizar(editId.value, form.value)
    else await clientesAPI.crear(form.value)
    toast.success(editId.value ? 'Cliente actualizado' : 'Cliente creado')
    cerrar(); await cargar()
  } catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
