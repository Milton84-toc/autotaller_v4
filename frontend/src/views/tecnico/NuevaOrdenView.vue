<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Nueva orden de trabajo</h1><p class="page-subtitle">Registro rápido desde taller</p></div>
    </div>
    <div class="card" style="max-width:700px">
      <div class="card-body">
        <!-- Cliente -->
        <div style="margin-bottom:18px">
          <label style="font-size:11px;margin-bottom:6px">Buscar cliente</label>
          <div class="search-wrap" style="max-width:100%;margin-bottom:8px">
            <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input v-model="cQ" placeholder="Nombre o teléfono..." @input="buscCli" />
          </div>
          <div v-if="cSug.length" class="sug-box">
            <div v-for="c in cSug" :key="c.id" class="sug-item" @click="selCli(c)">{{ c.nombre }} — {{ c.telefono }}</div>
          </div>
          <div v-if="cSel" class="sel-ok">Cliente: <strong>{{ cSel.nombre }}</strong><button class="btn btn-ghost btn-sm" @click="cSel=null;cQ=''">Cambiar</button></div>
        </div>

        <!-- Vehículo -->
        <div v-if="vehiculosCli.length && !cSel" style="display:none"></div>
        <div v-if="cSel && vehiculosCli.length" style="margin-bottom:14px">
          <label style="margin-bottom:6px">Vehículo del cliente</label>
          <div class="veh-chips">
            <div v-for="v in vehiculosCli" :key="v.id" class="veh-chip" :class="{ sel: vSel?.id === v.id }" @click="selVeh(v)">
              <strong>{{ v.placa }}</strong> — {{ v.marca }} {{ v.modelo }}
            </div>
          </div>
        </div>

        <div class="form-grid form-grid-2">
          <div class="form-group"><label>Placa *</label><input v-model="fVeh.placa" style="text-transform:uppercase" placeholder="P-123456" /></div>
          <div class="form-group"><label>Marca *</label><input v-model="fVeh.marca" placeholder="Toyota" /></div>
          <div class="form-group"><label>Modelo</label><input v-model="fVeh.modelo" placeholder="Corolla" /></div>
          <div class="form-group"><label>Año</label><input v-model.number="fVeh.anio" type="number" placeholder="2020" /></div>
          <div class="form-group"><label>Kilometraje</label><input v-model.number="fOrden.kilometraje_entrada" type="number" /></div>
          <div class="form-group"><label>Prioridad</label>
            <select v-model="fOrden.prioridad">
              <option value="baja">Baja</option><option value="normal">Normal</option><option value="alta">Alta</option><option value="urgente">Urgente</option>
            </select>
          </div>
          <div class="form-group" style="grid-column:1/-1"><label>Observaciones del cliente</label><textarea v-model="fOrden.observaciones_entrada" rows="2" placeholder="Motivo de ingreso, síntomas..."></textarea></div>
        </div>

        <div style="margin-top:16px">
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

        <div v-if="err" style="margin-top:12px;background:var(--red-dim);border:1px solid rgba(224,80,80,.25);border-radius:var(--r-sm);padding:8px 12px;font-size:13px;color:var(--red)">{{ err }}</div>

        <button class="btn btn-primary btn-lg" style="margin-top:18px;width:100%;justify-content:center" @click="crear" :disabled="loading">
          <span v-if="loading" class="spinner"></span>
          Generar orden de trabajo
        </button>
      </div>
    </div>

    <div v-if="ordenCreada" class="modal-overlay" @click.self="ordenCreada = null">
      <div class="modal" style="text-align:center;padding:36px">
        <div class="orden-badge-big">{{ ordenCreada.numero_orden }}</div>
        <p style="color:var(--text-3);font-size:13px;margin:12px 0">Orden creada exitosamente</p>
        <div style="display:flex;gap:10px;justify-content:center">
          <RouterLink :to="'/tecnico/orden/' + ordenCreada.id" class="btn btn-primary">Ver orden</RouterLink>
          <button class="btn btn-ghost" @click="reset">Nueva orden</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { clientesAPI, vehiculosAPI, ordenesAPI } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
