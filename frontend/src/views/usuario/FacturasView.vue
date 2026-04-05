<template>
  <div>
    <div class="page-header">
      <div><h1 class="page-title">Mis facturas</h1><p class="page-sub">Historial de facturación y documentos</p></div>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else-if="!facturas.length" class="empty-state"><span class="empty-title">Sin facturas disponibles</span></div>
    <div v-else class="facturas-list">
      <div v-for="f in facturas" :key="f.id" class="fact-card">
        <div class="fc-left">
          <div class="fc-num">{{ f.numero_factura }}</div>
          <div class="fc-orden">Orden: {{ f.numero_orden }}</div>
          <div class="fc-fecha">{{ fmtFecha(f.fecha_emision) }}</div>
          <span :class="['badge', f.tipo_documento === 'ccf' ? 'badge-or' : 'badge-blue']" style="margin-top:4px">{{ f.tipo_documento === 'ccf' ? 'CCF' : 'Factura consumidor' }}</span>
        </div>
        <div class="fc-mid">
          <div class="fc-total">${{ fmt(f.total) }}</div>
          <span :class="['badge', estBadge(f.estado)]">{{ f.estado }}</span>
        </div>
        <div class="fc-actions">
          <button class="btn btn-primary btn-sm" @click="descargarPDF(f)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Descargar PDF
          </button>
          <button class="btn btn-ghost btn-sm" @click="verDTE(f)" v-if="f.total > 0">Ver DTE</button>
        </div>
      </div>
    </div>

    <!-- Modal DTE JSON -->
    <div v-if="dteModal" class="overlay" @click.self="dteModal = null">
      <div class="modal modal-xl">
        <div class="modal-header">
          <h3>Documento Tributario Electrónico</h3>
          <button class="btn btn-ghost btn-sm btn-icon" @click="dteModal = null"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="modal-body">
          <div class="dte-info">
            <div class="dte-badge">El Salvador — DGII Hacienda</div>
            <p class="dte-desc">Este documento es el DTE (Documento Tributario Electrónico) generado según la especificación técnica de la DGII de El Salvador.</p>
          </div>
          <pre class="dte-json">{{ JSON.stringify(dteModal, null, 2) }}</pre>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="copiarDTE">Copiar JSON</button>
          <button class="btn btn-primary" @click="dteModal = null">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { facturacionAPI } from '@/services/api'
import { useToast } from 'vue-toastification'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const toast = useToast()
const facturas = ref([]), loading = ref(true), dteModal = ref(null)
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
const fmtFecha = f => f ? new Date(f).toLocaleDateString('es-SV', { dateStyle:'long' }) : '—'
const estBadge = e => ({ pendiente:'badge-amber', parcial:'badge-amber', pagada:'badge-green', anulada:'badge-red' })[e] || 'badge-gray'

async function cargar() {
  try { facturas.value = await facturacionAPI.listar() } catch {} finally { loading.value = false }
}

async function verDTE(f) {
  try {
    const data = await facturacionAPI.getDTE(f.id)
    dteModal.value = data.dte
  } catch { toast.error('No se pudo cargar el DTE') }
}

function copiarDTE() { navigator.clipboard.writeText(JSON.stringify(dteModal.value, null, 2)); toast.success('JSON copiado') }

