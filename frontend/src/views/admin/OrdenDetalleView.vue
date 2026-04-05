<template>
  <div class="page" v-if="orden">
    <div class="page-header">
      <div style="display:flex;align-items:center;gap:10px">
        <RouterLink to="/ordenes" class="btn btn-ghost btn-sm">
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
          <option v-for="e in estados" :key="e.val" :value="e.val">{{ e.label }}</option>
        </select>
      </div>
    </div>

    <!-- Info bar -->
    <div class="info-bar">
      <div class="ib-item"><div class="ib-label">Cliente</div><div class="ib-val">{{ orden.cliente_nombre }}</div></div>
      <div class="ib-item"><div class="ib-label">Teléfono</div><div class="ib-val">{{ orden.cliente_tel }}</div></div>
      <div class="ib-item"><div class="ib-label">Vehículo</div><div class="ib-val">{{ orden.marca }} {{ orden.modelo }} {{ orden.anio }}</div></div>
      <div class="ib-item"><div class="ib-label">Kilometraje</div><div class="ib-val">{{ orden.kilometraje_entrada?.toLocaleString() || '—' }} km</div></div>
      <div class="ib-item"><div class="ib-label">Técnico</div><div class="ib-val">{{ orden.tecnico_nombre || 'Sin asignar' }}</div></div>
      <div class="ib-item"><div class="ib-label">Prioridad</div><div class="ib-val"><span :class="['badge', prioridadBadge(orden.prioridad)]">{{ orden.prioridad }}</span></div></div>
    </div>

    <!-- Tabs -->
    <div class="tabs" style="margin-bottom:18px">
      <button v-for="t in tabs" :key="t.val" class="tab" :class="{ active: tab === t.val }" @click="tab = t.val">{{ t.label }}</button>
    </div>

    <!-- DIAGNOSTICO -->
    <div v-if="tab === 'diagnostico'">
      <div class="card">
        <div class="card-header">
          <span class="card-title">Diagnósticos registrados</span>
          <button class="btn btn-primary btn-sm" @click="showDiag = true">Agregar diagnóstico</button>
        </div>
        <div v-if="orden.diagnosticos?.length" class="diag-list">
          <div v-for="d in orden.diagnosticos" :key="d.id" class="diag-item">
            <div class="di-top">
              <span class="di-sistema">{{ d.sistema }}</span>
              <span :class="['badge', gravBadge(d.gravedad)]">{{ d.gravedad }}</span>
            </div>
            <div class="di-problema">{{ d.problema }}</div>
            <div class="di-meta">Técnico: {{ d.tecnico }}</div>
            <div v-if="d.recomendacion" class="di-rec">{{ d.recomendacion }}</div>
          </div>
        </div>
        <div v-else class="empty-state"><span class="empty-title">Sin diagnósticos registrados</span></div>
      </div>
    </div>

    <!-- PRESUPUESTO -->
    <div v-if="tab === 'presupuesto'">
      <div class="card">
        <div class="card-header">
          <span class="card-title">Presupuesto / Cotización</span>
          <div style="display:flex;gap:7px;align-items:center">
            <span v-if="orden.presupuesto?.estado" :class="['badge', presBadge(orden.presupuesto.estado)]">{{ orden.presupuesto.estado }}</span>
            <button class="btn btn-primary btn-sm" @click="abrirPresupuesto">{{ orden.presupuesto ? 'Editar' : 'Crear presupuesto' }}</button>
          </div>
        </div>
        <div v-if="orden.items_presupuesto?.length">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Descripción</th><th>Tipo</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>
              <tbody>
                <tr v-for="item in orden.items_presupuesto" :key="item.id">
                  <td>{{ item.descripcion }}</td>
                  <td><span :class="['badge', item.tipo === 'repuesto' ? 'badge-blue' : 'badge-amber']">{{ item.tipo }}</span></td>
                  <td>{{ item.cantidad }}</td>
                  <td>${{ fmtN(item.precio_unitario) }}</td>
                  <td style="font-weight:700;color:var(--text)">${{ fmtN(item.subtotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="pres-totales">
            <div class="pt-row"><span>Subtotal</span><span>${{ fmtN(orden.presupuesto?.subtotal) }}</span></div>
            <div class="pt-row"><span>IVA (13%)</span><span>${{ fmtN(orden.presupuesto?.impuesto) }}</span></div>
            <div class="pt-row pt-total"><span>Total</span><span>${{ fmtN(orden.presupuesto?.total) }}</span></div>
            <div class="pt-row"><span>Tiempo estimado</span><span>{{ orden.presupuesto?.tiempo_estimado_horas }}h</span></div>
          </div>
          <div v-if="orden.presupuesto?.estado === 'pendiente'" class="pres-actions">
            <button class="btn btn-success" @click="decidir('aprobado')">Aprobar</button>
            <button class="btn btn-danger" @click="decidir('rechazado')">Rechazar</button>
            <button class="btn btn-ghost" @click="decidir('modificacion_solicitada')">Solicitar modificación</button>
          </div>
        </div>
        <div v-else class="empty-state"><span class="empty-title">Sin presupuesto generado</span></div>
      </div>
    </div>

    <!-- HISTORIAL -->
    <div v-if="tab === 'historial'">
      <div class="card">
        <div class="card-header"><span class="card-title">Historial de estados</span></div>
        <div class="timeline">
          <div v-for="h in orden.historial" :key="h.id" class="tl-item">
            <div class="tl-dot"></div>
            <div class="tl-content">
              <div class="tl-estados">
                <span v-if="h.estado_anterior" class="badge badge-gray">{{ estadoLabel(h.estado_anterior) }}</span>
                <span v-if="h.estado_anterior" style="color:var(--text-3);font-size:12px">→</span>
                <span :class="['badge', estadoBadge(h.estado_nuevo)]">{{ estadoLabel(h.estado_nuevo) }}</span>
              </div>
              <div class="tl-meta">{{ h.usuario }} · {{ fmtFechaLarga(h.creado_en) }}</div>
              <div v-if="h.nota" class="tl-nota">{{ h.nota }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- DOCUMENTOS -->
    <div v-if="tab === 'documentos'">
      <div class="card">
        <div class="card-header">
          <span class="card-title">Documentos legales</span>
          <button class="btn btn-primary btn-sm" @click="showDoc = true">Agregar documento</button>
        </div>
        <div v-if="orden.documentos?.length">
          <div v-for="d in orden.documentos" :key="d.id" class="doc-row">
            <span :class="['badge', 'badge-amber']">{{ d.tipo.replace(/_/g,' ') }}</span>
            <span style="font-size:12px;color:var(--text-3)">{{ fmtFechaLarga(d.creado_en) }}</span>
            <span v-if="d.firma_cliente" class="badge badge-green">Firmado</span>
          </div>
        </div>
        <div v-else class="empty-state"><span class="empty-title">Sin documentos</span></div>
      </div>
    </div>

    <!-- FOTOS -->
    <div v-if="tab === 'fotos'">
      <div class="card">
        <div class="card-header"><span class="card-title">Fotos del vehículo</span></div>
        <div v-if="orden.fotos?.length" class="fotos-grid">
          <div v-for="f in orden.fotos" :key="f.id" class="foto-item">
            <img :src="f.url" :alt="f.tipo" />
            <span class="foto-label">{{ f.tipo }}</span>
          </div>
        </div>
        <div v-else class="empty-state"><span class="empty-title">Sin fotos registradas</span></div>
      </div>
    </div>
  </div>

  <div v-else-if="loading" style="display:flex;justify-content:center;padding:80px">
    <div class="spinner spinner-lg"></div>
  </div>

  <!-- Modal diagnóstico -->
  <div v-if="showDiag" class="modal-overlay" @click.self="showDiag = false">
    <div class="modal">
      <div class="modal-header"><h3>Agregar Diagnóstico</h3><button class="btn btn-ghost btn-sm" @click="showDiag = false">✕</button></div>
      <div class="modal-body">
        <div class="form-grid" style="gap:12px">
          <div class="form-group">
            <label>Sistema</label>
            <select v-model="diagF.sistema">
              <option v-for="s in sistemas" :key="s.val" :value="s.val">{{ s.label }}</option>
            </select>
          </div>
          <div class="form-group"><label>Problema encontrado *</label><textarea v-model="diagF.problema" rows="3" placeholder="Describe el problema..."></textarea></div>
          <div class="form-group">
            <label>Gravedad</label>
            <select v-model="diagF.gravedad">
              <option value="leve">Leve</option><option value="media">Media</option>
              <option value="grave">Grave</option><option value="critica">Crítica</option>
            </select>
          </div>
          <div class="form-group"><label>Recomendación</label><textarea v-model="diagF.recomendacion" rows="2"></textarea></div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" @click="showDiag = false">Cancelar</button>
        <button class="btn btn-primary" @click="guardarDiag" :disabled="act"><span v-if="act" class="spinner"></span>Guardar</button>
      </div>
    </div>
  </div>

  <!-- Modal presupuesto -->
  <div v-if="showPres" class="modal-overlay" @click.self="showPres = false">
    <div class="modal modal-xl">
      <div class="modal-header"><h3>Presupuesto</h3><button class="btn btn-ghost btn-sm" @click="showPres = false">✕</button></div>
      <div class="modal-body">
        <div v-for="(item, i) in presItems" :key="i" class="pres-row">
          <select v-model="item.tipo" style="width:110px;flex-shrink:0"><option value="repuesto">Repuesto</option><option value="mano_obra">Mano obra</option><option value="otro">Otro</option></select>
          <input v-model="item.descripcion" placeholder="Descripción" style="flex:2" />
          <input v-model.number="item.cantidad" type="number" min="1" style="width:65px;flex-shrink:0" />
          <input v-model.number="item.precio_unitario" type="number" placeholder="Precio" style="width:85px;flex-shrink:0" />
          <input v-model.number="item.descuento" type="number" min="0" max="100" placeholder="Desc%" style="width:65px;flex-shrink:0" />
          <span style="min-width:75px;text-align:right;font-weight:700;color:var(--green);font-family:var(--fd);font-size:14px">${{ fmtN(item.cantidad * item.precio_unitario * (1-(item.descuento||0)/100)) }}</span>
          <button class="btn btn-danger btn-sm btn-icon" @click="presItems.splice(i,1)">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <button class="btn btn-ghost btn-sm" style="margin-top:8px" @click="presItems.push({ tipo:'repuesto', descripcion:'', cantidad:1, precio_unitario:0, descuento:0 })">Agregar línea</button>
        <div class="pres-summary">
          <span>Subtotal: ${{ fmtN(presSubtotal) }}</span>
          <span>IVA 13%: ${{ fmtN(presSubtotal * 0.13) }}</span>
          <strong>Total: ${{ fmtN(presSubtotal * 1.13) }}</strong>
        </div>
        <div class="form-grid form-grid-2" style="margin-top:12px">
          <div class="form-group"><label>Horas estimadas</label><input v-model.number="presHoras" type="number" /></div>
          <div class="form-group"><label>Observaciones</label><input v-model="presObs" /></div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" @click="showPres = false">Cancelar</button>
        <button class="btn btn-primary" @click="guardarPres" :disabled="act"><span v-if="act" class="spinner"></span>Guardar</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ordenesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'

const route = useRoute(), toast = useToast()
const orden = ref(null), loading = ref(true), act = ref(false)
const tab = ref('diagnostico'), nuevoEstado = ref('')
const showDiag = ref(false), showPres = ref(false), showDoc = ref(false)
const presItems = ref([{ tipo:'repuesto', descripcion:'', cantidad:1, precio_unitario:0, descuento:0 }])
const presHoras = ref(0), presObs = ref('')
const diagF = ref({ sistema:'motor', problema:'', gravedad:'media', recomendacion:'' })

const tabs = [
  { val:'diagnostico', label:'Diagnóstico' },
  { val:'presupuesto', label:'Presupuesto' },
  { val:'historial',   label:'Historial' },
  { val:'fotos',       label:'Fotos' },
  { val:'documentos',  label:'Documentos' },
]
const estados = [
  { val:'diagnostico', label:'En Diagnóstico' },
  { val:'esperando_repuestos', label:'Esperando Repuestos' },
  { val:'en_reparacion', label:'En Reparación' },
  { val:'terminado', label:'Terminado' },
  { val:'listo_recoger', label:'Listo para Recoger' },
  { val:'entregado', label:'Entregado' },
  { val:'cancelado', label:'Cancelado' },
]
const sistemas = [
  { val:'motor', label:'Motor' }, { val:'frenos', label:'Frenos' },
  { val:'suspension', label:'Suspensión' }, { val:'electronica', label:'Electrónica' },
  { val:'transmision', label:'Transmisión' }, { val:'ac', label:'A/C' },
  { val:'escape', label:'Escape' }, { val:'carroceria', label:'Carrocería' }, { val:'otro', label:'Otro' },
]

const presSubtotal = computed(() => presItems.value.reduce((a,i) => a + (i.cantidad * i.precio_unitario * (1-(i.descuento||0)/100)), 0))

const fmtN = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits: 2 })
const fmtFechaLarga = f => f ? new Date(f).toLocaleString('es-SV', { dateStyle:'medium', timeStyle:'short' }) : '—'
const estadoBadge  = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-orange', en_reparacion:'badge-orange', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray', cancelado:'badge-red' })[e] || 'badge-gray'
const estadoLabel  = e => ({ recibido:'Recibido', diagnostico:'Diagnóstico', esperando_repuestos:'Esp. Repuestos', en_reparacion:'En Reparación', terminado:'Terminado', listo_recoger:'Listo', entregado:'Entregado', cancelado:'Cancelado' })[e] || e
const prioridadBadge = p => ({ baja:'badge-blue', normal:'badge-gray', alta:'badge-amber', urgente:'badge-red' })[p] || 'badge-gray'
const gravBadge    = g => ({ leve:'badge-blue', media:'badge-amber', grave:'badge-orange', critica:'badge-red' })[g] || 'badge-gray'
const presBadge    = e => ({ pendiente:'badge-amber', aprobado:'badge-green', rechazado:'badge-red', modificacion_solicitada:'badge-orange' })[e] || 'badge-gray'

