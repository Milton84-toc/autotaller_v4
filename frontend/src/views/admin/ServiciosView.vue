<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Catálogo de servicios</h1><p class="page-sub">Servicios disponibles para clientes</p></div>
      <button class="btn btn-primary" @click="showModal = true">Agregar servicio</button>
    </div>
    <div class="servicios-grid">
      <div v-for="s in servicios" :key="s.id" class="srv-card">
        <div class="srv-cat">{{ s.categoria }}</div>
        <div class="srv-name">{{ s.nombre }}</div>
        <div class="srv-desc" v-if="s.descripcion">{{ s.descripcion }}</div>
        <div class="srv-footer">
          <div class="srv-precio">
            <span v-if="s.precio_base">${{ fmt(s.precio_base) }}</span>
            <span v-if="s.precio_max" class="srv-hasta"> — ${{ fmt(s.precio_max) }}</span>
          </div>
          <div class="srv-dur" v-if="s.duracion_estimada_horas">{{ s.duracion_estimada_horas }}h est.</div>
        </div>
        <span v-if="s.popular" class="badge badge-or" style="position:absolute;top:10px;right:10px">Popular</span>
      </div>
      <div v-if="!servicios.length && !loading" class="empty-state" style="grid-column:1/-1"><span class="empty-title">Sin servicios en catálogo</span></div>
    </div>

    <div v-if="showModal" class="overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header"><h3>Nuevo servicio</h3><button class="btn btn-ghost btn-sm btn-icon" @click="showModal = false"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
        <div class="modal-body">
          <div class="form-grid" style="gap:12px">
            <div class="form-group" style="grid-column:1/-1"><label>Nombre *</label><input v-model="form.nombre" /></div>
            <div class="form-group"><label>Categoría</label><input v-model="form.categoria" placeholder="Mantenimiento, Motor..." /></div>
            <div class="form-group"><label>Duración (horas)</label><input v-model.number="form.duracion_estimada_horas" type="number" step="0.5" /></div>
            <div class="form-group"><label>Precio mínimo ($)</label><input v-model.number="form.precio_base" type="number" /></div>
            <div class="form-group"><label>Precio máximo ($)</label><input v-model.number="form.precio_max" type="number" /></div>
            <div class="form-group" style="grid-column:1/-1"><label>Descripción</label><textarea v-model="form.descripcion" rows="3"></textarea></div>
            <label class="check-label"><input type="checkbox" v-model="form.popular" /><span>Marcar como popular</span></label>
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
import { serviciosAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const servicios = ref([]), loading = ref(true), act = ref(false), showModal = ref(false)
const form = ref({ nombre:'', categoria:'', descripcion:'', precio_base:'', precio_max:'', duracion_estimada_horas:'', popular:false })
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
async function cargar() { try { servicios.value = await serviciosAPI.listar() } catch {} finally { loading.value = false } }
async function guardar() {
  act.value = true
  try { await serviciosAPI.crear(form.value); toast.success('Servicio creado'); showModal.value = false; form.value = { nombre:'', categoria:'', descripcion:'', precio_base:'', precio_max:'', duracion_estimada_horas:'', popular:false }; await cargar() }
  catch (e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
<style scoped>
.servicios-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:14px; }
.srv-card { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); padding:16px; position:relative; transition:border-color .15s; }
.srv-card:hover { border-color:var(--b2); }
.srv-cat { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.1em; color:var(--or-2); margin-bottom:6px; }
.srv-name { font-size:14px; font-weight:700; margin-bottom:6px; }
.srv-desc { font-size:11px; color:var(--t3); line-height:1.5; margin-bottom:10px; }
.srv-footer { display:flex; align-items:center; justify-content:space-between; padding-top:10px; border-top:1px solid var(--b1); }
.srv-precio { font-size:14px; font-weight:800; color:var(--t1); font-family:var(--fm); }
.srv-hasta { font-weight:400; color:var(--t3); }
.srv-dur { font-size:11px; color:var(--t3); }
.check-label { display:flex; align-items:center; gap:8px; font-size:12px; color:var(--t2); cursor:pointer; text-transform:none; letter-spacing:normal; }
.check-label input { width:15px; height:15px; accent-color:var(--or); }
</style>
