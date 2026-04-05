<template>
  <div>
    <RouterLink to="/mi-taller/mis-ordenes" class="back-link">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
      Volver a mis órdenes
    </RouterLink>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else-if="orden">
      <div class="cot-header">
        <div>
          <div class="cot-orden">{{ orden.numero_orden }}</div>
          <div class="cot-vehicle">{{ orden.marca }} {{ orden.modelo }} — {{ orden.placa }}</div>
        </div>
        <span :class="['badge', presEstadoBadge(orden.presupuesto?.estado)]" style="font-size:11px;padding:5px 12px">{{ presEstadoLabel(orden.presupuesto?.estado) }}</span>
      </div>

      <div class="cot-layout">
        <!-- Items -->
        <div class="card">
          <div class="card-header"><span class="card-title">Detalle del presupuesto</span></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Descripción</th><th>Tipo</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead>
              <tbody>
                <tr v-for="item in orden.items_presupuesto" :key="item.id">
                  <td>{{ item.descripcion }}</td>
                  <td><span :class="['badge', item.tipo === 'repuesto' ? 'badge-blue' : 'badge-amber']">{{ item.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra' }}</span></td>
                  <td>{{ item.cantidad }}</td>
                  <td>${{ fmt(item.precio_unitario) }}</td>
                  <td style="font-weight:700;color:var(--text)">${{ fmt(item.subtotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="cot-totales">
            <div class="ct-row"><span>Subtotal</span><span>${{ fmt(orden.presupuesto?.subtotal) }}</span></div>
            <div class="ct-row"><span>IVA (13%)</span><span>${{ fmt(orden.presupuesto?.impuesto) }}</span></div>
            <div class="ct-row ct-total"><span>Total</span><span>${{ fmt(orden.presupuesto?.total) }}</span></div>
            <div class="ct-row"><span>Tiempo estimado</span><span>{{ orden.presupuesto?.tiempo_estimado_horas }}h</span></div>
          </div>
        </div>

        <!-- Diagnósticos + Decisión -->
        <div class="cot-right">
          <div class="card" style="margin-bottom:12px" v-if="orden.diagnosticos?.length">
            <div class="card-header"><span class="card-title">Diagnósticos</span></div>
            <div class="d-list">
              <div v-for="d in orden.diagnosticos" :key="d.id" class="d-item" :class="'grav-'+d.gravedad">
                <div style="display:flex;align-items:center;gap:7px;margin-bottom:4px">
                  <span style="font-family:var(--fd);font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3)">{{ d.sistema }}</span>
                  <span :class="['badge', gravBadge(d.gravedad)]">{{ d.gravedad }}</span>
                </div>
                <div style="font-size:12px;color:var(--text);margin-bottom:3px">{{ d.problema }}</div>
                <div v-if="d.recomendacion" style="font-size:11px;color:var(--text-3);font-style:italic">{{ d.recomendacion }}</div>
              </div>
            </div>
          </div>

          <div class="card" v-if="orden.presupuesto?.estado === 'pendiente'">
            <div class="card-header"><span class="card-title">Tu decisión</span></div>
            <div class="card-body">
              <p style="font-size:13px;color:var(--text-2);margin-bottom:16px;line-height:1.6">¿Apruebas este presupuesto para que el taller inicie la reparación?</p>
              <button class="btn-approve" @click="decidir('aprobado')" :disabled="act">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                Aprobar y autorizar
              </button>
              <button class="btn-reject" @click="decidir('rechazado')" :disabled="act">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                Rechazar
              </button>
              <button class="btn-mod" @click="decidir('modificacion_solicitada')" :disabled="act">Solicitar modificación</button>
            </div>
          </div>
          <div v-else-if="orden.presupuesto?.estado === 'aprobado'" class="cot-done">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            Presupuesto aprobado. El taller ha sido notificado.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ordenesAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const route = useRoute(), toast = useToast()
const orden = ref(null), loading = ref(true), act = ref(false)
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
const presEstadoLabel = e => ({ pendiente:'Esperando tu aprobación', aprobado:'Aprobado', rechazado:'Rechazado', modificacion_solicitada:'Modificación solicitada' })[e] || e
const presEstadoBadge = e => ({ pendiente:'badge-amber', aprobado:'badge-green', rechazado:'badge-red', modificacion_solicitada:'badge-orange' })[e] || 'badge-gray'
const gravBadge = g => ({ leve:'badge-blue', media:'badge-amber', grave:'badge-orange', critica:'badge-red' })[g] || 'badge-gray'
async function decidir(decision) {
  act.value = true
  try { await ordenesAPI.aprobarPresupuesto(route.params.id, { decision }); toast.success(decision === 'aprobado' ? 'Presupuesto aprobado' : 'Respuesta enviada'); await cargar() }
  catch { toast.error('Error al procesar') } finally { act.value = false }
}
async function cargar() { try { orden.value = await ordenesAPI.obtener(route.params.id) } catch {} finally { loading.value = false } }
onMounted(cargar)
</script>
<style scoped>
.back-link { display: inline-flex; align-items: center; gap: 5px; font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--text-3); text-decoration: none; margin-bottom: 18px; transition: color .12s; }
.back-link:hover { color: var(--amber); }
.cot-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 18px; }
.cot-orden { font-family: var(--fd); font-size: 1rem; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; color: var(--amber); }
.cot-vehicle { font-size: 18px; font-weight: 600; color: var(--text); margin-top: 2px; }
.cot-layout { display: grid; grid-template-columns: 1fr 340px; gap: 14px; }
.cot-totales { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; padding: 12px 16px; background: var(--bg-3); }
.ct-row { display: flex; justify-content: flex-end; gap: 24px; font-size: 12px; color: var(--text-2); }
.ct-total { font-family: var(--fd); font-size: 16px; font-weight: 800; color: var(--text); margin-top: 4px; padding-top: 8px; border-top: 1px solid var(--border-2); }
.d-list { display: flex; flex-direction: column; }
.d-item { padding: 11px 16px; border-bottom: 1px solid var(--border); border-left: 3px solid transparent; }
.d-item.grav-leve { border-left-color: var(--blue); } .d-item.grav-media { border-left-color: var(--amber); } .d-item.grav-grave { border-left-color: var(--orange); } .d-item.grav-critica { border-left-color: var(--red); }
.d-item:last-child { border-bottom: none; }
.btn-approve { display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; background: var(--green); color: #fff; border: none; border-radius: var(--r-sm); padding: 11px; font-family: var(--fd); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; cursor: pointer; transition: all .15s; margin-bottom: 7px; }
.btn-approve:hover { background: #3da862; }
.btn-reject { display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; background: var(--red-dim); color: var(--red); border: 1px solid rgba(224,80,80,.25); border-radius: var(--r-sm); padding: 11px; font-family: var(--fd); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; cursor: pointer; transition: all .15s; margin-bottom: 7px; }
.btn-reject:hover { background: var(--red); color: #fff; }
.btn-mod { width: 100%; background: transparent; color: var(--text-3); border: 1px solid var(--border-2); border-radius: var(--r-sm); padding: 10px; font-family: var(--fd); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; cursor: pointer; transition: all .15s; }
.btn-mod:hover { background: var(--bg-3); color: var(--text-2); }
.cot-done { background: var(--green-dim); border: 1px solid rgba(77,184,114,.2); border-radius: var(--r); padding: 16px; font-size: 13px; color: var(--green); display: flex; align-items: center; gap: 8px; font-weight: 500; }
@media (max-width: 768px) { .cot-layout { grid-template-columns: 1fr; } }
</style>
