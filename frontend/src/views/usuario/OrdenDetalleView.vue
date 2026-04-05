<template>
  <div>
    <RouterLink :to="'/portal/mis-ordenes'" class="back-link">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
      Mis órdenes
    </RouterLink>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else-if="orden">
      <div class="od-header">
        <div>
          <div class="od-num">{{ orden.numero_orden }}</div>
          <div class="od-vehicle">{{ orden.marca }} {{ orden.modelo }} — {{ orden.placa }}</div>
        </div>
        <span :class="['badge', estadoBadge(orden.estado)]" style="padding:5px 12px;font-size:11px">{{ estadoLabel(orden.estado) }}</span>
      </div>

      <!-- Progreso visual -->
      <div class="card" style="margin-bottom:14px">
        <div class="card-body">
          <div class="prog-bar">
            <div v-for="(p, i) in pasos" :key="p.val" class="pb-step" :class="{ done: pasoIdx > i, active: pasoIdx === i }">
              <div class="pb-dot">
                <svg v-if="pasoIdx > i" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                <span v-else>{{ i + 1 }}</span>
              </div>
              <div class="pb-label">{{ p.label }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- FIRMA DIGITAL (si hay presupuesto pendiente) -->
      <div v-if="orden.presupuesto?.estado === 'pendiente'" class="firma-card">
        <div class="firma-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          Se requiere tu aprobación
        </div>
        <p style="font-size:13px;color:var(--t2);margin:8px 0 16px;line-height:1.6">El taller ha preparado un presupuesto para la reparación de tu vehículo. Por favor revísalo y firma para aprobar.</p>
        <div class="presupuesto-items">
          <div v-for="item in orden.items_presupuesto" :key="item.id" class="pi-row">
            <span class="pi-desc">{{ item.descripcion }}</span>
            <span class="pi-tipo"><span :class="['badge', item.tipo === 'repuesto' ? 'badge-blue' : 'badge-amber']">{{ item.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra' }}</span></span>
            <span class="pi-precio">${{ fmt(item.subtotal) }}</span>
          </div>
          <div class="pi-total">
            <span>Subtotal</span><span>${{ fmt(orden.presupuesto.subtotal) }}</span>
          </div>
          <div class="pi-total">
            <span>IVA (13%)</span><span>${{ fmt(orden.presupuesto.impuesto) }}</span>
          </div>
          <div class="pi-total pi-grand">
            <span>Total</span><span>${{ fmt(orden.presupuesto.total) }}</span>
          </div>
        </div>

        <div class="firma-section">
          <div class="firma-label">Firma de aprobación</div>
          <div class="firma-pad-wrap">
            <canvas ref="sigCanvas" class="firma-canvas" width="480" height="160"></canvas>
            <button class="btn btn-ghost btn-sm firma-clear" @click="clearFirma">Limpiar</button>
          </div>
          <div class="firma-hint">Firma en el recuadro con el mouse o dedo para aprobar el presupuesto</div>
        </div>
        <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
          <button class="btn btn-primary btn-lg" style="flex:1;justify-content:center" @click="aprobarConFirma" :disabled="!firmaTrazada || act">
            <span v-if="act" class="spinner"></span>
            <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            Aprobar presupuesto
          </button>
          <button class="btn btn-danger" @click="rechazar" :disabled="act">Rechazar</button>
        </div>
      </div>

      <div v-else-if="orden.presupuesto?.estado === 'aprobado'" class="estado-badge-ok">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        Presupuesto aprobado — el taller está realizando la reparación
      </div>

      <!-- Diagnósticos -->
      <div v-if="orden.diagnosticos?.length" class="card" style="margin-bottom:14px">
        <div class="card-header"><span class="card-title">Diagnósticos del técnico</span></div>
        <div class="diag-list">
          <div v-for="d in orden.diagnosticos" :key="d.id" class="diag-item" :class="'gv-'+d.gravedad">
            <div class="di-top"><span class="di-sis">{{ d.sistema }}</span><span :class="['badge', gravBadge(d.gravedad)]">{{ d.gravedad }}</span></div>
            <div class="di-prob">{{ d.problema }}</div>
            <div v-if="d.recomendacion" class="di-rec">{{ d.recomendacion }}</div>
          </div>
        </div>
      </div>

      <!-- Historial -->
      <div class="card">
        <div class="card-header"><span class="card-title">Seguimiento de la orden</span></div>
        <div class="timeline" style="padding:14px 16px">
          <div v-for="h in orden.historial" :key="h.id" class="tl-item">
            <div class="tl-dot"></div>
            <div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:2px">
                <span v-if="h.estado_anterior" class="badge badge-gray">{{ estadoLabel(h.estado_anterior) }}</span>
                <svg v-if="h.estado_anterior" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                <span :class="['badge', estadoBadge(h.estado_nuevo)]">{{ estadoLabel(h.estado_nuevo) }}</span>
              </div>
              <div style="font-size:10px;color:var(--t3)">{{ fmtFecha(h.creado_en) }}</div>
              <div v-if="h.nota" style="font-size:11px;color:var(--t2);font-style:italic;margin-top:2px">{{ h.nota }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ordenesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
import SignaturePad from 'signature_pad'

const route = useRoute(), toast = useToast()
const orden = ref(null), loading = ref(true), act = ref(false)
const sigCanvas = ref(null), sigPad = ref(null), firmaTrazada = ref(false)

const pasos = [
  { val:'recibido', label:'Recibido' },
  { val:'diagnostico', label:'Diagnóstico' },
  { val:'en_reparacion', label:'Reparación' },
  { val:'terminado', label:'Terminado' },
  { val:'entregado', label:'Entregado' },
]
const pasoIdx = computed(() => {
  const idx = pasos.findIndex(p => p.val === orden.value?.estado)
  return idx >= 0 ? idx : 0
})

const estadoBadge = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-amber', en_reparacion:'badge-amber', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray' })[e] || 'badge-gray'
const estadoLabel = e => ({ recibido:'Recibido', diagnostico:'En diagnóstico', esperando_repuestos:'Esperando repuestos', en_reparacion:'En reparación', terminado:'Terminado', listo_recoger:'Listo para recoger', entregado:'Entregado' })[e] || e
const gravBadge = g => ({ leve:'badge-blue', media:'badge-amber', grave:'badge-amber', critica:'badge-red' })[g] || 'badge-gray'
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
const fmtFecha = f => f ? new Date(f).toLocaleString('es-SV', { dateStyle:'medium', timeStyle:'short' }) : '—'

async function cargar() {
  try {
    orden.value = await ordenesAPI.obtener(route.params.id)
    await nextTick()
    if (sigCanvas.value && orden.value?.presupuesto?.estado === 'pendiente') {
      sigPad.value = new SignaturePad(sigCanvas.value, { penColor: '#d4601a', backgroundColor: 'rgba(0,0,0,0)' })
      sigPad.value.addEventListener('endStroke', () => { firmaTrazada.value = !sigPad.value.isEmpty() })
    }
  } catch {} finally { loading.value = false }
}

function clearFirma() { sigPad.value?.clear(); firmaTrazada.value = false }

async function aprobarConFirma() {
  if (!sigPad.value || sigPad.value.isEmpty()) { toast.error('Por favor firma antes de aprobar'); return }
  act.value = true
  try {
    const firma = sigPad.value.toDataURL()
    await ordenesAPI.aprobarPresupuesto(route.params.id, { decision: 'aprobado', firma })
    toast.success('Presupuesto aprobado. El taller iniciará la reparación.')
    await cargar()
  } catch { toast.error('Error al procesar') } finally { act.value = false }
}

async function rechazar() {
  act.value = true
  try { await ordenesAPI.aprobarPresupuesto(route.params.id, { decision: 'rechazado' }); toast.info('Presupuesto rechazado'); await cargar() }
  catch { toast.error('Error') } finally { act.value = false }
}

onMounted(cargar)
</script>
<style scoped>
.back-link { display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.06em; color:var(--t3); text-decoration:none; margin-bottom:16px; transition:color .12s; }
.back-link:hover { color:var(--or-2); }
.od-header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:16px; }
.od-num { font-family:var(--fm); font-size:.95rem; font-weight:700; color:var(--or-2); letter-spacing:.06em; }
.od-vehicle { font-size:1.4rem; font-weight:700; color:var(--t1); margin-top:3px; }

.prog-bar { display:flex; justify-content:space-between; position:relative; }
.prog-bar::before { content:''; position:absolute; top:14px; left:0; right:0; height:2px; background:var(--s4); z-index:0; }
.pb-step { display:flex; flex-direction:column; align-items:center; gap:6px; z-index:1; flex:1; }
.pb-dot { width:28px; height:28px; border-radius:50%; background:var(--s4); border:2px solid var(--b2); display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; color:var(--t3); transition:all .2s; }
.pb-step.done .pb-dot { background:var(--green); border-color:var(--green); color:#fff; }
.pb-step.active .pb-dot { background:var(--or); border-color:var(--or); color:#fff; box-shadow:0 0 0 4px var(--or-glow); }
.pb-label { font-size:9px; font-weight:600; text-transform:uppercase; letter-spacing:.06em; color:var(--t3); text-align:center; }
.pb-step.active .pb-label { color:var(--or-2); }
.pb-step.done .pb-label { color:var(--green); }

.firma-card { background:var(--s2); border:1px solid var(--or-bdr); border-radius:var(--r); padding:20px; margin-bottom:14px; }
.firma-title { display:flex; align-items:center; gap:8px; font-size:14px; font-weight:700; color:var(--or-2); margin-bottom:4px; }

.presupuesto-items { background:var(--s3); border-radius:var(--rs); overflow:hidden; margin-bottom:16px; }
.pi-row { display:flex; align-items:center; gap:10px; padding:9px 14px; border-bottom:1px solid var(--b1); }
.pi-row:last-of-type { border-bottom:none; }
.pi-desc { flex:1; font-size:12px; color:var(--t1); }
.pi-tipo { }
.pi-precio { font-family:var(--fm); font-size:13px; font-weight:700; color:var(--t1); min-width:70px; text-align:right; }
.pi-total { display:flex; justify-content:flex-end; gap:24px; padding:8px 14px; font-size:12px; color:var(--t2); border-top:1px solid var(--b1); }
.pi-grand { font-family:var(--fm); font-size:1rem; font-weight:800; color:var(--t1); border-top:1px solid var(--b3); padding-top:10px; }

.firma-section { }
.firma-label { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.07em; color:var(--t3); margin-bottom:8px; }
.firma-pad-wrap { position:relative; }
.firma-canvas { width:100%; max-width:480px; height:160px; background:var(--s3); border:1px dashed var(--b3); border-radius:var(--rs); display:block; touch-action:none; cursor:crosshair; }
.firma-clear { position:absolute; top:6px; right:6px; }
.firma-hint { font-size:10px; color:var(--t3); margin-top:5px; }

.estado-badge-ok { display:flex; align-items:center; gap:8px; background:var(--green-dim); border:1px solid rgba(62,168,110,.2); border-radius:var(--r); padding:14px 16px; font-size:13px; color:var(--green); font-weight:500; margin-bottom:14px; }

.diag-list { display:flex; flex-direction:column; }
.diag-item { padding:12px 16px; border-bottom:1px solid var(--b1); border-left:3px solid transparent; }
.diag-item.gv-leve { border-left-color:var(--blue); }
.diag-item.gv-media { border-left-color:var(--amber); }
.diag-item.gv-grave { border-left-color:var(--or); }
.diag-item.gv-critica { border-left-color:var(--red); }
.diag-item:last-child { border-bottom:none; }
.di-top { display:flex; align-items:center; gap:8px; margin-bottom:4px; }
.di-sis { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--t3); }
.di-prob { font-size:13px; color:var(--t1); font-weight:500; }
.di-rec { font-size:11px; color:var(--t2); font-style:italic; margin-top:4px; background:var(--s3); padding:5px 8px; border-radius:4px; }

.tl-item { display:flex; gap:12px; margin-bottom:14px; }
.tl-dot { width:9px; height:9px; border-radius:50%; background:var(--or); flex-shrink:0; margin-top:4px; }
</style>
