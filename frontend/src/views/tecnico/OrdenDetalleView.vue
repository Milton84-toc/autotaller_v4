<template>
  <div class="page" v-if="orden">
    <div class="page-header">
      <div style="display:flex;align-items:center;gap:10px">
        <RouterLink to="/tecnico/mis-ordenes" class="btn btn-ghost btn-sm">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          Volver
        </RouterLink>
        <div>
          <h1 class="page-title" style="font-size:1.4rem">{{ orden.numero_orden }}</h1>
          <p class="page-subtitle">{{ orden.marca }} {{ orden.modelo }} — {{ orden.placa }}</p>
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <span :class="['badge', estadoBadge(orden.estado)]" style="font-size:11px;padding:4px 12px">{{ estadoLabel(orden.estado) }}</span>
        <select class="estado-sel" v-model="nuevoEstado" @change="cambiarEstado">
          <option value="">Cambiar estado...</option>
          <option v-for="e in estadosDisp" :key="e.val" :value="e.val">{{ e.label }}</option>
        </select>
      </div>
    </div>

    <!-- Barra de info del trabajo -->
    <div class="trabajo-info">
      <div class="ti-left">
        <div class="ti-vehicle-big">
          <img :src="vehicleImg(orden.v_tipo)" alt="auto" class="ti-vehicle-img" />
          <div class="ti-vehicle-data">
            <div class="ti-vehicle-name">{{ orden.marca }} {{ orden.modelo }} {{ orden.anio }}</div>
            <div class="ti-vehicle-placa">{{ orden.placa }}</div>
            <div class="ti-vehicle-vin" v-if="orden.vin">VIN: {{ orden.vin }}</div>
            <div class="ti-vehicle-km" v-if="orden.kilometraje_entrada">{{ orden.kilometraje_entrada?.toLocaleString() }} km al ingreso</div>
          </div>
        </div>
      </div>
      <div class="ti-right">
        <div class="ti-row"><span>Cliente</span><strong>{{ orden.cliente_nombre }}</strong></div>
        <div class="ti-row"><span>Teléfono</span><strong>{{ orden.cliente_tel }}</strong></div>
        <div class="ti-row"><span>Prioridad</span><span :class="['badge', prioridadBadge(orden.prioridad)]">{{ orden.prioridad }}</span></div>
        <div class="ti-row" v-if="orden.observaciones_entrada"><span>Observaciones</span><span style="font-size:12px;color:var(--text-2)">{{ orden.observaciones_entrada }}</span></div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs" style="margin-bottom:18px">
      <button v-for="t in tabs" :key="t.val" class="tab" :class="{ active: tab === t.val }" @click="tab = t.val">{{ t.label }}</button>
    </div>

    <!-- DIAGNOSTICO -->
    <div v-if="tab === 'diagnostico'">
      <div class="card" style="margin-bottom:14px">
        <div class="card-header">
          <span class="card-title">Agregar diagnóstico</span>
        </div>
        <div class="card-body">
          <div class="diag-form">
            <div class="sistema-grid">
              <button v-for="s in sistemas" :key="s.val"
                class="sistema-btn" :class="{ active: diagF.sistema === s.val }"
                @click="diagF.sistema = s.val">
                <span class="sb-icon" v-html="s.svg"></span>
                {{ s.label }}
              </button>
            </div>
            <div class="form-grid form-grid-2" style="margin-top:14px">
              <div class="form-group" style="grid-column:1/-1">
                <label>Problema encontrado *</label>
                <textarea v-model="diagF.problema" rows="3" placeholder="Describe detalladamente el problema..."></textarea>
              </div>
              <div class="form-group">
                <label>Gravedad</label>
                <div class="grav-opts">
                  <button v-for="g in gravedades" :key="g.val" class="grav-btn"
                    :class="{ active: diagF.gravedad === g.val, ['g-'+g.val]: true }"
                    @click="diagF.gravedad = g.val">{{ g.label }}</button>
                </div>
              </div>
              <div class="form-group">
                <label>Recomendación</label>
                <textarea v-model="diagF.recomendacion" rows="3" placeholder="Qué se debe hacer..."></textarea>
              </div>
            </div>
            <button class="btn btn-primary" style="margin-top:12px" @click="guardarDiag" :disabled="act">
              <span v-if="act" class="spinner"></span>
              Registrar diagnóstico
            </button>
          </div>
        </div>
      </div>

      <!-- Diagnósticos registrados -->
      <div class="card">
        <div class="card-header"><span class="card-title">Diagnósticos registrados</span></div>
        <div v-if="orden.diagnosticos?.length" class="diag-list">
          <div v-for="d in orden.diagnosticos" :key="d.id" class="diag-item" :class="'grav-' + d.gravedad">
            <div class="di-top">
              <span class="di-sistema">{{ d.sistema }}</span>
              <span :class="['badge', gravBadge(d.gravedad)]">{{ d.gravedad }}</span>
              <span class="di-tec">{{ d.tecnico }}</span>
            </div>
            <div class="di-problema">{{ d.problema }}</div>
            <div v-if="d.recomendacion" class="di-rec">{{ d.recomendacion }}</div>
          </div>
        </div>
        <div v-else class="empty-state" style="padding:28px"><span class="empty-title">Sin diagnósticos aún</span></div>
      </div>
    </div>

    <!-- CHECKLIST -->
    <div v-if="tab === 'checklist'">
      <div class="card">
        <div class="card-header"><span class="card-title">Checklist de entrada</span></div>
        <div v-if="orden.checklist?.length" class="checklist-grid" style="padding:16px">
          <div v-for="item in orden.checklist" :key="item.id" class="checklist-item">
            <span class="checklist-label">{{ item.item }}</span>
            <span :class="['badge', checkBadge(item.estado)]">{{ item.estado }}</span>
          </div>
        </div>
        <div v-else class="empty-state"><span class="empty-title">Sin checklist</span></div>
      </div>
    </div>

    <!-- HISTORIAL -->
    <div v-if="tab === 'historial'">
      <div class="card">
        <div class="card-header"><span class="card-title">Historial de la orden</span></div>
        <div class="timeline" style="padding:16px 18px">
          <div v-for="h in orden.historial" :key="h.id" class="tl-item">
            <div class="tl-dot"></div>
            <div class="tl-content">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:2px">
                <span v-if="h.estado_anterior" class="badge badge-gray">{{ estadoLabel(h.estado_anterior) }}</span>
                <span v-if="h.estado_anterior" style="color:var(--text-3);font-size:11px">→</span>
                <span :class="['badge', estadoBadge(h.estado_nuevo)]">{{ estadoLabel(h.estado_nuevo) }}</span>
              </div>
              <div style="font-size:10px;color:var(--text-3)">{{ h.usuario }} · {{ fmtFecha(h.creado_en) }}</div>
              <div v-if="h.nota" style="font-size:11px;color:var(--text-2);font-style:italic;margin-top:3px">{{ h.nota }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="loading" style="display:flex;justify-content:center;padding:80px">
    <div class="spinner spinner-lg"></div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ordenesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'

const route = useRoute(), toast = useToast()
const orden = ref(null), loading = ref(true), act = ref(false)
const tab = ref('diagnostico'), nuevoEstado = ref('')
const diagF = ref({ sistema:'motor', problema:'', gravedad:'media', recomendacion:'' })

const tabs = [
  { val:'diagnostico', label:'Diagnóstico' },
  { val:'checklist', label:'Checklist entrada' },
  { val:'historial', label:'Historial' },
]
const estadosDisp = [
  { val:'diagnostico', label:'En diagnóstico' },
  { val:'esperando_repuestos', label:'Esperando repuestos' },
  { val:'en_reparacion', label:'En reparación' },
  { val:'terminado', label:'Terminado' },
]
const sistemas = [
  { val:'motor', label:'Motor', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg>' },
  { val:'frenos', label:'Frenos', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/></svg>' },
  { val:'suspension', label:'Suspensión', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>' },
  { val:'electronica', label:'Electrónica', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' },
  { val:'transmision', label:'Transmisión', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>' },
  { val:'ac', label:'A/C', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07L19.07 4.93"/></svg>' },
  { val:'escape', label:'Escape', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h4l3-9 4 18 3-9h4"/></svg>' },
  { val:'carroceria', label:'Carrocería', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v9a2 2 0 0 1-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>' },
  { val:'otro', label:'Otro', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' },
]
const gravedades = [
  { val:'leve', label:'Leve' }, { val:'media', label:'Media' },
  { val:'grave', label:'Grave' }, { val:'critica', label:'Crítica' }
]

const estadoBadge  = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-orange', en_reparacion:'badge-orange', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray', cancelado:'badge-red' })[e] || 'badge-gray'
const estadoLabel  = e => ({ recibido:'Recibido', diagnostico:'Diagnóstico', esperando_repuestos:'Esp. Repuestos', en_reparacion:'En Reparación', terminado:'Terminado', listo_recoger:'Listo', entregado:'Entregado', cancelado:'Cancelado' })[e] || e
const prioridadBadge = p => ({ baja:'badge-blue', normal:'badge-gray', alta:'badge-amber', urgente:'badge-red' })[p] || 'badge-gray'
const gravBadge    = g => ({ leve:'badge-blue', media:'badge-amber', grave:'badge-orange', critica:'badge-red' })[g] || 'badge-gray'
const checkBadge   = e => ({ ok:'badge-green', danado:'badge-amber', falta:'badge-red', no_aplica:'badge-gray' })[e] || 'badge-gray'
const fmtFecha = f => f ? new Date(f).toLocaleString('es-SV', { dateStyle:'short', timeStyle:'short' }) : '—'
const vehicleImg = tipo => ({
  sedan: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=300&q=60&auto=format&fit=crop',
  suv:   'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=300&q=60&auto=format&fit=crop',
  pickup:'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&q=60&auto=format&fit=crop',
  moto:  'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=300&q=60&auto=format&fit=crop',
})[tipo] || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=300&q=60&auto=format&fit=crop'

async function cargar() { try { orden.value = await ordenesAPI.obtener(route.params.id) } catch {} finally { loading.value = false } }
async function cambiarEstado() {
  if (!nuevoEstado.value) return
  try { await ordenesAPI.cambiarEstado(route.params.id, { estado: nuevoEstado.value }); toast.success('Estado actualizado'); await cargar() }
  catch { toast.error('Error') } finally { nuevoEstado.value = '' }
}
async function guardarDiag() {
  if (!diagF.value.problema) { toast.error('Describe el problema'); return }
  act.value = true
  try {
    await ordenesAPI.agregarDiagnostico(route.params.id, diagF.value)
    toast.success('Diagnóstico registrado')
    diagF.value = { sistema:'motor', problema:'', gravedad:'media', recomendacion:'' }
    await cargar()
  } catch { toast.error('Error') } finally { act.value = false }
}
onMounted(cargar)
</script>

<style scoped>
.trabajo-info { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); overflow: hidden; }
.ti-left { padding: 0; }
.ti-vehicle-big { display: flex; align-items: center; gap: 0; }
.ti-vehicle-img { width: 160px; height: 120px; object-fit: cover; flex-shrink: 0; }
.ti-vehicle-data { padding: 16px; flex: 1; }
.ti-vehicle-name { font-family: var(--fd); font-size: 1rem; font-weight: 800; text-transform: uppercase; letter-spacing: .02em; }
.ti-vehicle-placa { font-family: var(--fd); font-size: 1.1rem; font-weight: 700; color: var(--amber); letter-spacing: .08em; }
.ti-vehicle-vin { font-size: 11px; color: var(--text-3); font-family: monospace; margin-top: 4px; }
.ti-vehicle-km { font-size: 11px; color: var(--text-3); margin-top: 2px; }
.ti-right { padding: 16px; border-left: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; justify-content: center; }
.ti-row { display: flex; gap: 12px; align-items: center; font-size: 12px; }
.ti-row span:first-child { color: var(--text-3); font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; min-width: 70px; }
.estado-sel { background: var(--bg-3); border: 1px solid var(--border-2); color: var(--text); border-radius: var(--r-sm); padding: 7px 10px; font-family: var(--fb); font-size: 12px; cursor: pointer; }

.sistema-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 7px; }
.sistema-btn {
  display: flex; align-items: center; gap: 7px;
  padding: 9px 12px; border-radius: var(--r-sm);
  border: 1px solid var(--border-2); background: var(--bg-3);
  cursor: pointer; color: var(--text-3);
  font-family: var(--fd); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em;
  transition: all .12s;
}
.sistema-btn:hover { border-color: var(--border-3); color: var(--text-2); }
.sistema-btn.active { border-color: var(--amber); background: var(--amber-dim); color: var(--amber); }
.sb-icon { flex-shrink: 0; display: flex; }

.grav-opts { display: flex; gap: 6px; margin-top: 5px; }
.grav-btn { flex: 1; padding: 7px 8px; border-radius: var(--r-sm); border: 1px solid var(--border-2); background: transparent; cursor: pointer; font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--text-3); transition: all .12s; }
.grav-btn.active.g-leve    { background: var(--blue-dim);   color: var(--blue);   border-color: rgba(90,143,232,.3); }
.grav-btn.active.g-media   { background: var(--amber-dim);  color: var(--amber);  border-color: var(--amber-bdr); }
.grav-btn.active.g-grave   { background: var(--orange-dim); color: var(--orange); border-color: rgba(224,120,48,.3); }
.grav-btn.active.g-critica { background: var(--red-dim);    color: var(--red);    border-color: rgba(224,80,80,.3); }

.diag-list { display: flex; flex-direction: column; }
.diag-item { padding: 14px 18px; border-bottom: 1px solid var(--border); border-left: 3px solid transparent; }
.diag-item.grav-leve    { border-left-color: var(--blue); }
.diag-item.grav-media   { border-left-color: var(--amber); }
.diag-item.grav-grave   { border-left-color: var(--orange); }
.diag-item.grav-critica { border-left-color: var(--red); }
.diag-item:last-child { border-bottom: none; }
.di-top { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
.di-sistema { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); }
.di-tec { font-size: 11px; color: var(--text-3); margin-left: auto; }
.di-problema { font-size: 13px; color: var(--text); font-weight: 500; margin-bottom: 4px; }
.di-rec { font-size: 11px; color: var(--text-2); background: var(--bg-4); padding: 5px 9px; border-radius: 4px; font-style: italic; }

.tl-item { display: flex; gap: 12px; margin-bottom: 16px; }
.tl-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--amber); flex-shrink: 0; margin-top: 3px; }

@media (max-width: 768px) { .trabajo-info { grid-template-columns: 1fr; } }
</style>
