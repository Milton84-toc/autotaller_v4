<template>
  <div class="login-root">
    <div class="login-left">
      <div class="ll-inner">
        <div class="brand">
          <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="8" fill="#d4601a"/>
            <path d="M10 30L20 10L30 30" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M14 23h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
          </svg>
          <div>
            <div class="brand-name">AutoTaller Pro</div>
            <div class="brand-ver">Sistema de gestión v4</div>
          </div>
        </div>

        <div class="hero-img-wrap">
          <img src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=700&q=80&auto=format&fit=crop" alt="Taller" class="hero-img" />
          <div class="hero-overlay">
            <div class="hero-stats">
              <div class="hs"><div class="hs-v">4</div><div class="hs-l">Roles</div></div>
              <div class="hs-sep"></div>
              <div class="hs"><div class="hs-v">15+</div><div class="hs-l">Módulos</div></div>
              <div class="hs-sep"></div>
              <div class="hs"><div class="hs-v">DTE</div><div class="hs-l">Factura SV</div></div>
            </div>
          </div>
        </div>

        <div class="ll-features">
          <div class="lf" v-for="f in feats" :key="f"><span class="lf-dot"></span>{{ f }}</div>
        </div>
      </div>
    </div>

    <div class="login-right">
      <div class="login-card">
        <!-- Tabs -->
        <div class="login-tabs">
          <button class="lt" :class="{ active: mode === 'login' }" @click="mode = 'login'">Ingresar</button>
          <button class="lt" :class="{ active: mode === 'register' }" @click="mode = 'register'">Crear cuenta</button>
        </div>

        <!-- LOGIN -->
        <form v-if="mode === 'login'" @submit.prevent="doLogin" class="auth-form">
          <div class="form-group">
            <label>Correo electrónico</label>
            <input v-model="lf.email" type="email" placeholder="correo@ejemplo.com" required autofocus autocomplete="email" />
          </div>
          <div class="form-group">
            <label>Contraseña</label>
            <div class="pass-wrap">
              <input v-model="lf.password" :type="showP ? 'text' : 'password'" placeholder="••••••••" required autocomplete="current-password" />
              <button type="button" class="pass-eye" @click="showP = !showP">
                <svg v-if="!showP" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              </button>
            </div>
          </div>

          <div v-if="err" class="auth-err">{{ err }}</div>

          <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:11px" :disabled="loading">
            <span v-if="loading" class="spinner"></span>
            {{ loading ? 'Verificando...' : 'Ingresar al sistema' }}
          </button>

          <div class="security-note">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Conexión cifrada SSL · Rate limiting activo · Auditoría habilitada
          </div>
        </form>

        <!-- REGISTRO -->
        <form v-else @submit.prevent="doRegister" class="auth-form">
          <div class="form-group">
            <label>Nombre completo *</label>
            <input v-model="rf.nombre" placeholder="Juan García" required autocomplete="name" />
          </div>
          <div class="form-grid fg-2">
            <div class="form-group">
              <label>Email *</label>
              <input v-model="rf.email" type="email" placeholder="juan@email.com" required autocomplete="email" />
            </div>
            <div class="form-group">
              <label>Teléfono</label>
              <input v-model="rf.telefono" placeholder="7777-0000" autocomplete="tel" />
            </div>
          </div>
          <div class="form-group">
            <label>Contraseña * (mínimo 8 caracteres)</label>
            <div class="pass-wrap">
              <input v-model="rf.password" :type="showP ? 'text' : 'password'" placeholder="Mínimo 8 caracteres" required minlength="8" autocomplete="new-password" />
              <button type="button" class="pass-eye" @click="showP = !showP">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
            <div class="pass-strength" v-if="rf.password">
              <div class="ps-bar" :class="strengthClass"></div>
              <span class="ps-label">{{ strengthLabel }}</span>
            </div>
          </div>

          <div class="form-group">
            <label>Tipo de cuenta</label>
            <div class="rol-grid">
              <div v-for="r in roles" :key="r.val" class="rol-card"
                :class="{ active: rf.rol === r.val }" @click="rf.rol = r.val">
                <div class="rc-icon" v-html="r.icon"></div>
                <div class="rc-name">{{ r.label }}</div>
                <div class="rc-desc">{{ r.desc }}</div>
                <div v-if="r.locked" class="rc-lock">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
                  Requiere código
                </div>
              </div>
            </div>
          </div>

          <div v-if="rf.rol !== 'usuario'" class="form-group">
            <label>Código de invitación *</label>
            <input v-model="rf.codigo_invitacion" placeholder="Proporcionado por el administrador" />
            <div class="field-hint">Este rol requiere autorización del administrador del taller</div>
          </div>

          <div v-if="rf.rol === 'tecnico'" class="form-group">
            <label>Especialidad</label>
            <select v-model="rf.especialidad">
              <option value="">General</option>
              <option v-for="e in especialidades" :key="e" :value="e">{{ e }}</option>
            </select>
          </div>

          <!-- Términos y condiciones -->
          <label class="terms-check">
            <input type="checkbox" v-model="rf.acepto_terminos" required />
            <span>Acepto los <a href="#" @click.prevent="showTerms = true">términos y condiciones</a> y la <a href="#" @click.prevent="$parent.$parent.showPolicy = true">política de privacidad</a></span>
          </label>

          <div v-if="err" class="auth-err">{{ err }}</div>
          <div v-if="okMsg" class="auth-ok">{{ okMsg }}</div>

          <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:11px" :disabled="loading || !rf.acepto_terminos">
            <span v-if="loading" class="spinner"></span>
            {{ loading ? 'Creando cuenta...' : 'Crear cuenta' }}
          </button>

          <div class="first-user-hint">
            Si eres el primer usuario del sistema, quedarás registrado automáticamente como Administrador.
          </div>
        </form>
      </div>
    </div>

    <!-- Modal términos -->
    <div v-if="showTerms" class="overlay" @click.self="showTerms = false">
      <div class="modal modal-lg">
        <div class="modal-header">
          <h3>Términos y condiciones de uso</h3>
          <button class="btn btn-ghost btn-sm btn-icon" @click="showTerms = false">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="modal-body" style="font-size:13px;color:var(--t2);line-height:1.8">
          <h3 style="margin-bottom:10px;color:var(--t1)">AutoTaller Pro — Términos de Uso</h3>
          <p>Al utilizar este sistema, el usuario acepta que:</p>
          <ul style="margin:10px 0 10px 18px;display:flex;flex-direction:column;gap:6px">
            <li>Los datos ingresados son verídicos y de su responsabilidad.</li>
            <li>La información personal será tratada según la Ley de Protección al Consumidor de El Salvador.</li>
            <li>Las firmas digitales capturadas en el sistema tienen validez contractual.</li>
            <li>Las facturas electrónicas generadas cumplen con los requisitos de la DGII de El Salvador.</li>
            <li>El uso indebido del sistema puede resultar en la suspensión de la cuenta.</li>
            <li>AutoTaller Pro puede modificar estos términos con previo aviso.</li>
          </ul>
          <p><strong style="color:var(--t1)">Responsabilidad:</strong> El taller se compromete a prestar los servicios con calidad y en los tiempos acordados. Cualquier reclamo debe presentarse dentro de los 30 días posteriores al servicio.</p>
          <p style="margin-top:10px"><strong style="color:var(--t1)">Garantías:</strong> Los trabajos realizados tienen garantía según lo especificado en la orden de trabajo y la garantía emitida.</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showTerms = false">Cerrar</button>
          <button class="btn btn-primary" @click="rf.acepto_terminos = true; showTerms = false">Aceptar términos</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api from '@/services/api'

