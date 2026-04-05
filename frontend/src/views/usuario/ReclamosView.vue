<template>
  <div>
    <div class="page-header" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px">
      <div><h1 class="page-title" style="font-size:1.7rem;font-weight:800">Mis reclamos</h1><p style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--t3)">Apelaciones y solicitudes de atención</p></div>
      <button class="btn btn-primary" @click="showModal = true">Nuevo reclamo</button>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else-if="!reclamos.length" class="empty-state"><span class="empty-title">Sin reclamos registrados</span><span style="font-size:12px;color:var(--t3)">Si tienes algún problema con un servicio, puedes registrar un reclamo aquí</span></div>
    <div v-else class="reclamos-list">
      <div v-for="r in reclamos" :key="r.id" class="recl-card">
        <div class="rc-header">
          <span class="rc-num">{{ r.numero_reclamo }}</span>
          <span :class="['badge', estBadge(r.estado)]">{{ r.estado.replace(/_/g,' ') }}</span>
        </div>
        <div class="rc-tipo"><span :class="['badge', tipoBadge(r.tipo)]">{{ r.tipo }}</span></div>
        <p class="rc-desc">{{ r.descripcion }}</p>
        <div v-if="r.respuesta" class="rc-respuesta">
          <div class="rcr-label">Respuesta del taller</div>
          <p>{{ r.respuesta }}</p>
        </div>
        <div class="rc-fecha">{{ fmtFecha(r.creado_en) }}</div>
      </div>
    </div>

    <div v-if="showModal" class="overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header"><h3>Nuevo reclamo</h3><button class="btn btn-ghost btn-sm btn-icon" @click="showModal = false"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
        <div class="modal-body">
          <div class="form-grid" style="gap:12px">
            <div class="form-group"><label>Tipo de reclamo</label>
              <select v-model="form.tipo">
                <option value="calidad">Calidad del trabajo</option>
                <option value="tiempo">Tiempo de entrega</option>
                <option value="cobro">Error en cobro</option>
                <option value="garantia">Garantía</option>
                <option value="trato">Trato del personal</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div class="form-group"><label>Prioridad</label>
              <select v-model="form.prioridad"><option value="baja">Baja</option><option value="normal">Normal</option><option value="alta">Alta</option><option value="urgente">Urgente</option></select>
            </div>
            <div class="form-group" style="grid-column:1/-1">
              <label>Descripción detallada *</label>
              <textarea v-model="form.descripcion" rows="5" placeholder="Describe con detalle el problema, incluyendo fechas, montos o cualquier información relevante..."></textarea>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showModal = false">Cancelar</button>
          <button class="btn btn-primary" @click="crear" :disabled="act || !form.descripcion"><span v-if="act" class="spinner"></span>Enviar reclamo</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { reclamosAPI, clientesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const reclamos = ref([]), loading = ref(true), act = ref(false), showModal = ref(false)
const clienteId = ref(null)
const form = ref({ tipo:'calidad', descripcion:'', prioridad:'normal' })
const estBadge = e => ({ recibido:'badge-blue', en_proceso:'badge-amber', resuelto:'badge-green', cerrado:'badge-gray', rechazado:'badge-red' })[e] || 'badge-gray'
const tipoBadge = t => ({ calidad:'badge-amber', tiempo:'badge-blue', cobro:'badge-red', garantia:'badge-green', trato:'badge-amber', otro:'badge-gray' })[t] || 'badge-gray'
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { dateStyle:'medium' }) : '—'
async function cargar() {
  try {
    const perfil = await clientesAPI.miPerfil()
    clienteId.value = perfil?.id
    if (clienteId.value) reclamos.value = await reclamosAPI.listar({ cliente_id: clienteId.value })
  } catch {} finally { loading.value = false }
}
async function crear() {
  act.value = true
  try { await reclamosAPI.crear({ ...form.value, cliente_id: clienteId.value }); toast.success('Reclamo enviado. Te contactaremos pronto.'); showModal.value = false; form.value = { tipo:'calidad', descripcion:'', prioridad:'normal' }; await cargar() }
  catch (e) { toast.error(e?.error || 'Error al enviar reclamo') } finally { act.value = false }
}
onMounted(cargar)
</script>
<style scoped>
.reclamos-list { display:flex; flex-direction:column; gap:10px; }
.recl-card { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); padding:16px; }
.rc-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
.rc-num { font-family:var(--fm); font-size:11px; font-weight:700; color:var(--or-2); letter-spacing:.04em; }
.rc-tipo { margin-bottom:8px; }
.rc-desc { font-size:13px; color:var(--t2); line-height:1.6; margin-bottom:8px; }
.rc-respuesta { background:var(--green-dim); border:1px solid rgba(62,168,110,.2); border-radius:var(--rs); padding:10px 12px; margin-bottom:8px; }
.rcr-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.07em; color:var(--green); margin-bottom:5px; }
.rc-respuesta p { font-size:12px; color:var(--t2); line-height:1.5; }
.rc-fecha { font-size:10px; color:var(--t3); }
</style>