function descargarPDF(f) {
  const doc = new jsPDF({ unit:'mm', format:'letter' })
  const W = doc.internal.pageSize.getWidth()

  // Header naranja
  doc.setFillColor(212, 96, 26)
  doc.rect(0, 0, W, 28, 'F')
  doc.setTextColor(255,255,255)
  doc.setFontSize(16); doc.setFont('helvetica','bold')
  doc.text('AutoTaller Pro', 14, 12)
  doc.setFontSize(9); doc.setFont('helvetica','normal')
  doc.text('Sistema de gestión de taller mecánico', 14, 18)
  doc.text('El Salvador', 14, 23)

  doc.setTextColor(50,50,50)
  doc.setFontSize(11); doc.setFont('helvetica','bold')
  doc.text(f.tipo_documento === 'ccf' ? 'COMPROBANTE DE CRÉDITO FISCAL (CCF)' : 'FACTURA CONSUMIDOR FINAL', 14, 40)
  doc.setFontSize(9); doc.setFont('helvetica','normal')
  doc.text(`N°: ${f.numero_factura}`, 14, 47)
  doc.text(`Fecha: ${fmtFecha(f.fecha_emision)}`, 14, 53)
  doc.text(`Orden: ${f.numero_orden}`, 14, 59)

  // Estado
  const estColor = f.estado === 'pagada' ? [62,168,110] : [212,96,26]
  doc.setFillColor(...estColor)
  doc.roundedRect(W-55, 38, 42, 10, 2, 2, 'F')
  doc.setTextColor(255,255,255); doc.setFontSize(8); doc.setFont('helvetica','bold')
  doc.text(f.estado.toUpperCase(), W-34, 44.5, { align:'center' })

  // Cliente info
  doc.setTextColor(50,50,50); doc.setFontSize(8.5); doc.setFont('helvetica','normal')
  doc.text('Cliente: ' + (f.cliente_nombre || '—'), 14, 70)

  // Tabla principal
  doc.setFontSize(8)
  autoTable(doc, {
    startY: 78,
    head: [['Descripción', 'Tipo', 'Cant.', 'Precio unit.', 'Subtotal']],
    body: [[f.numero_orden + ' - Servicios', 'Servicio', '1', `$${fmt(f.subtotal)}`, `$${fmt(f.subtotal)}`]],
    foot: [
      ['', '', '', 'Subtotal', `$${fmt(f.subtotal)}`],
      ['', '', '', 'IVA 13%', `$${fmt(f.iva)}`],
      ['', '', '', 'TOTAL', `$${fmt(f.total)}`],
    ],
    headStyles: { fillColor: [30,31,33], textColor: [240,237,232], fontSize: 8, fontStyle: 'bold' },
    footStyles: { fillColor: [30,31,33], textColor: [240,237,232], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 4 },
    columnStyles: { 0: { cellWidth: 70 } },
    theme: 'striped',
    alternateRowStyles: { fillColor: [245,244,241] },
  })

  const finalY = doc.lastAutoTable?.finalY || 150
  doc.setFontSize(7); doc.setTextColor(120,120,120)
  doc.text('Documento generado por AutoTaller Pro — NIT: 0000-000000-000-0 — NRC: 000000-0', 14, finalY + 14)
  doc.text('Col. Escalón, San Salvador, El Salvador | Tel: 7890-1234 | facturacion@autotaller.com', 14, finalY + 19)
  doc.text('Este documento tiene validez tributaria según normativa DGII El Salvador.', 14, finalY + 24)

  doc.save(`${f.numero_factura}.pdf`)
  toast.success('PDF descargado')
}

onMounted(cargar)
</script>
<style scoped>
.page-header { margin-bottom:18px; }
.page-title { font-size:1.7rem; font-weight:800; }
.page-sub { font-size:10px; font-weight:600; text-transform:uppercase; letter-spacing:.07em; color:var(--t3); margin-top:3px; }
.facturas-list { display:flex; flex-direction:column; gap:10px; }
.fact-card { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); padding:16px 18px; display:flex; align-items:center; gap:16px; }
.fc-left { flex:1; }
.fc-num { font-family:var(--fm); font-size:.9rem; font-weight:700; color:var(--or-2); letter-spacing:.04em; }
.fc-orden { font-size:12px; color:var(--t3); margin-top:2px; }
.fc-fecha { font-size:11px; color:var(--t3); }
.fc-mid { text-align:right; flex-shrink:0; }
.fc-total { font-family:var(--fm); font-size:1.3rem; font-weight:800; color:var(--t1); }
.fc-actions { display:flex; flex-direction:column; gap:6px; flex-shrink:0; }
.dte-info { background:var(--s3); border:1px solid var(--b1); border-radius:var(--rs); padding:12px 14px; margin-bottom:12px; }
.dte-badge { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--or-2); margin-bottom:4px; }
.dte-desc { font-size:12px; color:var(--t2); line-height:1.5; }
.dte-json { background:var(--s3); border:1px solid var(--b1); border-radius:var(--rs); padding:14px; font-family:var(--fm); font-size:11px; color:var(--t2); overflow-x:auto; max-height:400px; overflow-y:auto; white-space:pre; }
@media (max-width:600px) { .fact-card { flex-direction:column; align-items:flex-start; } .fc-mid { text-align:left; } .fc-actions { flex-direction:row; } }
</style>
