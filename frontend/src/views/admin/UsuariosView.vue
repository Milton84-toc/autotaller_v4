<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Usuarios del sistema</h1><p class="page-subtitle">Accesos y códigos de invitación</p></div>
    </div>
    <div class="tabs" style="margin-bottom:18px">
      <button class="tab" :class="{ active: tab === 'usuarios' }" @click="tab = 'usuarios'">Usuarios</button>
      <button class="tab" :class="{ active: tab === 'codigos' }" @click="tab = 'codigos'; cargarCodigos()">Códigos de invitación</button>
    </div>

    <!-- USUARIOS -->
    <div v-if="tab === 'usuarios'" class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Usuario</th><th>Email</th><th>Rol</th><th>Especialidad</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-for="u in usuarios" :key="u.id">
              <td>
                <div style="display:flex;align-items:center;gap:8px">
                  <div class="u-av">{{ u.nombre.charAt(0) }}</div>
                  <span style="font-weight:600;color:var(--text);font-size:13px">{{ u.nombre }}</span>
                </div>
              </td>
              <td style="font-size:11px;color:var(--text-3)">{{ u.email }}</td>
              <td><span :class="['badge', rolBadge(u.rol)]">{{ u.rol }}</span></td>
              <td style="font-size:12px;color:var(--text-3)">{{ u.especialidad || '—' }}</td>
              <td><span :class="['badge', u.activo ? 'badge-green' : 'badge-red']">{{ u.activo ? 'Activo' : 'Inactivo' }}</span></td>
              <td>
                <button v-if="u.id !== authStore.usuario?.id" class="btn btn-ghost btn-sm" @click="toggleU(u)">
                  {{ u.activo ? 'Desactivar' : 'Activar' }}
                </button>
                <span v-else style="font-size:11px;color:var(--text-3)">Tu cuenta</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- CODIGOS -->
    <div v-if="tab === 'codigos'">
      <div class="codigos-split">
        <!-- Info -->
        <div class="card">
          <div class="card-header"><span class="card-title">Códigos fijos configurados</span></div>
          <div class="card-body">
            <p style="font-size:13px;color:var(--text-2);line-height:1.7;margin-bottom:14px">Los usuarios que se registren como <strong style="color:var(--amber)">Técnico</strong> o <strong style="color:var(--amber)">Admin</strong> necesitan un código de invitación. Puedes usar los códigos fijos del servidor o generar códigos únicos de un solo uso.</p>
            <div class="cf-list">
              <div class="cf-row"><span class="badge badge-amber">Admin</span><code>{{ envCodes.admin }}</code><span style="font-size:10px;color:var(--text-3)">.env → CODIGO_ADMIN</span></div>
              <div class="cf-row"><span class="badge badge-blue">Técnico</span><code>{{ envCodes.tecnico }}</code><span style="font-size:10px;color:var(--text-3)">.env → CODIGO_TECNICO</span></div>
            </div>
          </div>
        </div>
        <!-- Generar -->
        <div class="card">
          <div class="card-header"><span class="card-title">Generar código único</span></div>
          <div class="card-body">
            <div class="form-grid" style="gap:12px">
              <div class="form-group"><label>Rol</label>
                <select v-model="cForm.rol">
                  <option value="tecnico">Técnico</option>
                  <option value="admin">Administrador</option>
                  <option value="usuario">Usuario</option>
                </select>
              </div>
              <div class="form-group"><label>Expira en horas (vacío = nunca)</label><input v-model.number="cForm.expira_horas" type="number" placeholder="24" min="1" /></div>
            </div>
            <button class="btn btn-primary" style="margin-top:12px;width:100%;justify-content:center" @click="genCodigo" :disabled="actC">
              <span v-if="actC" class="spinner"></span>Generar código
            </button>
            <div v-if="codigoGen" class="codigo-result">
              <div class="codigo-val">{{ codigoGen.codigo }}</div>
              <div style="font-size:11px;color:var(--text-3);margin-top:4px">Rol: {{ codigoGen.rol }} · {{ codigoGen.expira_en ? 'Expira: ' + new Date(codigoGen.expira_en).toLocaleString('es-SV') : 'Sin vencimiento' }}</div>
              <button class="btn btn-ghost btn-sm" style="margin-top:8px" @click="copiar(codigoGen.codigo)">Copiar código</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Historial -->
      <div class="card" style="margin-top:14px">
        <div class="card-header"><span class="card-title">Historial de códigos</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Código</th><th>Rol</th><th>Estado</th><th>Generado por</th><th>Expira</th><th>Usado por</th></tr></thead>
            <tbody>
              <tr v-if="!codigos.length"><td colspan="6"><div class="empty-state"><span class="empty-title">Sin códigos generados aún</span></div></td></tr>
              <tr v-for="c in codigos" :key="c.id">
                <td><code style="font-size:11px;color:var(--amber)">{{ c.codigo }}</code></td>
                <td><span :class="['badge', rolBadge(c.rol)]">{{ c.rol }}</span></td>
                <td>
                  <span v-if="c.usado" class="badge badge-gray">Usado</span>
                  <span v-else-if="c.expira_en && new Date(c.expira_en) < new Date()" class="badge badge-red">Expirado</span>
                  <span v-else class="badge badge-green">Disponible</span>
                </td>
                <td style="font-size:12px">{{ c.generado_por_nombre }}</td>
                <td style="font-size:11px;color:var(--text-3)">{{ c.expira_en ? new Date(c.expira_en).toLocaleDateString('es-SV') : '—' }}</td>
                <td style="font-size:11px;color:var(--text-3)">{{ c.usado_por_email || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import api from '@/services/api'
import { useToast } from 'vue-toastification'
const authStore = useAuthStore(), toast = useToast()
const tab = ref('usuarios'), usuarios = ref([]), codigos = ref([])
const loading = ref(true), actC = ref(false)
const cForm = ref({ rol:'tecnico', expira_horas:'' }), codigoGen = ref(null)
const envCodes = { admin: 'ADMIN-MASTER-2024', tecnico: 'TALLER-TEC-PRO' }
const rolBadge = r => ({ admin:'badge-amber', tecnico:'badge-blue', usuario:'badge-gray' })[r] || 'badge-gray'
async function cargarUsuarios() { loading.value = true; try { usuarios.value = await api.get('/usuarios') } catch {} finally { loading.value = false } }
async function cargarCodigos() { try { codigos.value = await api.get('/auth/codigos') } catch {} }
async function toggleU(u) { try { await api.patch(`/usuarios/${u.id}/toggle`); u.activo = !u.activo; toast.success(u.activo ? 'Activado' : 'Desactivado') } catch { toast.error('Error') } }
async function genCodigo() { actC.value = true; try { codigoGen.value = await api.post('/auth/codigos', cForm.value); await cargarCodigos(); toast.success('Código generado') } catch(e) { toast.error(e?.error || 'Error') } finally { actC.value = false } }
function copiar(t) { navigator.clipboard.writeText(t); toast.success('Copiado al portapapeles') }
onMounted(cargarUsuarios)
</script>
<style scoped>
.u-av { width: 26px; height: 26px; border-radius: 5px; background: var(--amber); color: #0c0c0e; display: flex; align-items: center; justify-content: center; font-family: var(--fd); font-size: 11px; font-weight: 800; flex-shrink: 0; }
.codigos-split { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.cf-list { display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid var(--border); }
.cf-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
code { font-family: monospace; font-size: 12px; color: var(--amber); background: var(--amber-dim); border: 1px solid var(--amber-bdr); padding: 2px 7px; border-radius: 3px; }
.codigo-result { margin-top: 12px; padding: 12px; background: var(--bg-3); border: 1px solid var(--amber-bdr); border-radius: var(--r-sm); }
.codigo-val { font-family: monospace; font-size: 1rem; font-weight: 700; color: var(--amber); letter-spacing: .05em; word-break: break-all; }
@media (max-width: 768px) { .codigos-split { grid-template-columns: 1fr; } }
</style>
