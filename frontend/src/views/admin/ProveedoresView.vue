<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Proveedores</h1><p class="page-subtitle">Gestión de compras y suministros</p></div>
      <button class="btn btn-primary" @click="showModal = true">Nuevo proveedor</button>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else class="prov-grid">
      <div v-for="p in proveedores" :key="p.id" class="prov-card">
        <div class="pv-inicial">{{ p.nombre.charAt(0) }}</div>
        <div class="pv-info">
          <div class="pv-nombre">{{ p.nombre }}</div>
          <div class="pv-contacto">{{ p.contacto || '—' }}</div>
          <div class="pv-tel">{{ p.telefono }}</div>
          <div class="pv-tags">
            <span class="badge badge-blue">{{ p.total_productos }} repuestos</span>
            <span class="badge badge-gray">{{ p.tiempo_entrega_dias }}d entrega</span>
          </div>
        </div>
      </div>
      <div v-if="!proveedores.length" class="empty-state" style="grid-column:1/-1"><span class="empty-title">Sin proveedores registrados</span></div>
    </div>
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header"><h3>Nuevo proveedor</h3><button class="btn btn-ghost btn-sm" @click="showModal = false">✕</button></div>
        <div class="modal-body">
          <div class="form-grid form-grid-2">
            <div class="form-group" style="grid-column:1/-1"><label>Empresa *</label><input v-model="form.nombre" placeholder="AutoParts SV" /></div>
            <div class="form-group"><label>Contacto</label><input v-model="form.contacto" /></div>
            <div class="form-group"><label>Teléfono</label><input v-model="form.telefono" /></div>
            <div class="form-group"><label>Email</label><input v-model="form.email" type="email" /></div>
            <div class="form-group"><label>Tiempo entrega (días)</label><input v-model.number="form.tiempo_entrega_dias" type="number" min="1" /></div>
            <div class="form-group" style="grid-column:1/-1"><label>Dirección</label><input v-model="form.direccion" /></div>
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
import { proveedoresAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const proveedores = ref([]), loading = ref(true), act = ref(false), showModal = ref(false)
const form = ref({ nombre:'', contacto:'', telefono:'', email:'', direccion:'', tiempo_entrega_dias:1 })
async function cargar() { try { proveedores.value = await proveedoresAPI.listar() } catch {} finally { loading.value = false } }
async function guardar() {
  act.value = true
  try { await proveedoresAPI.crear(form.value); toast.success('Proveedor creado'); showModal.value = false; form.value = { nombre:'', contacto:'', telefono:'', email:'', direccion:'', tiempo_entrega_dias:1 }; await cargar() }
  catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
<style scoped>
.prov-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px,1fr)); gap: 14px; }
.prov-card { background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); padding: 18px; display: flex; gap: 14px; align-items: flex-start; transition: all .15s; }
.prov-card:hover { border-color: var(--border-2); transform: translateY(-1px); }
.pv-inicial { width: 42px; height: 42px; border-radius: 10px; background: var(--amber-dim); border: 1px solid var(--amber-bdr); display: flex; align-items: center; justify-content: center; font-family: var(--fd); font-size: 1.1rem; font-weight: 800; color: var(--amber); flex-shrink: 0; }
.pv-nombre { font-family: var(--fd); font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; margin-bottom: 2px; }
.pv-contacto, .pv-tel { font-size: 11px; color: var(--text-3); }
.pv-tags { display: flex; gap: 5px; margin-top: 8px; flex-wrap: wrap; }
</style>
