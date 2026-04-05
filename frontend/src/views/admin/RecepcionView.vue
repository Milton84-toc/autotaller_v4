<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Recepción de Vehículos</h1>
        <p class="page-subtitle">Registro de entrada y generación de orden de trabajo</p>
      </div>
    </div>

    <!-- Steps -->
    <div class="steps-bar">
      <div v-for="(s, i) in pasos" :key="i" class="step" :class="{ active: step === i, done: step > i }">
        <div class="step-n">{{ step > i ? '✓' : i + 1 }}</div>
        <div class="step-lbl">{{ s }}</div>
      </div>
    </div>

    <!-- Paso 1: Cliente -->
    <div v-if="step === 0" class="card">
      <div class="card-header"><span class="card-title">Datos del cliente</span></div>
      <div class="card-body">
        <label style="margin-bottom:6px">Buscar cliente existente</label>
        <div class="search-wrap" style="max-width:100%;margin-bottom:10px">
          <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="clienteQ" placeholder="Nombre, teléfono..." @input="buscarCliente" />
        </div>
        <div v-if="sugeridos.length" class="sugeridos">
          <div v-for="c in sugeridos" :key="c.id" class="sug-item" @click="selCliente(c)">
            <strong>{{ c.nombre }}</strong> — {{ c.telefono }}
          </div>
        </div>
        <div v-if="clienteSel" class="sel-banner">
          Cliente: <strong>{{ clienteSel.nombre }}</strong>
          <button class="btn btn-ghost btn-sm" @click="clienteSel = null; clienteQ = ''">Cambiar</button>
        </div>
        <div class="divider" style="margin:14px 0"></div>
        <div class="form-grid form-grid-2">
          <div class="form-group"><label>Nombre *</label><input v-model="fCliente.nombre" placeholder="Juan García" /></div>
          <div class="form-group"><label>Teléfono *</label><input v-model="fCliente.telefono" placeholder="7777-0000" /></div>
          <div class="form-group"><label>Email</label><input v-model="fCliente.email" type="email" placeholder="juan@email.com" /></div>
          <div class="form-group"><label>DUI</label><input v-model="fCliente.dui" placeholder="00000000-0" /></div>
        </div>
      </div>
    </div>

    <!-- Paso 2: Vehículo -->
    <div v-if="step === 1" class="card">
      <div class="card-header"><span class="card-title">Datos del vehículo</span></div>
      <div class="card-body">
        <div v-if="vehiculosCli.length" style="margin-bottom:14px">
          <label style="margin-bottom:7px">Vehículos del cliente</label>
          <div class="veh-chips">
            <div v-for="v in vehiculosCli" :key="v.id" class="veh-chip"
              :class="{ sel: vehSel?.id === v.id }" @click="selVehiculo(v)">
              <div style="font-weight:700;font-size:12px">{{ v.placa }}</div>
              <div style="font-size:11px;color:var(--text-3)">{{ v.marca }} {{ v.modelo }}</div>
            </div>
            <div class="veh-chip nuevo" @click="vehSel = null">Nuevo vehículo</div>
          </div>
        </div>
        <div class="form-grid form-grid-3">
          <div class="form-group"><label>Marca *</label><input v-model="fVeh.marca" placeholder="Toyota" /></div>
          <div class="form-group"><label>Modelo *</label><input v-model="fVeh.modelo" placeholder="Corolla" /></div>
          <div class="form-group"><label>Año *</label><input v-model.number="fVeh.anio" type="number" placeholder="2020" /></div>
          <div class="form-group"><label>Placa *</label><input v-model="fVeh.placa" placeholder="P-123456" style="text-transform:uppercase" /></div>
          <div class="form-group"><label>VIN</label><input v-model="fVeh.vin" placeholder="1HGCM..." /></div>
          <div class="form-group"><label>Color</label><input v-model="fVeh.color" placeholder="Blanco" /></div>
          <div class="form-group"><label>Tipo</label>
            <select v-model="fVeh.tipo">
              <option value="sedan">Sedán</option><option value="suv">SUV</option>
              <option value="pickup">Pickup</option><option value="moto">Moto</option>
              <option value="camion">Camión</option><option value="otro">Otro</option>
            </select>
          </div>
          <div class="form-group"><label>Kilometraje</label><input v-model.number="fOrden.kilometraje_entrada" type="number" placeholder="45000" /></div>
        </div>
        <div style="margin-top:14px">
          <label style="margin-bottom:7px">Nivel de combustible</label>
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-family:var(--fd);font-size:10px;color:var(--text-3)">E</span>
            <div class="fuel-gauge">
              <div v-for="i in 8" :key="i" class="fuel-seg" :class="{ active: i <= fOrden.nivel_combustible }" @click="fOrden.nivel_combustible = i"></div>
            </div>
            <span style="font-family:var(--fd);font-size:10px;color:var(--text-3)">F</span>
            <span style="font-family:var(--fd);font-size:12px;color:var(--amber)">{{ Math.round(fOrden.nivel_combustible/8*100) }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Paso 3: Checklist -->
    <div v-if="step === 2" class="card">
      <div class="card-header"><span class="card-title">Estado del vehículo</span></div>
      <div class="card-body">
        <div class="checklist-grid">
          <div v-for="item in checklist" :key="item.item" class="checklist-item">
            <span class="checklist-label">{{ item.item }}</span>
            <div class="checklist-opts">
              <button v-for="opt in checkOpts" :key="opt.val" class="checklist-btn"
                :class="{ active: item.estado === opt.val, [opt.val]: true }" @click="item.estado = opt.val">
                {{ opt.lbl }}
              </button>
            </div>
          </div>
        </div>
        <div class="form-group" style="margin-top:14px">
          <label>Observaciones generales</label>
          <textarea v-model="fOrden.observaciones_entrada" rows="3" placeholder="Daños visibles, solicitud del cliente..."></textarea>
        </div>
      </div>
    </div>

    <!-- Paso 4: Confirmación -->
    <div v-if="step === 3" class="card">
      <div class="card-header"><span class="card-title">Prioridad y fecha prometida</span></div>
      <div class="card-body">
        <div class="form-grid form-grid-2">
          <div class="form-group">
            <label>Prioridad</label>
            <div class="prioridad-opts">
              <button v-for="p in prioridades" :key="p.val" class="prio-btn"
                :class="{ active: fOrden.prioridad === p.val, ['p-'+p.val]: true }"
                @click="fOrden.prioridad = p.val">{{ p.label }}</button>
            </div>
          </div>
          <div class="form-group">
            <label>Fecha prometida de entrega</label>
            <input v-model="fOrden.fecha_prometida" type="datetime-local" />
          </div>
          <div class="form-group" v-if="auth.isAdmin">
            <label>Asignar técnico</label>
            <select v-model="fOrden.tecnico_id">
              <option value="">Sin asignar</option>
              <option v-for="t in tecnicos" :key="t.id" :value="t.id">{{ t.nombre }} — {{ t.especialidad || 'General' }}</option>
            </select>
          </div>
        </div>
        <div class="resumen">
          <div class="resumen-title">Resumen de la orden</div>
          <div class="resumen-row"><span>Cliente</span><strong>{{ clienteSel?.nombre || fCliente.nombre }}</strong></div>
          <div class="resumen-row"><span>Vehículo</span><strong>{{ fVeh.marca || vehSel?.marca }} {{ fVeh.modelo || vehSel?.modelo }}</strong></div>
          <div class="resumen-row"><span>Placa</span><strong>{{ (fVeh.placa || vehSel?.placa)?.toUpperCase() }}</strong></div>
          <div class="resumen-row"><span>Prioridad</span><strong>{{ fOrden.prioridad }}</strong></div>
        </div>
      </div>
    </div>

    <!-- Nav -->
    <div class="steps-nav">
      <button class="btn btn-ghost" @click="step--" :disabled="step === 0">Anterior</button>
      <button v-if="step < 3" class="btn btn-primary" @click="nextStep">Siguiente</button>
      <button v-else class="btn btn-primary btn-lg" @click="generarOrden" :disabled="loading">
        <span v-if="loading" class="spinner"></span>
        Generar Orden de Trabajo
      </button>
    </div>

    <!-- Resultado -->
    <div v-if="ordenCreada" class="modal-overlay" @click.self="ordenCreada = null">
      <div class="modal" style="text-align:center;padding:36px">
        <div style="font-family:var(--fd);font-size:1rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3);margin-bottom:8px">Orden generada exitosamente</div>
        <div class="orden-badge">{{ ordenCreada.numero_orden }}</div>
        <p style="color:var(--text-3);font-size:13px;margin:12px 0">La orden ha sido creada y registrada en el sistema</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:20px">
          <RouterLink :to="'/ordenes/' + ordenCreada.id" class="btn btn-primary">Ver orden</RouterLink>
          <button class="btn btn-ghost" @click="resetForm">Nueva recepción</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { clientesAPI, vehiculosAPI, ordenesAPI, tecnicosAPI } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'

const auth = useAuthStore(), toast = useToast()
const step = ref(0), loading = ref(false), ordenCreada = ref(null)
const sugeridos = ref([]), clienteQ = ref(''), clienteSel = ref(null)
const vehiculosCli = ref([]), vehSel = ref(null)
const tecnicos = ref([])

const pasos = ['Cliente', 'Vehículo', 'Estado del vehículo', 'Confirmar']
const checkOpts = [{ val:'ok', lbl:'OK' }, { val:'danado', lbl:'Dañado' }, { val:'falta', lbl:'Falta' }, { val:'na', lbl:'N/A' }]
const prioridades = [{ val:'baja', label:'Baja' }, { val:'normal', label:'Normal' }, { val:'alta', label:'Alta' }, { val:'urgente', label:'Urgente' }]

const fCliente = ref({ nombre:'', telefono:'', email:'', dui:'' })
const fVeh     = ref({ marca:'', modelo:'', anio:'', placa:'', vin:'', color:'', tipo:'sedan' })
const fOrden   = ref({ nivel_combustible:4, kilometraje_entrada:'', observaciones_entrada:'', fecha_prometida:'', prioridad:'normal', tecnico_id:'' })
const checklist = ref([
  'Espejo izquierdo','Espejo derecho','Parabrisas','Ventanas','Luces delanteras','Luces traseras',
  'Llanta delantera izq.','Llanta delantera der.','Llanta trasera izq.','Llanta trasera der.',
  'Llanta de repuesto','Gato','Radio','Alfombras','Tapicería'
].map(item => ({ item, estado:'ok', observacion:'' })))

let timer
function buscarCliente() {
  clearTimeout(timer)
  if (clienteQ.value.length < 2) { sugeridos.value = []; return }
  timer = setTimeout(async () => {
    const data = await clientesAPI.listar({ q: clienteQ.value })
    sugeridos.value = data.slice(0, 5)
  }, 300)
}
async function selCliente(c) {
  clienteSel.value = c; sugeridos.value = []; clienteQ.value = c.nombre
  vehiculosCli.value = await vehiculosAPI.listar({ cliente_id: c.id })
}
function selVehiculo(v) {
  vehSel.value = v
  fVeh.value = { marca:v.marca, modelo:v.modelo, anio:v.anio, placa:v.placa, vin:v.vin||'', color:v.color||'', tipo:v.tipo }
}
function nextStep() {
  if (step.value === 0 && !clienteSel.value && !fCliente.value.nombre) { toast.error('Ingresa o selecciona un cliente'); return }
  if (step.value === 1 && (!fVeh.value.marca || !fVeh.value.placa)) { toast.error('Completa marca y placa'); return }
  step.value++
}
async function generarOrden() {
  loading.value = true
  try {
    let cId = clienteSel.value?.id
    if (!cId) { const r = await clientesAPI.crear(fCliente.value); cId = r.id }
    let vId = vehSel.value?.id
    if (!vId) { const r = await vehiculosAPI.crear({ ...fVeh.value, cliente_id: cId }); vId = r.id }
    const r = await ordenesAPI.crear({ vehiculo_id: vId, cliente_id: cId, ...fOrden.value, checklist: checklist.value })
    ordenCreada.value = r
    toast.success('Orden generada: ' + r.numero_orden)
  } catch (err) { toast.error(err?.error || 'Error al generar orden') }
  finally { loading.value = false }
}
function resetForm() {
  ordenCreada.value = null; step.value = 0; clienteSel.value = null; vehSel.value = null; clienteQ.value = ''
  fCliente.value = { nombre:'', telefono:'', email:'', dui:'' }
  fVeh.value = { marca:'', modelo:'', anio:'', placa:'', vin:'', color:'', tipo:'sedan' }
  fOrden.value = { nivel_combustible:4, kilometraje_entrada:'', observaciones_entrada:'', fecha_prometida:'', prioridad:'normal', tecnico_id:'' }
  checklist.value.forEach(i => i.estado = 'ok')
}
onMounted(async () => { try { tecnicos.value = await tecnicosAPI.listar() } catch {} })
</script>

<style scoped>
.steps-bar { display: flex; background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); overflow: hidden; margin-bottom: 18px; }
.step { flex: 1; display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-right: 1px solid var(--border); transition: background .15s; }
.step:last-child { border-right: none; }
.step.active { background: var(--amber-dim); }
.step.done { background: rgba(77,184,114,.07); }
.step-n { width: 22px; height: 22px; border-radius: 50%; background: var(--bg-4); display: flex; align-items: center; justify-content: center; font-family: var(--fd); font-size: 10px; font-weight: 800; flex-shrink: 0; }
.step.active .step-n { background: var(--amber); color: #0c0c0e; }
.step.done .step-n { background: var(--green); color: #0c0c0e; }
.step-lbl { font-family: var(--fd); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--text-3); }
.step.active .step-lbl { color: var(--text); }
.sugeridos { background: var(--bg-3); border: 1px solid var(--border-2); border-radius: var(--r-sm); margin-bottom: 8px; }
.sug-item { padding: 9px 13px; cursor: pointer; font-size: 13px; border-bottom: 1px solid var(--border); transition: background .1s; }
.sug-item:last-child { border-bottom: none; }
.sug-item:hover { background: var(--bg-4); }
.sel-banner { display: flex; align-items: center; justify-content: space-between; background: var(--green-dim); border: 1px solid rgba(77,184,114,.25); border-radius: var(--r-sm); padding: 9px 13px; font-size: 13px; color: var(--green); }
.veh-chips { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 14px; }
.veh-chip { padding: 8px 12px; background: var(--bg-3); border: 1px solid var(--border-2); border-radius: var(--r-sm); cursor: pointer; transition: all .12s; }
.veh-chip:hover, .veh-chip.sel { border-color: var(--amber); background: var(--amber-dim); }
.veh-chip.nuevo { color: var(--amber); border-style: dashed; }
.prioridad-opts { display: flex; gap: 6px; margin-top: 5px; }
.prio-btn { flex: 1; padding: 7px 10px; border-radius: var(--r-sm); border: 1px solid var(--border-2); background: transparent; cursor: pointer; font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--text-3); transition: all .12s; }
.prio-btn.active.p-baja    { background: var(--blue-dim);   color: var(--blue);   border-color: rgba(90,143,232,.3); }
.prio-btn.active.p-normal  { background: var(--green-dim);  color: var(--green);  border-color: rgba(77,184,114,.3); }
.prio-btn.active.p-alta    { background: var(--amber-dim);  color: var(--amber);  border-color: var(--amber-bdr); }
.prio-btn.active.p-urgente { background: var(--red-dim);    color: var(--red);    border-color: rgba(224,80,80,.3); }
.resumen { background: var(--bg-3); border: 1px solid var(--border); border-radius: var(--r-sm); padding: 14px; margin-top: 16px; }
.resumen-title { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-bottom: 10px; }
.resumen-row { display: flex; justify-content: space-between; font-size: 13px; padding: 5px 0; border-bottom: 1px solid var(--border); color: var(--text-2); }
.resumen-row:last-child { border-bottom: none; }
.resumen-row strong { color: var(--text); }
.steps-nav { display: flex; justify-content: space-between; margin-top: 16px; }
.orden-badge { font-family: var(--fd); font-size: 2rem; font-weight: 900; color: var(--amber); background: var(--amber-dim); border: 1px solid var(--amber-bdr); border-radius: var(--r); padding: 12px 28px; display: inline-block; margin: 8px 0; letter-spacing: .06em; }
</style>
