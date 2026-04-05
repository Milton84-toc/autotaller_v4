<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Recordatorios</h1><p class="page-subtitle">Notificaciones automáticas a clientes</p></div>
      <button class="btn btn-primary" @click="showModal = true">Programar recordatorio</button>
    </div>
    <div class="notif-info">
      <div class="ni-title">Canales de notificación disponibles</div>
      <div class="ni-chips">
        <span class="ni-chip email">Email — gratuito vía Gmail SMTP</span>
        <span class="ni-chip wa">WhatsApp — requiere Twilio (twilio.com)</span>
        <span class="ni-chip sms">SMS — requiere Twilio</span>
      </div>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Cliente</th><th>Vehículo</th><th>Tipo</th><th>Canal</th><th>Fecha programada</th><th>Estado</th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!recordatorios.length"><td colspan="6"><div class="empty-state"><span class="empty-title">Sin recordatorios programados</span></div></td></tr>
            <tr v-for="r in recordatorios" :key="r.id">
              <td style="font-weight:600;color:var(--text)">{{ r.cliente }}</td>
              <td style="font-size:12px">{{ r.marca }} {{ r.modelo }} · {{ r.placa }}</td>
              <td><span :class="['badge', tipoBadge(r.tipo)]">{{ r.tipo }}</span></td>
              <td><span :class="['badge', canalBadge(r.canal)]">{{ r.canal }}</span></td>
              <td style="font-size:12px;color:var(--text-3)">{{ fmtFecha(r.fecha_envio) }}</td>
              <td>
                <span v-if="r.enviado" class="badge badge-green">Enviado</span>
                <span v-else class="badge badge-amber">Pendiente</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal modal-lg">
        <div class="modal-header"><h3>Programar recordatorio</h3><button class="btn btn-ghost btn-sm" @click="showModal = false">✕</button></div>
        <div class="modal-body">
          <div class="form-grid form-grid-2">
            <div class="form-group">
              <label>Cliente *</label>
              <input v-model="cSearch" placeholder="Buscar cliente..." @input="buscCli" />
              <div v-if="cSug.length" class="sug-box">
                <div v-for="c in cSug" :key="c.id" class="sug-item" @click="selCli(c)">{{ c.nombre }} — {{ c.telefono }}</div>
              </div>
              <div v-if="cSel" style="font-size:11px;color:var(--green);margin-top:3px">{{ cSel.nombre }}</div>
            </div>
            <div class="form-group">
              <label>Vehículo *</label>
              <select v-model="form.vehiculo_id" :disabled="!vehsCli.length">
                <option value="">Seleccionar...</option>
                <option v-for="v in vehsCli" :key="v.id" :value="v.id">{{ v.placa }} — {{ v.marca }} {{ v.modelo }}</option>
              </select>
            </div>
            <div class="form-group"><label>Tipo de recordatorio</label>
              <select v-model="form.tipo" @change="sugerirMsg">
                <option value="aceite">Cambio de aceite</option>
                <option value="frenos">Revisión de frenos</option>
                <option value="revision">Revisión general</option>
                <option value="llanta">Rotación de llantas</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div class="form-group"><label>Canal</label>
              <select v-model="form.canal">
                <option value="email">Email (gratuito)</option>
                <option value="whatsapp">WhatsApp (Twilio)</option>
                <option value="sms">SMS (Twilio)</option>
              </select>
            </div>
            <div class="form-group"><label>Fecha de envío *</label><input v-model="form.fecha_envio" type="datetime-local" /></div>
            <div class="form-group" style="grid-column:1/-1"><label>Mensaje *</label><textarea v-model="form.mensaje" rows="3" placeholder="Estimado cliente..."></textarea></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showModal = false">Cancelar</button>
          <button class="btn btn-primary" @click="guardar" :disabled="act"><span v-if="act" class="spinner"></span>Programar</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { recordatoriosAPI, clientesAPI, vehiculosAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const recordatorios = ref([]), loading = ref(true), act = ref(false), showModal = ref(false)
const cSearch = ref(''), cSug = ref([]), cSel = ref(null), vehsCli = ref([])
const form = ref({ cliente_id:null, vehiculo_id:'', tipo:'aceite', mensaje:'', canal:'email', fecha_envio:'' })
const msgs = { aceite:'Su vehículo necesita cambio de aceite próximamente. Llámenos para agendar su cita.', frenos:'Le recordamos revisar el sistema de frenos de su vehículo para mayor seguridad.', revision:'Es momento de la revisión preventiva de su vehículo. Lo esperamos en el taller.', llanta:'Recomendamos rotar las llantas de su vehículo para prolongar su vida útil.' }
const tipoBadge  = t => ({ aceite:'badge-amber', frenos:'badge-red', revision:'badge-blue', llanta:'badge-orange', otro:'badge-gray' })[t] || 'badge-gray'
const canalBadge = c => ({ whatsapp:'badge-green', sms:'badge-blue', email:'badge-amber' })[c] || 'badge-gray'
const fmtFecha = f => f ? new Date(f).toLocaleString('es-SV', { dateStyle:'medium', timeStyle:'short' }) : '—'
let timer
function buscCli() { clearTimeout(timer); timer = setTimeout(async () => { if (cSearch.value.length > 1) cSug.value = (await clientesAPI.listar({ q: cSearch.value })).slice(0,5) }, 300) }
async function selCli(c) { cSel.value = c; form.value.cliente_id = c.id; cSearch.value = c.nombre; cSug.value = []; vehsCli.value = await vehiculosAPI.listar({ cliente_id: c.id }) }
function sugerirMsg() { form.value.mensaje = msgs[form.value.tipo] || '' }
async function cargar() { try { recordatorios.value = await recordatoriosAPI.listar() } catch {} finally { loading.value = false } }
async function guardar() {
  act.value = true
  try { await recordatoriosAPI.crear(form.value); toast.success('Recordatorio programado'); showModal.value = false; await cargar() }
  catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
<style scoped>
.notif-info { background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); padding: 14px 18px; margin-bottom: 16px; }
.ni-title { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-bottom: 8px; }
.ni-chips { display: flex; gap: 7px; flex-wrap: wrap; }
.ni-chip { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; padding: 4px 10px; border-radius: 3px; }
.ni-chip.email { background: var(--blue-dim); color: var(--blue); border: 1px solid rgba(90,143,232,.2); }
.ni-chip.wa    { background: var(--green-dim); color: var(--green); border: 1px solid rgba(77,184,114,.2); }
.ni-chip.sms   { background: var(--amber-dim); color: var(--amber); border: 1px solid var(--amber-bdr); }
.sug-box { background: var(--bg-3); border: 1px solid var(--border-2); border-radius: var(--r-sm); margin-top: 4px; }
.sug-item { padding: 8px 12px; cursor: pointer; font-size: 12px; border-bottom: 1px solid var(--border); transition: background .1s; }
.sug-item:last-child { border-bottom: none; }
.sug-item:hover { background: var(--bg-4); }
</style>
