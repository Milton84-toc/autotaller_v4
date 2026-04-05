<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Reclamos</h1><p class="page-sub">{{ reclamos.length }} reclamos registrados</p></div>
    </div>
    <div class="filtros-bar">
      <div class="search-wrap" style="flex:1;max-width:320px">
        <svg class="si" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="q" placeholder="Cliente, número..." />
      </div>
      <div class="chips">
        <button v-for="e in estados" :key="e.val" class="chip" :class="{ active: filtroEstado === e.val }" @click="filtroEstado = filtroEstado === e.val ? '' : e.val">{{ e.label }}</button>
      </div>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>N° Reclamo</th><th>Cliente</th><th>Tipo</th><th>Estado</th><th>Prioridad</th><th>Fecha</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="7" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!filtrados.length"><td colspan="7"><div class="empty-state"><span class="empty-title">Sin reclamos</span></div></td></tr>
            <tr v-for="r in filtrados" :key="r.id">
              <td><span style="font-family:var(--fm);font-size:11px;color:var(--or-2)">{{ r.numero_reclamo }}</span></td>
              <td style="font-weight:600;color:var(--t1)">{{ r.cliente_nombre }}</td>
              <td><span class="badge badge-gray">{{ r.tipo }}</span></td>
              <td><span :class="['badge', estBadge(r.estado)]">{{ r.estado.replace(/_/g,' ') }}</span></td>
              <td><span :class="['badge', prioBadge(r.prioridad)]">{{ r.prioridad }}</span></td>
              <td style="font-size:11px;color:var(--t3)">{{ fmtFecha(r.creado_en) }}</td>
              <td><button class="btn btn-ghost btn-sm" @click="abrirResponder(r)">Responder</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal responder -->
    <div v-if="showModal" class="overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>Reclamo {{ reclamoActivo?.numero_reclamo }}</h3>
          <button class="btn btn-ghost btn-sm btn-icon" @click="showModal = false">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="recl-desc">
            <div class="rd-label">Descripción del reclamo</div>
            <p>{{ reclamoActivo?.descripcion }}</p>
          </div>
          <div class="form-grid" style="gap:12px;margin-top:14px">
            <div class="form-group">
              <label>Nuevo estado</label>
              <select v-model="respForm.estado">
                <option value="recibido">Recibido</option>
                <option value="en_proceso">En proceso</option>
                <option value="resuelto">Resuelto</option>
                <option value="cerrado">Cerrado</option>
                <option value="rechazado">Rechazado</option>
              </select>
            </div>
            <div class="form-group" style="grid-column:1/-1">
              <label>Respuesta al cliente *</label>
              <textarea v-model="respForm.respuesta" rows="4" placeholder="Explica la resolución o acción tomada..."></textarea>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showModal = false">Cancelar</button>
          <button class="btn btn-primary" @click="enviarRespuesta" :disabled="act"><span v-if="act" class="spinner"></span>Enviar respuesta</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { reclamosAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const reclamos = ref([]), loading = ref(true), act = ref(false)
const q = ref(''), filtroEstado = ref(''), showModal = ref(false), reclamoActivo = ref(null)
const respForm = ref({ estado: 'en_proceso', respuesta: '' })
const estados = [{ val:'recibido', label:'Recibido' }, { val:'en_proceso', label:'En proceso' }, { val:'resuelto', label:'Resuelto' }]
const estBadge = e => ({ recibido:'badge-blue', en_proceso:'badge-amber', resuelto:'badge-green', cerrado:'badge-gray', rechazado:'badge-red' })[e] || 'badge-gray'
const prioBadge = p => ({ baja:'badge-blue', normal:'badge-gray', alta:'badge-amber', urgente:'badge-red' })[p] || 'badge-gray'
const filtrados = computed(() => reclamos.value.filter(r => {
  const sq = q.value.toLowerCase()
  return (!sq || r.cliente_nombre?.toLowerCase().includes(sq) || r.numero_reclamo?.toLowerCase().includes(sq)) && (!filtroEstado.value || r.estado === filtroEstado.value)
}))
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { dateStyle:'medium' }) : '—'
async function cargar() { try { reclamos.value = await reclamosAPI.listar() } catch {} finally { loading.value = false } }
function abrirResponder(r) { reclamoActivo.value = r; respForm.value = { estado: r.estado, respuesta: r.respuesta || '' }; showModal.value = true }
async function enviarRespuesta() {
  if (!respForm.value.respuesta) { toast.error('Escribe una respuesta'); return }
  act.value = true
  try { await reclamosAPI.responder(reclamoActivo.value.id, respForm.value); toast.success('Respuesta enviada'); showModal.value = false; await cargar() }
  catch (e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
<style scoped>
.filtros-bar { display:flex; align-items:center; gap:10px; margin-bottom:16px; flex-wrap:wrap; }
.chips { display:flex; gap:5px; flex-wrap:wrap; }
.chip { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.05em; padding:5px 11px; border-radius:99px; border:1px solid var(--b2); background:transparent; color:var(--t3); cursor:pointer; transition:all .12s; }
.chip.active { background:var(--or-dim); color:var(--or-2); border-color:var(--or-bdr); }
.recl-desc { background:var(--s3); border:1px solid var(--b1); border-radius:var(--rs); padding:12px; }
.rd-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--t3); margin-bottom:6px; }
.recl-desc p { font-size:13px; color:var(--t2); line-height:1.6; }
</style>