const auth = useAuthStore(), toast = useToast()
const cQ = ref(''), cSug = ref([]), cSel = ref(null), vehiculosCli = ref([]), vSel = ref(null)
const fVeh = ref({ placa:'', marca:'', modelo:'', anio:new Date().getFullYear(), tipo:'sedan', color:'', vin:'' })
const fOrden = ref({ nivel_combustible:4, kilometraje_entrada:'', observaciones_entrada:'', prioridad:'normal' })
const loading = ref(false), err = ref(''), ordenCreada = ref(null)
let timer
function buscCli() { clearTimeout(timer); timer = setTimeout(async () => { if (cQ.value.length > 1) cSug.value = (await clientesAPI.listar({ q: cQ.value })).slice(0,5) }, 300) }
async function selCli(c) { cSel.value = c; cQ.value = c.nombre; cSug.value = []; vehiculosCli.value = await vehiculosAPI.listar({ cliente_id: c.id }) }
function selVeh(v) { vSel.value = v; Object.assign(fVeh.value, { placa:v.placa, marca:v.marca, modelo:v.modelo, anio:v.anio, tipo:v.tipo, color:v.color||'', vin:v.vin||'' }) }
async function crear() {
  err.value = ''
  if (!cSel.value && !fVeh.value.placa) { err.value = 'Ingresa o selecciona un cliente y placa'; return }
  loading.value = true
  try {
    let cId = cSel.value?.id
    if (!cId) { const r = await clientesAPI.crear({ nombre: 'Cliente '+fVeh.value.placa, telefono: '0000-0000' }); cId = r.id }
    let vId = vSel.value?.id
    if (!vId) { const r = await vehiculosAPI.crear({ ...fVeh.value, cliente_id: cId }); vId = r.id }
    const r = await ordenesAPI.crear({ vehiculo_id: vId, cliente_id: cId, ...fOrden.value })
    ordenCreada.value = r
  } catch(e) { err.value = e?.error || 'Error al crear orden' } finally { loading.value = false }
}
function reset() { ordenCreada.value = null; cSel.value = null; vSel.value = null; cQ.value = ''; fVeh.value = { placa:'', marca:'', modelo:'', anio:new Date().getFullYear(), tipo:'sedan', color:'', vin:'' }; fOrden.value = { nivel_combustible:4, kilometraje_entrada:'', observaciones_entrada:'', prioridad:'normal' } }
</script>
<style scoped>
.sug-box { background:var(--bg-3);border:1px solid var(--border-2);border-radius:var(--r-sm);margin-bottom:8px }
.sug-item { padding:8px 12px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--border);transition:background .1s }
.sug-item:hover { background:var(--bg-4) }
.sug-item:last-child { border-bottom:none }
.sel-ok { display:flex;align-items:center;justify-content:space-between;background:var(--green-dim);border:1px solid rgba(77,184,114,.25);border-radius:var(--r-sm);padding:8px 12px;font-size:13px;color:var(--green) }
.veh-chips { display:flex;flex-wrap:wrap;gap:7px;margin-bottom:12px }
.veh-chip { padding:7px 12px;background:var(--bg-3);border:1px solid var(--border-2);border-radius:var(--r-sm);cursor:pointer;font-size:12px;transition:all .12s }
.veh-chip:hover,.veh-chip.sel { border-color:var(--amber);background:var(--amber-dim) }
.orden-badge-big { font-family:var(--fd);font-size:2rem;font-weight:900;color:var(--amber);background:var(--amber-dim);border:1px solid var(--amber-bdr);border-radius:var(--r);padding:14px 28px;display:inline-block;margin:8px 0;letter-spacing:.06em }
</style>
