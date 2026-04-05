<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Mi perfil</h1>
        <p class="page-sub">Información personal y seguridad de la cuenta</p>
      </div>
    </div>

    <div class="perfil-grid">
      <!-- Avatar y datos básicos -->
      <div class="card">
        <div class="card-header"><span class="card-title">Información personal</span></div>
        <div class="card-body">
          <div class="avatar-section">
            <div class="big-av" @click="$refs.fotoInput.click()" title="Cambiar foto">
              <img v-if="fotoPreview" :src="fotoPreview" class="av-img" alt="foto" />
              <span v-else class="av-letter">{{ auth.usuario?.nombre?.charAt(0)?.toUpperCase() }}</span>
              <div class="av-overlay">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
              </div>
            </div>
            <input type="file" ref="fotoInput" accept="image/*" style="display:none" @change="cambiarFoto" />
            <div class="av-meta">
              <div class="av-name">{{ auth.usuario?.nombre }}</div>
              <div class="av-rol"><span :class="['badge', rolBadge]">{{ auth.usuario?.rol }}</span></div>
              <div class="av-email">{{ auth.usuario?.email }}</div>
              <div class="av-last" v-if="auth.usuario?.ultimo_login">Último acceso: {{ fmtFecha(auth.usuario.ultimo_login) }}</div>
            </div>
          </div>

          <div class="divider"></div>

          <form @submit.prevent="guardarPerfil" class="form-grid" style="gap:12px">
            <div class="form-group">
              <label>Nombre completo</label>
              <input v-model="form.nombre" />
            </div>
            <div class="form-group">
              <label>Teléfono</label>
              <input v-model="form.telefono" />
            </div>
            <div class="form-group">
              <label>DUI</label>
              <input v-model="form.dui" placeholder="00000000-0" />
            </div>
            <div class="form-group">
              <label>NIT</label>
              <input v-model="form.nit" placeholder="0000-000000-000-0" />
            </div>
            <div class="form-group" style="grid-column:1/-1">
              <label>Dirección</label>
              <input v-model="form.direccion" />
            </div>
            <div v-if="auth.isTecnico" class="form-group" style="grid-column:1/-1">
              <label>Especialidad</label>
              <select v-model="form.especialidad">
                <option value="">General</option>
                <option v-for="e in especialidades" :key="e" :value="e">{{ e }}</option>
              </select>
            </div>
            <div class="form-group" style="grid-column:1/-1">
              <label>Biografía / Notas</label>
              <textarea v-model="form.bio" rows="2" placeholder="Información adicional..."></textarea>
            </div>
            <div v-if="perfilMsg" class="auth-ok" style="grid-column:1/-1">{{ perfilMsg }}</div>
            <button type="submit" class="btn btn-primary" :disabled="loadingPerfil">
              <span v-if="loadingPerfil" class="spinner"></span>
              Guardar cambios
            </button>
          </form>
        </div>
      </div>

      <!-- Seguridad -->
      <div>
        <div class="card" style="margin-bottom:14px">
          <div class="card-header"><span class="card-title">Cambiar contraseña</span></div>
          <div class="card-body">
            <form @submit.prevent="cambiarPass" class="form-grid" style="gap:12px">
              <div class="form-group">
                <label>Contraseña actual</label>
                <div class="pass-wrap">
                  <input v-model="passForm.actual" :type="showP1 ? 'text' : 'password'" placeholder="••••••••" />
                  <button type="button" class="pass-eye" @click="showP1 = !showP1"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                </div>
              </div>
              <div class="form-group">
                <label>Nueva contraseña (mínimo 8 caracteres)</label>
                <div class="pass-wrap">
                  <input v-model="passForm.nueva" :type="showP2 ? 'text' : 'password'" placeholder="••••••••" minlength="8" />
                  <button type="button" class="pass-eye" @click="showP2 = !showP2"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                </div>
              </div>
              <div v-if="passErr" class="auth-err">{{ passErr }}</div>
              <div v-if="passOk" class="auth-ok">{{ passOk }}</div>
              <button type="submit" class="btn btn-primary" :disabled="loadingPass">
                <span v-if="loadingPass" class="spinner"></span>
                Actualizar contraseña
              </button>
            </form>
          </div>
        </div>

        <!-- Info de seguridad -->
        <div class="card">
          <div class="card-header"><span class="card-title">Seguridad de la cuenta</span></div>
          <div class="card-body">
            <div class="sec-items">
              <div class="sec-item">
                <div class="sec-icon sec-ok">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                </div>
                <div class="sec-info">
                  <div class="sec-title">Contraseña cifrada</div>
                  <div class="sec-desc">Tu contraseña está protegida con bcrypt (factor 12)</div>
                </div>
              </div>
              <div class="sec-item">
                <div class="sec-icon sec-ok">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <div class="sec-info">
                  <div class="sec-title">Sesión con JWT</div>
                  <div class="sec-desc">Token firmado, expira en 7 días</div>
                </div>
              </div>
              <div class="sec-item">
                <div class="sec-icon" :class="auth.usuario?.acepto_cookies ? 'sec-ok' : 'sec-warn'">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
                </div>
                <div class="sec-info">
                  <div class="sec-title">Cookies</div>
                  <div class="sec-desc">{{ auth.usuario?.acepto_cookies ? 'Aceptadas' : 'Solo cookies esenciales activas' }}</div>
                </div>
              </div>
              <div class="sec-item">
                <div class="sec-icon sec-ok">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <div class="sec-info">
                  <div class="sec-title">Términos aceptados</div>
                  <div class="sec-desc">Aceptaste los términos y condiciones al registrarte</div>
                </div>
              </div>
            </div>

            <div class="privacy-note">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Tus datos están protegidos bajo la Ley de Protección al Consumidor de El Salvador.
              Para ejercer derechos de acceso, rectificación o cancelación contacta a
              <a href="mailto:privacidad@autotaller.com">privacidad@autotaller.com</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { authAPI } from '@/services/api'