async function cargar() { try { orden.value = await ordenesAPI.obtener(route.params.id) } catch {} finally { loading.value = false } }
async function cambiarEstado() {
  if (!nuevoEstado.value) return
  try { await ordenesAPI.cambiarEstado(route.params.id, { estado: nuevoEstado.value }); toast.success('Estado actualizado'); await cargar() }
  catch { toast.error('Error') } finally { nuevoEstado.value = '' }
}
async function guardarDiag() {
  act.value = true
  try { await ordenesAPI.agregarDiagnostico(route.params.id, diagF.value); toast.success('Diagnóstico guardado'); showDiag.value = false; diagF.value = { sistema:'motor', problema:'', gravedad:'media', recomendacion:'' }; await cargar() }
  catch { toast.error('Error') } finally { act.value = false }
}
function abrirPresupuesto() {
  if (orden.value?.items_presupuesto?.length) {
    presItems.value = orden.value.items_presupuesto.map(i => ({ tipo:i.tipo, descripcion:i.descripcion, cantidad:i.cantidad, precio_unitario:i.precio_unitario, descuento:i.descuento||0 }))
    presHoras.value = orden.value.presupuesto?.tiempo_estimado_horas || 0
    presObs.value = orden.value.presupuesto?.observaciones || ''
  }
  showPres.value = true
}
async function guardarPres() {
  act.value = true
  try { await ordenesAPI.guardarPresupuesto(route.params.id, { items: presItems.value, tiempo_estimado_horas: presHoras.value, observaciones: presObs.value }); toast.success('Presupuesto guardado'); showPres.value = false; await cargar() }
  catch { toast.error('Error') } finally { act.value = false }
}
async function decidir(decision) {
  try { await ordenesAPI.aprobarPresupuesto(route.params.id, { decision }); toast.success('Decisión registrada'); await cargar() }
  catch { toast.error('Error') }
}
onMounted(cargar)
</script>

