<template>
  <div class="page" style="height:calc(100vh - 52px);display:flex;flex-direction:column">
    <div class="page-header" style="flex-shrink:0"><div><h1 class="page-title">Chat en vivo</h1><p class="page-sub">Atención al cliente en tiempo real</p></div></div>
    <div class="agent-chat">
      <!-- Lista conversaciones -->
      <div class="ac-list">
        <div class="acl-header">Conversaciones</div>
        <div v-for="c in conversaciones" :key="c.id"
          class="acl-item" :class="{ active: activa?.id === c.id }" @click="abrirConv(c)">
          <div class="acl-av">{{ c.cliente_nombre?.charAt(0) || 'C' }}</div>
          <div class="acl-info">
            <div class="acl-name">{{ c.cliente_nombre || 'Cliente' }}</div>
            <div class="acl-tema">{{ c.tema || 'Consulta general' }}</div>
          </div>
          <span :class="['badge', c.estado === 'abierto' ? 'badge-amber' : c.estado === 'en_curso' ? 'badge-green' : 'badge-gray']" style="font-size:8px">{{ c.estado }}</span>
        </div>
        <div v-if="!conversaciones.length" class="empty-state" style="padding:28px"><span class="empty-title" style="font-size:11px">Sin conversaciones</span></div>
      </div>

      <!-- Chat -->
      <div class="ac-chat" v-if="activa">
        <div class="acc-header">
          <div class="acc-cliente">{{ activa.cliente_nombre || 'Cliente' }}</div>
          <div class="acc-tema">{{ activa.tema }}</div>
          <button v-if="activa.estado === 'abierto'" class="btn btn-primary btn-sm" @click="tomarConv">Tomar conversación</button>
        </div>
        <div class="acc-messages" ref="msgsRef">
          <div v-for="m in mensajes" :key="m.id" class="msg" :class="{ 'msg-own': m.rol !== 'usuario' }">
            <div class="msg-bubble">
              <div class="msg-autor" v-if="m.rol === 'usuario'">{{ m.nombre }}</div>
              <div class="msg-text">{{ m.mensaje }}</div>
              <div class="msg-hora">{{ fmtHora(m.creado_en) }}</div>
            </div>
          </div>
          <div v-if="typing" class="msg"><div class="msg-bubble"><span class="typing-dots">...</span></div></div>
        </div>
        <div class="acc-input">
          <input v-model="mensaje" placeholder="Escribe tu respuesta..." @keyup.enter="enviar" :disabled="!wsConectado" />
          <button class="btn btn-primary btn-icon" @click="enviar" :disabled="!mensaje.trim() || !wsConectado">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
      </div>
      <div v-else class="ac-empty">
        <div style="font-size:13px;color:var(--t3)">Selecciona una conversación para responder</div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { chatAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const conversaciones = ref([]), activa = ref(null), mensajes = ref([])
const mensaje = ref(''), wsConectado = ref(false), typing = ref(false)
const msgsRef = ref(null)
let ws = null, typingTimer = null
const fmtHora = f => f ? new Date(f).toLocaleTimeString('es-SV', { hour:'2-digit', minute:'2-digit' }) : ''

async function cargar() { try { conversaciones.value = await chatAPI.conversaciones() } catch {} }

async function abrirConv(c) {
  activa.value = c
  try { mensajes.value = await chatAPI.mensajes(c.id) } catch {}
  await nextTick(); if (msgsRef.value) msgsRef.value.scrollTop = msgsRef.value.scrollHeight
  if (!ws || ws.readyState > 1) conectarWS()
}

function conectarWS() {
  const token = localStorage.getItem('token')
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?token=${token}`)
  ws.onopen = () => { wsConectado.value = true }
  ws.onclose = () => { wsConectado.value = false }
  ws.onmessage = (e) => {
    const data = JSON.parse(e.data)
    if (data.tipo === 'mensaje_nuevo') {
      if (activa.value && data.conversacion_id === activa.value.id) { mensajes.value.push(data); nextTick(() => { if(msgsRef.value) msgsRef.value.scrollTop = msgsRef.value.scrollHeight }) }
      else toast.info(`Nuevo mensaje de ${data.nombre}`)
    }
    if (data.tipo === 'cliente_conectado') { toast.info(`${data.nombre} inició una conversación`); cargar() }
    if (data.tipo === 'typing') { typing.value = true; clearTimeout(typingTimer); typingTimer = setTimeout(() => typing.value = false, 2500) }
  }
}

function enviar() {
  if (!mensaje.value.trim() || !ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({ tipo: 'mensaje', conversacion_id: activa.value.id, mensaje: mensaje.value }))
  mensaje.value = ''
}

function tomarConv() {
  if (!ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({ tipo: 'tomar_conversacion', conversacion_id: activa.value.id }))
  activa.value.estado = 'en_curso'
  toast.success('Conversación tomada')
}

onMounted(() => { cargar(); conectarWS() })
onUnmounted(() => { ws?.close(); clearTimeout(typingTimer) })
</script>
<style scoped>
.page-sub { font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--t3) }
.agent-chat { display:flex; flex:1; background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); overflow:hidden; min-height:400px; }
.ac-list { width:240px; border-right:1px solid var(--b1); display:flex; flex-direction:column; flex-shrink:0; overflow-y:auto; }
.acl-header { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--t3); padding:12px 14px; border-bottom:1px solid var(--b1); }
.acl-item { display:flex; align-items:center; gap:9px; padding:10px 12px; cursor:pointer; border-bottom:1px solid var(--b1); transition:background .1s; }
.acl-item:hover, .acl-item.active { background:var(--s3); }
.acl-av { width:28px; height:28px; border-radius:6px; background:var(--or); color:#fff; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; flex-shrink:0; }
.acl-name { font-size:12px; font-weight:600; }
.acl-tema { font-size:10px; color:var(--t3); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ac-chat { flex:1; display:flex; flex-direction:column; min-width:0; }
.acc-header { padding:12px 16px; border-bottom:1px solid var(--b1); display:flex; align-items:center; gap:10px; flex-shrink:0; }
.acc-cliente { font-size:13px; font-weight:700; }
.acc-tema { font-size:11px; color:var(--t3); flex:1; }
.acc-messages { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:8px; }
.msg { display:flex; }
.msg-own { justify-content:flex-end; }
.msg-bubble { max-width:70%; background:var(--s3); border:1px solid var(--b1); border-radius:10px; padding:8px 11px; }
.msg-own .msg-bubble { background:var(--green-dim); border-color:rgba(62,168,110,.2); }
.msg-autor { font-size:9px; font-weight:700; color:var(--t3); text-transform:uppercase; margin-bottom:2px; }
.msg-text { font-size:12px; color:var(--t1); }
.msg-hora { font-size:9px; color:var(--t3); margin-top:3px; text-align:right; }
.acc-input { display:flex; gap:8px; padding:10px 14px; border-top:1px solid var(--b1); flex-shrink:0; }
.ac-empty { flex:1; display:flex; align-items:center; justify-content:center; }
.typing-dots { color:var(--t3); font-size:16px; letter-spacing:2px; }
</style>
