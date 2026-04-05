<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Facturación</h1><p class="page-subtitle">Control financiero del taller</p></div>
    </div>
    <div class="tabs" style="margin-bottom:18px">
      <button class="tab" :class="{ active: tab === 'facturas' }" @click="tab = 'facturas'">Facturas</button>
      <button class="tab" :class="{ active: tab === 'cobro' }" @click="tab = 'cobro'">Registrar cobro</button>
    </div>
    <div v-if="tab === 'facturas'" class="card">
      <div class="card-header">
        <select v-model="filtroEstado" style="width:160px">
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendiente</option>
          <option value="parcial">Pago parcial</option>
          <option value="pagada">Pagada</option>
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Factura</th><th>Orden</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Método</th><th>Fecha</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="8" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!filtradas.length"><td colspan="8"><div class="empty-state"><span class="empty-title">Sin facturas</span></div></td></tr>
            <tr v-for="f in filtradas" :key="f.id">
              <td><span style="font-family:var(--fd);font-weight:800;font-size:11px;color:var(--amber)">{{ f.numero_factura }}</span></td>
              <td style="font-size:11px;color:var(--text-3)">{{ f.numero_orden }}</td>
              <td>{{ f.cliente_nombre }}</td>
              <td style="font-family:var(--fd);font-weight:700;font-size:15px;color:var(--green)">${{ fmtN(f.total) }}</td>
              <td><span :class="['badge', eBadge(f.estado)]">{{ f.estado }}</span></td>
              <td><span class="badge badge-gray">{{ f.metodo_pago }}</span></td>
              <td style="font-size:11px;color:var(--text-3)">{{ fmtFecha(f.creado_en) }}</td>
              <td><button v-if="f.estado !== 'pagada'" class="btn btn-success btn-sm" @click="abrirCobro(f)">Cobrar</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="showCobro" class="modal-overlay" @click.self="showCobro = false">
      <div class="modal">
        <div class="modal-header"><h3>Registrar pago</h3><button class="btn btn-ghost btn-sm" @click="showCobro = false">✕</button></div>
        <div class="modal-body">
          <div style="background:var(--bg-3);border-radius:var(--r-sm);padding:12px;margin-bottom:14px">
            <div style="font-size:11px;color:var(--text-3)">{{ factActiva?.numero_factura }}</div>
            <div style="font-family:var(--fd);font-size:1.6rem;font-weight:800;color:var(--green)">${{ fmtN(factActiva?.total) }}</div>
          </div>
          <div class="form-grid" style="gap:12px">
            <div class="form-group"><label>Monto</label><input v-model.number="cobroF.monto" type="number" /></div>
            <div class="form-group"><label>Método</label>
              <select v-model="cobroF.metodo">
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta (requiere Stripe)</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            <div class="form-group"><label>Referencia</label><input v-model="cobroF.referencia" placeholder="No. comprobante..." /></div>
          </div>
          <div v-if="cobroF.metodo === 'tarjeta'" style="margin-top:10px;background:var(--amber-dim);border:1px solid var(--amber-bdr);border-radius:var(--r-sm);padding:9px 12px;font-size:11px;color:var(--text-2)">
            Los pagos con tarjeta requieren Stripe configurado en el servidor. Ver .env.example
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showCobro = false">Cancelar</button>
          <button class="btn btn-success" @click="confirmarCobro" :disabled="act"><span v-if="act" class="spinner"></span>Confirmar pago</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { facturacionAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const facturas = ref([]), loading = ref(true), act = ref(false), showCobro = ref(false), factActiva = ref(null), filtroEstado = ref(''), tab = ref('facturas')
const cobroF = ref({ monto:0, metodo:'efectivo', referencia:'' })
const filtradas = computed(() => facturas.value.filter(f => !filtroEstado.value || f.estado === filtroEstado.value))
const fmtN = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { dateStyle:'medium' }) : '—'
const eBadge = e => ({ pendiente:'badge-amber', parcial:'badge-orange', pagada:'badge-green', anulada:'badge-red' })[e] || 'badge-gray'
async function cargar() { try { facturas.value = await facturacionAPI.listar() } catch {} finally { loading.value = false } }
function abrirCobro(f) { factActiva.value = f; cobroF.value = { monto:f.total, metodo:'efectivo', referencia:'' }; showCobro.value = true }
async function confirmarCobro() {
  act.value = true
  try { const r = await facturacionAPI.registrarPago(factActiva.value.id, cobroF.value); toast.success(r.estado === 'pagada' ? 'Factura pagada' : 'Pago parcial registrado'); showCobro.value = false; await cargar() }
  catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
