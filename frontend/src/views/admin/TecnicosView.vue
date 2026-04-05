<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Técnicos</h1><p class="page-subtitle">Personal y productividad</p></div>
      <button class="btn btn-primary" v-if="auth.isAdmin" @click="showModal = true">Registrar técnico</button>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else class="tec-grid">
      <div v-for="t in tecnicos" :key="t.id" class="tec-card">
        <div class="tc-header">
          <div class="tc-av">{{ t.nombre.charAt(0) }}</div>
          <div class="tc-info">
            <div class="tc-nombre">{{ t.nombre }}</div>
            <div class="tc-esp">{{ t.especialidad || 'General' }}</div>
          </div>
        </div>
        <div class="tc-stats">
          <div class="tc-stat">
            <div class="tc-stat-v">{{ t.trabajos_activos }}</div>
            <div class="tc-stat-l">Activos</div>
          </div>
          <div class="tc-sep"></div>
          <div class="tc-stat">
            <div class="tc-stat-v">{{ t.total_trabajos }}</div>
            <div class="tc-stat-l">Total</div>
          </div>
        </div>
        <div class="tc-prog-wrap">
          <div class="tc-prog" :style="{ width: Math.min(100, t.total_trabajos/50*100) + '%' }"></div>
        </div>
        <div v-if="t.email" class="tc-contact">{{ t.email }}</div>
      </div>
      <div v-if="!tecnicos.length" class="empty-state" style="grid-column:1/-1"><span class="empty-title">Sin técnicos registrados</span></div>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header"><h3>Registrar técnico</h3><button class="btn btn-ghost btn-sm" @click="showModal = false">✕</button></div>
        <div class="modal-body">
          <div class="form-grid" style="gap:12px">
            <div class="form-group"><label>Nombre *</label><input v-model="form.nombre" /></div>
            <div class="form-group"><label>Email *</label><input v-model="form.email" type="email" /></div>
            <div class="form-group">
              <label>Contraseña *</label>
              <div class="pass-wrap"><input v-model="form.password" type="password" /><button type="button" class="pass-eye" @click="showP = !showP">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button></div>
            </div>
            <div class="form-group"><label>Especialidad</label>
              <select v-model="form.especialidad">
                <option value="">General</option>
                <option v-for="e in especialidades" :key="e" :value="e">{{ e }}</option>
              </select>
            </div>
            <div class="form-group"><label>Teléfono</label><input v-model="form.telefono" /></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showModal = false">Cancelar</button>
          <button class="btn btn-primary" @click="guardar" :disabled="act"><span v-if="act" class="spinner"></span>Registrar</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { tecnicosAPI } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
import api from '@/services/api'
const auth = useAuthStore(), toast = useToast()
const tecnicos = ref([]), loading = ref(true), act = ref(false), showModal = ref(false), showP = ref(false)
const form = ref({ nombre:'', email:'', password:'', especialidad:'', telefono:'', rol:'tecnico' })
const especialidades = ['Motor y Transmisión', 'Frenos y Suspensión', 'Electrónica Automotriz', 'Aire Acondicionado', 'Carrocería y Pintura', 'Escape y Emisiones', 'Llantas y Alineación', 'Diagnosis OBD']
async function cargar() { try { tecnicos.value = await tecnicosAPI.listar() } catch {} finally { loading.value = false } }
async function guardar() {
  act.value = true
  try { await api.post('/auth/register', { ...form.value, rol:'tecnico', codigo_invitacion: import.meta.env.VITE_CODIGO_TECNICO || 'TALLER-TEC-PRO' }); toast.success('Técnico registrado'); showModal.value = false; form.value = { nombre:'', email:'', password:'', especialidad:'', telefono:'', rol:'tecnico' }; await cargar() }
  catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
<style scoped>
.tec-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px,1fr)); gap: 14px; }
.tec-card { background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); padding: 18px; transition: all .15s; }
.tec-card:hover { border-color: var(--border-2); transform: translateY(-1px); box-shadow: var(--shadow); }
.tc-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.tc-av { width: 44px; height: 44px; border-radius: 10px; background: var(--amber); color: #0c0c0e; display: flex; align-items: center; justify-content: center; font-family: var(--fd); font-size: 1.2rem; font-weight: 800; flex-shrink: 0; }
.tc-nombre { font-family: var(--fd); font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; }
.tc-esp { font-size: 11px; color: var(--text-3); margin-top: 2px; }
.tc-stats { display: flex; align-items: center; justify-content: center; gap: 20px; margin-bottom: 12px; }
.tc-stat { text-align: center; }
.tc-stat-v { font-family: var(--fd); font-size: 1.6rem; font-weight: 800; line-height: 1; }
.tc-stat-l { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); }
.tc-sep { width: 1px; height: 28px; background: var(--border-2); }
.tc-prog-wrap { height: 3px; background: var(--bg-4); border-radius: 99px; overflow: hidden; margin-bottom: 10px; }
.tc-prog { height: 100%; background: linear-gradient(90deg, var(--amber), var(--green)); border-radius: 99px; transition: width 1s ease; }
.tc-contact { font-size: 11px; color: var(--text-3); }
</style>
