<template>
  <div class="page">
    <div class="page-header">
      <div><h1 class="page-title">Inventario</h1><p class="page-subtitle">Control de repuestos y materiales</p></div>
      <button class="btn btn-primary" @click="showModal = true">Nuevo repuesto</button>
    </div>
    <div class="kpi-row" v-if="stats">
      <div class="stat-card"><div class="stat-label">Total items</div><div class="stat-value">{{ stats.total }}</div></div>
      <div class="stat-card"><div class="stat-label">Valor inventario</div><div class="stat-value" style="font-size:1.5rem">${{ fmtN(stats.valor_total) }}</div></div>
      <div class="stat-card"><div class="stat-label">Stock crítico</div><div class="stat-value" style="color:var(--amber)">{{ stats.criticos }}</div></div>
      <div class="stat-card"><div class="stat-label">Sin stock</div><div class="stat-value" style="color:var(--red)">{{ stats.sin_stock }}</div></div>
    </div>
    <div class="card">
      <div class="card-header">
        <div style="display:flex;gap:8px;flex:1">
          <div class="search-wrap" style="flex:1;max-width:320px">
            <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input v-model="q" placeholder="Nombre, código, marca..." />
          </div>
          <select v-model="stBajo" style="width:150px">
            <option value="">Todos</option>
            <option value="1">Stock crítico</option>
          </select>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Código</th><th>Nombre</th><th>Categoría</th><th>Stock</th><th>Costo</th><th>Venta</th><th>Proveedor</th><th></th></tr></thead>
          <tbody>
            <tr v-if="loading"><td colspan="8" style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></td></tr>
            <tr v-else-if="!filtrados.length"><td colspan="8"><div class="empty-state"><span class="empty-title">Sin resultados</span></div></td></tr>
            <tr v-for="item in filtrados" :key="item.id">
              <td><code style="font-size:11px;color:var(--amber)">{{ item.codigo }}</code></td>
              <td>
                <div style="font-weight:600;color:var(--text);font-size:13px">{{ item.nombre }}</div>
                <div v-if="item.marca" style="font-size:11px;color:var(--text-3)">{{ item.marca }}</div>
              </td>
              <td><span class="badge badge-gray">{{ item.categoria || '—' }}</span></td>
              <td>
                <span :style="{ color: item.stock === 0 ? 'var(--red)' : item.stock <= item.stock_minimo ? 'var(--amber)' : 'var(--green)', fontFamily:'var(--fd)', fontWeight:800, fontSize:'15px' }">{{ item.stock }}</span>
                <div v-if="item.stock <= item.stock_minimo" style="font-size:9px;color:var(--amber)">Min: {{ item.stock_minimo }}</div>
              </td>
              <td>${{ fmtN(item.precio_costo) }}</td>
              <td style="font-weight:600;color:var(--green)">${{ fmtN(item.precio_venta) }}</td>
              <td style="font-size:11px;color:var(--text-3)">{{ item.proveedor_nombre || '—' }}</td>
              <td>
                <div style="display:flex;gap:5px">
                  <button class="btn btn-ghost btn-sm" @click="abrirAjuste(item)">Ajustar stock</button>
                  <button class="btn btn-ghost btn-sm" @click="editar(item)">Editar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal crear/editar -->
    <div v-if="showModal" class="modal-overlay" @click.self="cerrar">
      <div class="modal modal-lg">
        <div class="modal-header"><h3>{{ editId ? 'Editar' : 'Nuevo' }} repuesto</h3><button class="btn btn-ghost btn-sm" @click="cerrar">✕</button></div>
        <div class="modal-body">
          <div class="form-grid form-grid-3">
            <div class="form-group"><label>Código *</label><input v-model="form.codigo" /></div>
            <div class="form-group" style="grid-column:span 2"><label>Nombre *</label><input v-model="form.nombre" /></div>
            <div class="form-group"><label>Categoría</label><input v-model="form.categoria" placeholder="Filtros, Frenos..." /></div>
            <div class="form-group"><label>Marca</label><input v-model="form.marca" placeholder="Bosch, NGK..." /></div>
            <div class="form-group"><label>Proveedor</label>
              <select v-model="form.proveedor_id">
                <option value="">Sin proveedor</option>
                <option v-for="p in proveedores" :key="p.id" :value="p.id">{{ p.nombre }}</option>
              </select>
            </div>
            <div class="form-group"><label>Precio costo *</label><input v-model.number="form.precio_costo" type="number" /></div>
            <div class="form-group"><label>Precio venta *</label><input v-model.number="form.precio_venta" type="number" /></div>
            <div class="form-group"><label>Stock inicial</label><input v-model.number="form.stock" type="number" /></div>
            <div class="form-group"><label>Stock mínimo</label><input v-model.number="form.stock_minimo" type="number" /></div>
          </div>
          <div v-if="form.precio_venta && form.precio_costo" style="margin-top:10px;font-size:12px;color:var(--text-3);background:var(--bg-3);padding:8px 12px;border-radius:var(--r-sm)">
            Margen: <strong style="color:var(--green)">{{ Math.round((form.precio_venta - form.precio_costo) / form.precio_costo * 100) }}%</strong>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
          <button class="btn btn-primary" @click="guardar" :disabled="act"><span v-if="act" class="spinner"></span>Guardar</button>
        </div>
      </div>
    </div>

    <!-- Modal ajuste stock -->
    <div v-if="showAjuste" class="modal-overlay" @click.self="showAjuste = false">
      <div class="modal">
        <div class="modal-header"><h3>Ajustar stock — {{ itemAjuste?.nombre }}</h3><button class="btn btn-ghost btn-sm" @click="showAjuste = false">✕</button></div>
        <div class="modal-body">
          <div style="font-size:13px;margin-bottom:14px">Stock actual: <strong style="color:var(--amber);font-family:var(--fd);font-size:18px">{{ itemAjuste?.stock }}</strong></div>
          <div class="form-grid" style="gap:12px">
            <div class="form-group"><label>Movimiento</label>
              <select v-model="ajusteF.tipo">
                <option value="entrada">Entrada (compra/devolución)</option>
                <option value="salida">Salida (uso/retiro)</option>
                <option value="ajuste">Ajuste directo</option>
              </select>
            </div>
            <div class="form-group"><label>{{ ajusteF.tipo === 'ajuste' ? 'Stock final' : 'Cantidad' }}</label><input v-model.number="ajusteF.cantidad" type="number" min="1" /></div>
            <div class="form-group"><label>Motivo</label><input v-model="ajusteF.motivo" placeholder="Inventario físico, retiro..." /></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showAjuste = false">Cancelar</button>
          <button class="btn btn-primary" @click="confirmarAjuste" :disabled="act"><span v-if="act" class="spinner"></span>Confirmar</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { inventarioAPI, proveedoresAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
const toast = useToast()
const items = ref([]), stats = ref(null), proveedores = ref([])
const loading = ref(true), act = ref(false), q = ref(''), stBajo = ref('')
const showModal = ref(false), showAjuste = ref(false), editId = ref(null), itemAjuste = ref(null)
const form = ref({ codigo:'', nombre:'', categoria:'', marca:'', stock:0, stock_minimo:5, precio_costo:0, precio_venta:0, proveedor_id:'' })
const ajusteF = ref({ tipo:'entrada', cantidad:1, motivo:'' })
const filtrados = computed(() => items.value.filter(i => {
  const sq = q.value.toLowerCase()
  return (!sq || i.nombre.toLowerCase().includes(sq) || i.codigo.toLowerCase().includes(sq) || (i.marca||'').toLowerCase().includes(sq)) && (!stBajo.value || i.stock <= i.stock_minimo)
}))
const fmtN = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
async function cargar() { try { [items.value, stats.value, proveedores.value] = await Promise.all([inventarioAPI.listar(), inventarioAPI.estadisticas(), proveedoresAPI.listar()]) } catch {} finally { loading.value = false } }
function editar(i) { editId.value = i.id; form.value = { ...i, proveedor_id: i.proveedor_id||'' }; showModal.value = true }
function cerrar() { showModal.value = false; editId.value = null; form.value = { codigo:'', nombre:'', categoria:'', marca:'', stock:0, stock_minimo:5, precio_costo:0, precio_venta:0, proveedor_id:'' } }
async function guardar() {
  act.value = true
  try {
    if (editId.value) await inventarioAPI.actualizar(editId.value, form.value)
    else await inventarioAPI.crear(form.value)
    toast.success(editId.value ? 'Actualizado' : 'Creado')
    cerrar(); await cargar()
  } catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
function abrirAjuste(i) { itemAjuste.value = i; ajusteF.value = { tipo:'entrada', cantidad:1, motivo:'' }; showAjuste.value = true }
async function confirmarAjuste() {
  act.value = true
  try { await inventarioAPI.ajustarStock(itemAjuste.value.id, ajusteF.value); toast.success('Stock actualizado'); showAjuste.value = false; await cargar() }
  catch(e) { toast.error(e?.error || 'Error') } finally { act.value = false }
}
onMounted(cargar)
</script>
<style scoped>
.kpi-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; margin-bottom: 16px; }
</style>