<style scoped>
.info-bar { display: flex; flex-wrap: wrap; background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); overflow: hidden; margin-bottom: 18px; }
.ib-item { padding: 10px 16px; border-right: 1px solid var(--border); min-width: 120px; }
.ib-item:last-child { border-right: none; }
.ib-label { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .09em; color: var(--text-3); margin-bottom: 2px; }
.ib-val { font-size: 12px; font-weight: 600; color: var(--text); }
.estado-sel { background: var(--bg-3); border: 1px solid var(--border-2); color: var(--text); border-radius: var(--r-sm); padding: 7px 10px; font-family: var(--fb); font-size: 12px; cursor: pointer; }
.diag-list { display: flex; flex-direction: column; gap: 0; }
.diag-item { padding: 14px 18px; border-bottom: 1px solid var(--border); border-left: 3px solid var(--amber); margin: 0 0 1px; background: var(--bg-3); }
.diag-item:last-child { border-bottom: none; }
.di-top { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
.di-sistema { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); }
.di-problema { font-size: 13px; color: var(--text); font-weight: 500; margin-bottom: 4px; }
.di-meta { font-size: 11px; color: var(--text-3); }
.di-rec { margin-top: 6px; font-size: 11px; color: var(--text-2); background: var(--bg-4); padding: 5px 9px; border-radius: 4px; font-style: italic; }
.pres-totales { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; padding: 12px 16px; background: var(--bg-3); margin-top: 1px; }
.pt-row { display: flex; justify-content: flex-end; gap: 20px; font-size: 12px; color: var(--text-2); }
.pt-total { font-family: var(--fd); font-size: 16px; font-weight: 800; color: var(--text); margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--border-2); }
.pres-actions { display: flex; gap: 8px; padding: 14px 18px; border-top: 1px solid var(--border); flex-wrap: wrap; }
.timeline { padding: 8px 18px; }
.tl-item { display: flex; gap: 12px; margin-bottom: 18px; }
.tl-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--amber); flex-shrink: 0; margin-top: 3px; }
.tl-estados { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 3px; }
.tl-meta { font-size: 10px; color: var(--text-3); }
.tl-nota { font-size: 11px; color: var(--text-2); font-style: italic; margin-top: 3px; }
.doc-row { display: flex; align-items: center; gap: 10px; padding: 10px 18px; border-bottom: 1px solid var(--border); }
.doc-row:last-child { border-bottom: none; }
.fotos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; padding: 16px; }
.foto-item { position: relative; }
.foto-item img { width: 100%; height: 110px; object-fit: cover; border-radius: var(--r-sm); display: block; }
.foto-label { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; color: var(--text-3); display: block; margin-top: 4px; text-align: center; }
.pres-row { display: flex; gap: 7px; align-items: center; margin-bottom: 7px; }
.pres-summary { display: flex; gap: 18px; background: var(--bg-3); padding: 10px 14px; border-radius: var(--r-sm); margin-top: 10px; font-size: 13px; color: var(--text-2); flex-wrap: wrap; }
</style>
