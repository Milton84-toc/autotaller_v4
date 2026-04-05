<template>
  <div class="soporte-root">
    <div class="page-header" style="margin-bottom:18px">
      <div><h1 class="page-title" style="font-size:1.7rem;font-weight:800">Soporte en línea</h1><p style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--t3)">Chatea con nuestro equipo en tiempo real</p></div>
    </div>

    <div class="chat-layout">
      <!-- Sin conversación activa -->
      <div v-if="!convActiva" class="chat-start">
        <div class="cs-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
        </div>
        <div class="cs-title">Iniciar conversación</div>
        <p class="cs-desc">Un agente de atención al cliente estará disponible para ayudarte en horario de atención (Lun–Sáb 7AM–6PM).</p>
        <button class="btn btn-primary btn-lg" @click="iniciarConversacion" :disabled="iniciando" style="margin-top:6px">
          <span v-if="iniciando" class="spinner"></span>
          Iniciar chat de soporte
        </button>
        <div v-if="conversaciones.length" style="margin-top:24px;width:100%;max-width:440px">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--t3);margin-bottom:10px">Conversaciones anteriores</div>
          <div v-for="c in conversaciones" :key="c.id" class="conv-prev" @click="abrirConversacion(c)">
            <div class="cp-tema">{{ c.tema || 'Consulta general' }}</div>
            <div class="cp-estado"><span :class="['badge', c.estado === 'cerrado' ? 'badge-gray' : 'badge-green']">{{ c.estado }}</span></div>
            <div class="cp-fecha">{{ fmtFecha(c.creado_en) }}</div>
          </div>
        </div>
      </div>

      <!-- Chat activo -->
      <div v-else class="chat-window">
        <div class="cw-header">
          <div class="cw-agent">
            <div class="cw-av">A</div>
            <div>
              <div class="cw-name">{{ agente || 'Esperando agente...' }}</div>
              <div class="cw-status">
                <span class="cw-dot" :class="{ online: !!agente }"></span>
                {{ agente ? 'En línea' : 'Conectando...' }}
              </div>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm" @click="cerrarChat">Cerrar</button>
        </div>

        <div class="cw-messages" ref="msgsRef">
          <div v-if="!mensajes.length" class="cw-empty">
            <div style="font-size:12px;color:var(--t3)">Escribe tu consulta. Un agente responderá pronto.</div>
          </div>
          <div v-for="m in mensajes" :key="m.id" class="msg" :class="{ 'msg-own': m.usuario_id === auth.usuario?.id }">
            <div class="msg-bubble">
              <div class="msg-autor" v-if="m.usuario_id !== auth.usuario?.id">{{ m.nombre }}</div>
              <div class="msg-text">{{ m.mensaje }}</div>
              <div class="msg-hora">{{ fmtHora(m.creado_en) }}</div>
            </div>
          </div>
          <div v-if="otroEscribiendo" class="msg">
            <div class="msg-bubble typing">
              <span></span><span></span><span></span>
            </div>
          </div>
        </div>

        <div class="cw-input">
          <input v-model="mensaje" placeholder="Escribe tu mensaje..." @keyup.enter="enviar" @input="enviarTyping" :disabled="!wsConectado" />
          <button class="btn btn-primary btn-icon" @click="enviar" :disabled="!mensaje.trim() || !wsConectado">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>

        <div v-if="!wsConectado" class="cw-offline">Reconectando al servidor de chat...</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { chatAPI } from '@/services/api'
import { useToast } from 'vue-toastification'

const auth = useAuthStore(), toast = useToast()
const conversaciones = ref([]), convActiva = ref(null), mensajes = ref([])
const mensaje = ref(''), agente = ref(''), wsConectado = ref(false)
const iniciando = ref(false), otroEscribiendo = ref(false)
const msgsRef = ref(null)
let ws = null, typingTimer = null

const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { dateStyle:'medium' }) : '—'
const fmtHora = f => f ? new Date(f).toLocaleTimeString('es-SV', { hour:'2-digit', minute:'2-digit' }) : ''

async function cargar() {
  try { conversaciones.value = await chatAPI.conversaciones() } catch {}
}

async function iniciarConversacion() {
  iniciando.value = true
  try {
    const c = await chatAPI.nuevaConversacion({ tema: 'Consulta de cliente' })
    convActiva.value = c
    mensajes.value = []
    conectarWS(c.id)
  } catch { toast.error('Error al iniciar chat') } finally { iniciando.value = false }
}

async function abrirConversacion(c) {
  convActiva.value = c
  try { mensajes.value = await chatAPI.mensajes(c.id) } catch {}
  conectarWS(c.id)
  await nextTick(); scrollBottom()
}

