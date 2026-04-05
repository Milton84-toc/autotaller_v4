<template>
  <div class="page">
    <div class="page-header"><div><h1 class="page-title">Inventario</h1><p class="page-subtitle">Consulta de repuestos disponibles</p></div></div>
    <div class="card">
      <div class="card-header">
        <div class="search-wrap" style="flex:1;max-width:320px">
          <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="q" placeholder="Nombre, código, marca..." />
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Código</th><th>Nombre</th><th>Stock</th><th>Precio venta</th><th>Proveedor</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!filtrados.length"><td colspan="6"><div class="empty-state"><span class="empty-title">Sin resultados</span></div></td></tr>
            <tr v-for="item in filtrados" :key="item.id">
              <td><code style="font-size:11px;color:var(--amber)">{{ item.codigo }}</code></td>
              <td><div style="font-weight:600;color:var(--text)">{{ item.nombre }}</div><div v-if="item.marca" style="font-size:11px;color:var(--text-3)">{{ item.marca }}</div></td>
              <td><span :style="{ color: item.stock === 0 ? 'var(--red)' : item.stock <= item.stock_minimo ? 'var(--amber)' : 'var(--green)', fontFamily:'var(--fd)', fontWeight:800, fontSize:'16px' }">{{ item.stock }}</span></td>
              <td style="font-weight:600;color:var(--green)">${{ fmtN(item.precio_venta) }}</td>
              <td style="font-size:11px;color:var(--text-3)">{{ item.proveedor_nombre || '—' }}</td>
              <td><button class="btn btn-ghost btn-sm" @click="abrirAjuste(item)" :disabled="item.stock === 0">Registrar salida</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="showAjuste" class="modal-overlay" @click.self="showAjuste = false">
      <div class="modal">
        <div class="modal-header"><h3>Registrar uso — {{ itemAjuste?.nombre }}</h3><button class="btn btn-ghost btn-sm" @click="showAjuste = false">✕</button></div>
        <div class="modal-body">
          <div style="font-size:13px;margin-bottom:12px">Stock disponible: <strong style="color:var(--amber);font-family:var(--fd);font-size:18px">{{ itemAjuste?.stock }}</strong></div>
          <div class="form-grid" style="gap:12px">
            <div class="form-group"><label>Cantidad utilizada</label><input v-model.number="ajusteF.cantidad" type="number" min="1" :max="itemAjuste?.stock" /></div>
            <div class="form-group"><label>Orden de trabajo (opcional)</label><input v-model="ajusteF.motivo" placeholder="OT-2401-XXXX" /></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showAjuste = false">Cancelar</button>
          <button class="btn btn-primary" @click="confirmar" :disabled="act"><span v-if="act" class="spinner"></span>Confirmar</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { inventarioAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const items = ref([]), loading = ref(true), act = ref(false), q = ref(''), showAjuste = ref(false), itemAjuste = ref(null)
const ajusteF = ref({ cantidad:1, motivo:'' })
const filtrados = computed(() => items.value.filter(i => { const sq = q.value.toLowerCase(); return !sq || i.nombre.toLowerCase().includes(sq) || i.codigo.toLowerCase().includes(sq) }))
const fmtN = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
function abrirAjuste(i) { itemAjuste.value = i; ajusteF.value = { cantidad:1, motivo:'' }; showAjuste.value = true }
async function confirmar() {
  act.value = true
  try { await inventarioAPI.ajustarStock(itemAjuste.value.id, { tipo:'salida', cantidad: ajusteF.value.cantidad, motivo: 'Uso técnico — '+ajusteF.value.motivo }); toast.success('Movimiento registrado'); showAjuste.value = false; items.value = await inventarioAPI.listar() }
  catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(async () => { try { items.value = await inventarioAPI.listar() } catch {} finally { loading.value = false } })
</script>