const router = useRouter()
const auth = useAuthStore()
const mode = ref('login')
const loading = ref(false)
const err = ref('')
const okMsg = ref('')
const showP = ref(false)
const showTerms = ref(false)

const lf = ref({ email: '', password: '' })
const rf = ref({ nombre: '', email: '', password: '', telefono: '', rol: 'usuario', especialidad: '', codigo_invitacion: '', acepto_terminos: false })

const feats = ['Recepción y órdenes de trabajo', 'Diagnóstico por sistema mecánico', 'Firma digital de cotizaciones', 'Factura electrónica DTE — El Salvador', 'Chat de soporte en tiempo real', 'Portal completo para clientes']

const especialidades = ['Motor y Transmisión', 'Frenos y Suspensión', 'Electrónica Automotriz', 'Aire Acondicionado', 'Carrocería y Pintura', 'Escape y Emisiones', 'Llantas y Alineación', 'Diagnosis OBD']

const roles = [
  { val: 'usuario',  label: 'Cliente',        desc: 'Portal de seguimiento y reclamos', locked: false,
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
  { val: 'tecnico',  label: 'Técnico',         desc: 'Diagnóstico y reparaciones', locked: true,
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>' },
  { val: 'atencion', label: 'Atención',        desc: 'Soporte y reclamos de clientes', locked: true,
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' },
  { val: 'admin',    label: 'Administrador',   desc: 'Acceso total al sistema', locked: true,
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' },
]

const strength = computed(() => {
  const p = rf.value.password
  let s = 0
  if (p.length >= 8) s++
  if (/[A-Z]/.test(p)) s++
  if (/[0-9]/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return s
})
const strengthClass = computed(() => ['', 'weak', 'fair', 'good', 'strong'][strength.value])
const strengthLabel = computed(() => ['', 'Débil', 'Regular', 'Buena', 'Fuerte'][strength.value])

const destinos = { admin: '/', tecnico: '/tecnico', usuario: '/portal', atencion: '/atencion' }

async function doLogin() {
  loading.value = true; err.value = ''
  try {
    await auth.login(lf.value.email, lf.value.password)
    router.push(destinos[auth.rol] || '/')
  } catch (e) { err.value = e?.error || 'Credenciales incorrectas' }
  finally { loading.value = false }
}

async function doRegister() {
  loading.value = true; err.value = ''; okMsg.value = ''
  try {
    const data = await api.post('/auth/register', rf.value)
    okMsg.value = `${data.mensaje} — Ahora puedes ingresar`
    setTimeout(() => { mode.value = 'login'; lf.value.email = rf.value.email; okMsg.value = '' }, 2200)
  } catch (e) { err.value = e?.error || 'Error al registrar' }
  finally { loading.value = false }
}
</script>

<style scoped>
.login-root { display: flex; min-height: 100vh; background: var(--s0); }

.login-left {
  width: 400px; flex-shrink: 0;
  background: var(--s1); border-right: 1px solid var(--b1);
  display: flex; flex-direction: column;
}
.ll-inner { padding: 28px; display: flex; flex-direction: column; gap: 22px; height: 100%; }
.brand { display: flex; align-items: center; gap: 12px; }
.brand-name { font-size: 1rem; font-weight: 800; letter-spacing: -0.01em; line-height: 1; }
.brand-ver { font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .12em; color: var(--or); margin-top: 2px; }

.hero-img-wrap { position: relative; border-radius: var(--r); overflow: hidden; }
.hero-img { width: 100%; height: 210px; object-fit: cover; display: block; }
.hero-overlay { position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(to top, rgba(0,0,0,.85), transparent); padding: 14px; }
.hero-stats { display: flex; align-items: center; gap: 14px; }
.hs { text-align: center; }
.hs-v { font-size: 1.4rem; font-weight: 800; color: var(--or-2); line-height: 1; }
.hs-l { font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: rgba(255,255,255,.5); margin-top: 1px; }
.hs-sep { width: 1px; height: 28px; background: rgba(255,255,255,.15); }

.ll-features { display: flex; flex-direction: column; gap: 8px; margin-top: auto; }
.lf { display: flex; align-items: center; gap: 9px; font-size: 12px; color: var(--t3); }
.lf-dot { width: 4px; height: 4px; border-radius: 50%; background: var(--or); flex-shrink: 0; }

.login-right { flex: 1; display: flex; align-items: center; justify-content: center; padding: 32px; }
.login-card { width: 100%; max-width: 420px; }

.login-tabs { display: flex; border-bottom: 1px solid var(--b1); margin-bottom: 22px; }
.lt { flex: 1; padding: 10px; text-align: center; font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--t3); cursor: pointer; border: none; background: transparent; border-bottom: 2px solid transparent; margin-bottom: -1px; transition: all .13s; }
.lt.active { color: var(--or-2); border-bottom-color: var(--or); }

.auth-form { display: flex; flex-direction: column; gap: 14px; }
.auth-err { background: var(--red-dim); border: 1px solid rgba(200,75,75,.2); border-radius: var(--rs); padding: 8px 11px; font-size: 12px; color: var(--red); }
.auth-ok { background: var(--green-dim); border: 1px solid rgba(62,168,110,.2); border-radius: var(--rs); padding: 8px 11px; font-size: 12px; color: var(--green); }

.pass-strength { display: flex; align-items: center; gap: 8px; margin-top: 5px; }
.ps-bar { height: 3px; border-radius: 99px; flex: 1; background: var(--s4); transition: all .3s; }
.ps-bar.weak   { background: var(--red); width: 25%; }
.ps-bar.fair   { background: var(--amber); width: 50%; }
.ps-bar.good   { background: var(--or); width: 75%; }
.ps-bar.strong { background: var(--green); width: 100%; }
.ps-label { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: var(--t3); min-width: 48px; }

.rol-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.rol-card { background: var(--s3); border: 1px solid var(--b2); border-radius: var(--rs); padding: 11px 10px; cursor: pointer; transition: all .13s; text-align: center; }
.rol-card:hover { border-color: var(--b3); }
.rol-card.active { border-color: var(--or); background: var(--or-dim); }
.rc-icon { display: flex; justify-content: center; margin-bottom: 6px; color: var(--t2); }
.rol-card.active .rc-icon { color: var(--or-2); }
.rc-name { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 2px; }
.rc-desc { font-size: 10px; color: var(--t3); line-height: 1.4; }
.rc-lock { display: flex; align-items: center; justify-content: center; gap: 3px; font-size: 9px; color: var(--t3); margin-top: 5px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }

.field-hint { font-size: 11px; color: var(--t3); background: var(--s3); border: 1px solid var(--b1); border-radius: var(--rs); padding: 7px 10px; margin-top: 4px; }

.terms-check { display: flex; align-items: flex-start; gap: 9px; font-size: 12px; color: var(--t2); cursor: pointer; flex-direction: row !important; text-transform: none !important; letter-spacing: normal !important; margin-bottom: 0 !important; }
.terms-check input { width: 15px; height: 15px; flex-shrink: 0; margin-top: 1px; accent-color: var(--or); }
.terms-check a { color: var(--or-2); }

.security-note { display: flex; align-items: center; gap: 6px; font-size: 10px; color: var(--t3); text-align: center; justify-content: center; }
.first-user-hint { font-size: 11px; color: var(--t3); background: var(--s3); border: 1px solid var(--b1); border-radius: var(--rs); padding: 8px 10px; }

@media (max-width: 820px) { .login-left { display: none; } }
</style>