function conectarWS(convId) {
  const token = localStorage.getItem('token')
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?token=${token}`)
  ws.onopen = () => { wsConectado.value = true }
  ws.onclose = () => { wsConectado.value = false }
  ws.onmessage = (e) => {
    const data = JSON.parse(e.data)
    if (data.tipo === 'mensaje_nuevo' && data.conversacion_id === convId) {
      mensajes.value.push(data)
      nextTick(scrollBottom)
    }
    if (data.tipo === 'agente_conectado') { agente.value = data.nombre }
    if (data.tipo === 'typing' && data.userId !== auth.usuario?.id) {
      otroEscribiendo.value = true
      clearTimeout(typingTimer)
      typingTimer = setTimeout(() => { otroEscribiendo.value = false }, 2500)
    }
  }
}

function enviar() {
  if (!mensaje.value.trim() || !ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({ tipo: 'mensaje', conversacion_id: convActiva.value?.id || convActiva.value, mensaje: mensaje.value }))
  mensaje.value = ''
}

function enviarTyping() {
  if (!ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({ tipo: 'typing', conversacion_id: convActiva.value?.id || convActiva.value }))
}

function cerrarChat() { ws?.close(); convActiva.value = null; agente.value = '' }
function scrollBottom() { if (msgsRef.value) msgsRef.value.scrollTop = msgsRef.value.scrollHeight }

onMounted(cargar)
onUnmounted(() => { ws?.close(); clearTimeout(typingTimer) })
</script>

<style scoped>
.soporte-root { height: calc(100vh - 90px); display: flex; flex-direction: column; }
.chat-layout { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.chat-start { display:flex; flex-direction:column; align-items:center; justify-content:center; flex:1; gap:12px; text-align:center; padding:20px; }
.cs-icon { width:72px; height:72px; border-radius:16px; background:var(--or-dim); border:1px solid var(--or-bdr); display:flex; align-items:center; justify-content:center; color:var(--or-2); }
.cs-title { font-size:1.3rem; font-weight:700; }
.cs-desc { font-size:13px; color:var(--t2); line-height:1.6; max-width:400px; }
.conv-prev { background:var(--s2); border:1px solid var(--b1); border-radius:var(--rs); padding:10px 14px; cursor:pointer; transition:border-color .12s; display:flex; align-items:center; gap:10px; margin-bottom:6px; }
.conv-prev:hover { border-color:var(--b2); }
.cp-tema { flex:1; font-size:12px; font-weight:600; }
.cp-fecha { font-size:10px; color:var(--t3); }

.chat-window { display:flex; flex-direction:column; flex:1; background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); overflow:hidden; min-height:0; }
.cw-header { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid var(--b1); flex-shrink:0; }
.cw-agent { display:flex; align-items:center; gap:10px; }
.cw-av { width:32px; height:32px; border-radius:8px; background:var(--green); color:#fff; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; }
.cw-name { font-size:13px; font-weight:700; }
.cw-status { display:flex; align-items:center; gap:5px; font-size:10px; color:var(--t3); }
.cw-dot { width:6px; height:6px; border-radius:50%; background:var(--t3); }
.cw-dot.online { background:var(--green); box-shadow:0 0 5px var(--green); }

.cw-messages { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:10px; }
.cw-empty { display:flex; align-items:center; justify-content:center; flex:1; }
.msg { display:flex; }
.msg-own { justify-content:flex-end; }
.msg-bubble { max-width:70%; background:var(--s3); border:1px solid var(--b1); border-radius:12px; padding:9px 12px; }
.msg-own .msg-bubble { background:var(--or-dim); border-color:var(--or-bdr); }
.msg-autor { font-size:10px; font-weight:700; color:var(--t3); margin-bottom:3px; text-transform:uppercase; letter-spacing:.05em; }
.msg-text { font-size:13px; color:var(--t1); line-height:1.5; }
.msg-hora { font-size:9px; color:var(--t3); margin-top:4px; text-align:right; }
.typing { display:flex; gap:4px; align-items:center; padding:10px 14px; }
.typing span { width:6px; height:6px; border-radius:50%; background:var(--t3); animation:typing .8s infinite; }
.typing span:nth-child(2) { animation-delay:.2s; }
.typing span:nth-child(3) { animation-delay:.4s; }
@keyframes typing { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }

.cw-input { display:flex; gap:8px; padding:10px 14px; border-top:1px solid var(--b1); flex-shrink:0; }
.cw-input input { flex:1; }
.cw-offline { text-align:center; font-size:11px; color:var(--red); padding:5px; background:var(--red-dim); border-top:1px solid rgba(200,75,75,.2); flex-shrink:0; }
</style>
