<template>
  <div class="page">
    <div class="page-header"><div><h1 class="page-title">Gestión de reclamos</h1></div></div>
    <div class="card">
      <div class="card-header">
        <div class="search-wrap" style="max-width:300px">
          <svg class="si" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="q" placeholder="Buscar cliente, número..." />
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>N°</th><th>Cliente</th><th>Tipo</th><th>Descripción</th><th>Estado</th><th>Prioridad</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="7" style="text-align:center;padding:36px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!filtrados.length"><td colspan="7"><div class="empty-state"><span class="empty-title">Sin reclamos</span></div></td></tr>
            <tr v-for="r in filtrados" :key="r.id">
              <td><span style="font-family:var(--fm);font-size:11px;color:var(--or-2)">{{ r.numero_reclamo }}</span></td>
              <td style="font-weight:600;font-size:12px">{{ r.cliente_nombre }}</td>
              <td><span class="badge badge-gray">{{ r.tipo }}</span></td>
              <td style="font-size:11px;color:var(--t2);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ r.descripcion }}</td>
              <td><span :class="['badge', estBadge(r.estado)]">{{ r.estado.replace(/_/g,' ') }}</span></td>
              <td><span :class="['badge', prioBadge(r.prioridad)]">{{ r.prioridad }}</span></td>
              <td><button class="btn btn-ghost btn-sm" @click="abrir(r)">Responder</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="showModal" class="overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header"><h3>Reclamo {{ activo?.numero_reclamo }}</h3><button class="btn btn-ghost btn-sm btn-icon" @click="showModal = false"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
        <div class="modal-body">
          <div class="recl-detail">
            <div class="rd-row"><span>Cliente</span><strong>{{ activo?.cliente_nombre }}</strong></div>
            <div class="rd-row"><span>Tipo</span><span class="badge badge-gray">{{ activo?.tipo }}</span></div>
            <div class="rd-row"><span>Prioridad</span><span :class="['badge', prioBadge(activo?.prioridad)]">{{ activo?.prioridad }}</span></div>
          </div>
          <div class="recl-desc-block">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--t3);margin-bottom:6px">Descripción</div>
            <p style="font-size:13px;color:var(--t2);line-height:1.6">{{ activo?.descripcion }}</p>
          </div>
          <div class="form-grid" style="gap:12px;margin-top:14px">
            <div class="form-group"><label>Estado</label>
              <select v-model="rf.estado">
                <option value="recibido">Recibido</option><option value="en_proceso">En proceso</option>
                <option value="resuelto">Resuelto</option><option value="cerrado">Cerrado</option><option value="rechazado">Rechazado</option>
              </select>
            </div>
            <div class="form-group" style="grid-column:1/-1"><label>Respuesta *</label><textarea v-model="rf.respuesta" rows="4" placeholder="Explica la resolución..."></textarea></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showModal = false">Cancelar</button>
          <button class="btn btn-primary" @click="responder" :disabled="act"><span v-if="act" class="spinner"></span>Enviar respuesta</button>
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
const reclamos = ref([]), loading = ref(true), act = ref(false), showModal = ref(false), activo = ref(null), q = ref('')
const rf = ref({ estado:'en_proceso', respuesta:'' })
const estBadge = e => ({ recibido:'badge-blue', en_proceso:'badge-amber', resuelto:'badge-green', cerrado:'badge-gray', rechazado:'badge-red' })[e] || 'badge-gray'
const prioBadge = p => ({ baja:'badge-blue', normal:'badge-gray', alta:'badge-amber', urgente:'badge-red' })[p] || 'badge-gray'
const filtrados = computed(() => { const sq = q.value.toLowerCase(); return !sq ? reclamos.value : reclamos.value.filter(r => r.cliente_nombre?.toLowerCase().includes(sq) || r.numero_reclamo?.toLowerCase().includes(sq)) })
function abrir(r) { activo.value = r; rf.value = { estado: r.estado, respuesta: r.respuesta || '' }; showModal.value = true }
async function responder() {
  if (!rf.value.respuesta) { toast.error('Escribe una respuesta'); return }
  act.value = true
  try { await reclamosAPI.responder(activo.value.id, rf.value); toast.success('Respuesta enviada'); showModal.value = false; reclamos.value = await reclamosAPI.listar() }
  catch (e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(async () => { try { reclamos.value = await reclamosAPI.listar() } catch {} finally { loading.value = false } })
</script>
<style scoped>
.recl-detail { display:flex; flex-direction:column; gap:8px; background:var(--s3); border-radius:var(--rs); padding:12px; margin-bottom:12px; }
.rd-row { display:flex; align-items:center; gap:10px; font-size:12px; }
.rd-row span:first-child { color:var(--t3); min-width:70px; font-weight:600; text-transform:uppercase; font-size:10px; letter-spacing:.07em; }
.recl-desc-block { background:var(--s3); border:1px solid var(--b1); border-radius:var(--rs); padding:12px; }
</style>