import { useToast } from 'vue-toastification'

const auth = useAuthStore()
const toast = useToast()
const loadingPerfil = ref(false), loadingPass = ref(false)
const perfilMsg = ref(''), passErr = ref(''), passOk = ref('')
const showP1 = ref(false), showP2 = ref(false)
const fotoPreview = ref(auth.usuario?.foto || null)
const fotoInput = ref(null)

const form = ref({ nombre:'', telefono:'', dui:'', nit:'', direccion:'', bio:'', especialidad:'' })
const passForm = ref({ actual:'', nueva:'' })

const especialidades = ['Motor y Transmisión','Frenos y Suspensión','Electrónica Automotriz','Aire Acondicionado','Carrocería y Pintura','Escape y Emisiones','Llantas y Alineación','Diagnosis OBD']

const rolBadge = computed(() => ({ admin:'badge-or', tecnico:'badge-blue', usuario:'badge-gray', atencion:'badge-green' })[auth.usuario?.rol] || 'badge-gray')

const fmtFecha = f => f ? new Date(f).toLocaleString('es-SV', { dateStyle:'medium', timeStyle:'short' }) : '—'

onMounted(() => {
  const u = auth.usuario
  form.value = { nombre: u?.nombre||'', telefono: u?.telefono||'', dui: u?.dui||'', nit: u?.nit||'', direccion: u?.direccion||'', bio: u?.bio||'', especialidad: u?.especialidad||'' }
  fotoPreview.value = u?.foto || null
})

async function guardarPerfil() {
  loadingPerfil.value = true; perfilMsg.value = ''
  try {
    await auth.actualizarPerfil(form.value)
    perfilMsg.value = 'Perfil actualizado correctamente'
    setTimeout(() => perfilMsg.value = '', 3000)
  } catch (e) { toast.error(e?.error || 'Error al guardar') }
  finally { loadingPerfil.value = false }
}

async function cambiarPass() {
  passErr.value = ''; passOk.value = ''
  if (!passForm.value.actual || !passForm.value.nueva) { passErr.value = 'Completa ambos campos'; return }
  if (passForm.value.nueva.length < 8) { passErr.value = 'Mínimo 8 caracteres'; return }
  loadingPass.value = true
  try {
    await authAPI.cambiarPassword({ password_actual: passForm.value.actual, password_nuevo: passForm.value.nueva })
    passOk.value = 'Contraseña actualizada correctamente'
    passForm.value = { actual:'', nueva:'' }
    setTimeout(() => passOk.value = '', 3000)
  } catch (e) { passErr.value = e?.error || 'Error al cambiar contraseña' }
  finally { loadingPass.value = false }
}

function cambiarFoto(e) {
  const file = e.target.files[0]
  if (!file) return
  if (file.size > 2 * 1024 * 1024) { toast.error('La imagen no debe superar 2MB'); return }
  const reader = new FileReader()
  reader.onload = async ev => {
    fotoPreview.value = ev.target.result
    try {
      await authAPI.actualizarFoto({ foto_base64: ev.target.result })
      auth.usuario.foto = ev.target.result
      localStorage.setItem('usuario', JSON.stringify(auth.usuario))
      toast.success('Foto actualizada')
    } catch { toast.error('Error al subir foto') }
  }
  reader.readAsDataURL(file)
}
</script>

<style scoped>
.perfil-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.avatar-section { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
.big-av { width: 72px; height: 72px; border-radius: 14px; background: var(--or); cursor: pointer; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; flex-shrink: 0; }
.av-img { width: 100%; height: 100%; object-fit: cover; }
.av-letter { font-size: 28px; font-weight: 800; color: #fff; }
.av-overlay { position: absolute; inset: 0; background: rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .15s; color: #fff; }
.big-av:hover .av-overlay { opacity: 1; }
.av-name { font-size: 14px; font-weight: 700; margin-bottom: 4px; }
.av-email { font-size: 11px; color: var(--t3); margin-top: 4px; }
.av-last { font-size: 10px; color: var(--t3); margin-top: 2px; }
.av-rol { margin-bottom: 2px; }

.auth-ok { background: var(--green-dim); border: 1px solid rgba(62,168,110,.2); border-radius: var(--rs); padding: 8px 11px; font-size: 12px; color: var(--green); }
.auth-err { background: var(--red-dim); border: 1px solid rgba(200,75,75,.2); border-radius: var(--rs); padding: 8px 11px; font-size: 12px; color: var(--red); }

.sec-items { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; }
.sec-item { display: flex; align-items: flex-start; gap: 10px; }
.sec-icon { width: 26px; height: 26px; border-radius: 6px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.sec-ok   { background: var(--green-dim); color: var(--green); border: 1px solid rgba(62,168,110,.2); }
.sec-warn { background: var(--amber-dim); color: var(--amber); border: 1px solid rgba(200,144,64,.2); }
.sec-title { font-size: 12px; font-weight: 600; }
.sec-desc { font-size: 11px; color: var(--t3); margin-top: 1px; }

.privacy-note { display: flex; align-items: flex-start; gap: 7px; font-size: 11px; color: var(--t3); background: var(--s3); border: 1px solid var(--b1); border-radius: var(--rs); padding: 10px 12px; line-height: 1.6; }
.privacy-note a { color: var(--or-2); }

@media (max-width: 900px) { .perfil-grid { grid-template-columns: 1fr; } }
</style>
