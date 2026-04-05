<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ greeting }}, {{ auth.usuario?.nombre?.split(' ')[0] }}</h1>
        <p class="page-subtitle">{{ fecha }}</p>
      </div>
      <RouterLink to="/recepcion" class="btn btn-primary btn-lg">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nueva Orden
      </RouterLink>
    </div>

    <!-- KPIs -->
    <div class="kpi-row" v-if="dash">
      <div class="stat-card">
        <div class="stat-label">Ingresos Hoy</div>
        <div class="stat-value">${{ fmt(dash.hoy?.ingresos) }}</div>
        <div class="stat-sub">{{ dash.hoy?.transacciones }} transacciones</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Esta Semana</div>
        <div class="stat-value">${{ fmt(dash.semana) }}</div>
        <div class="stat-sub">Acumulado 7 días</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Este Mes</div>
        <div class="stat-value">${{ fmt(dash.mes) }}</div>
        <div class="stat-sub">{{ mesActual }}</div>
      </div>
      <div class="stat-card amber-kpi">
        <div class="stat-label">Por Cobrar</div>
        <div class="stat-value" style="color:var(--amber)">${{ fmt(dash.pendientes?.monto) }}</div>
        <div class="stat-sub">{{ dash.pendientes?.total }} facturas pendientes</div>
      </div>
    </div>

    <div class="dash-grid">
      <!-- Pipeline de trabajo -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Pipeline de Trabajo</span>
          <RouterLink to="/ordenes" class="btn btn-ghost btn-sm">Ver todas</RouterLink>
        </div>
        <div v-if="dash" class="pipeline">
          <div v-for="item in dash.por_estado" :key="item.estado"
            class="pipeline-row" @click="$router.push('/ordenes')">
            <div class="pr-label">
              <span :class="['badge', estadoBadge(item.estado)]">{{ estadoLabel(item.estado) }}</span>
            </div>
            <div class="pr-bar-wrap">
              <div class="pr-bar" :style="{ width: pct(item.total) + '%', background: estadoColor(item.estado) }"></div>
            </div>
            <div class="pr-num">{{ item.total }}</div>
          </div>
        </div>
      </div>

      <!-- Top técnicos -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Rendimiento Técnicos</span>
          <RouterLink to="/tecnicos" class="btn btn-ghost btn-sm">Ver todos</RouterLink>
        </div>
        <div v-if="dash?.top_tecnicos?.length" class="tec-list">
          <div v-for="(t, i) in dash.top_tecnicos" :key="t.nombre" class="tec-row">
            <div class="tec-rank">#{{ i + 1 }}</div>
            <div class="tec-av">{{ t.nombre.charAt(0) }}</div>
            <div class="tec-info">
              <div class="tec-name">{{ t.nombre }}</div>
              <div class="tec-bar-w">
                <div class="tec-bar" :style="{ width: Math.min(100, t.trabajos / 30 * 100) + '%' }"></div>
              </div>
            </div>
            <div class="tec-count">
              <div class="tec-num">{{ t.trabajos }}</div>
              <div class="tec-lbl">trabajos</div>
            </div>
          </div>
        </div>
        <div v-else class="empty-state" style="padding:28px">
          <span class="empty-title">Sin datos de técnicos aún</span>
        </div>
      </div>

      <!-- Gráfico -->
      <div class="card chart-full" v-if="dash?.por_dia?.length">
        <div class="card-header">
          <span class="card-title">Ingresos — Últimos 30 días</span>
        </div>
        <div class="card-body" style="padding:16px">
          <div style="height:200px;position:relative">
            <canvas ref="chartRef"></canvas>
          </div>
        </div>
      </div>
    </div>

    <div v-if="!dash && loading" style="display:flex;justify-content:center;padding:80px">
      <div class="spinner spinner-lg"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { facturacionAPI } from '@/services/api'
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

const auth = useAuthStore()
const dash = ref(null), loading = ref(true), chartRef = ref(null)

const greeting = computed(() => {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 18 ? 'Buenas tardes' : 'Buenas noches'
})
const fecha = computed(() => new Date().toLocaleDateString('es-SV', { weekday:'long', day:'numeric', month:'long', year:'numeric' }))
const mesActual = computed(() => new Date().toLocaleDateString('es-SV', { month:'long' }))

const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits: 2 })
const pct = v => { if (!dash.value?.por_estado?.length) return 0; const max = Math.max(...dash.value.por_estado.map(e => e.total)); return max ? Math.round(v/max*100) : 0 }
const estadoBadge  = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-orange', en_reparacion:'badge-orange', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray' })[e] || 'badge-gray'
const estadoLabel  = e => ({ recibido:'Recibido', diagnostico:'Diagnóstico', esperando_repuestos:'Esp. Repuestos', en_reparacion:'En Reparación', terminado:'Terminado', listo_recoger:'Listo', entregado:'Entregado' })[e] || e
const estadoColor  = e => ({ recibido:'#5a8fe8', diagnostico:'#e89820', esperando_repuestos:'#e07830', en_reparacion:'#e07830', terminado:'#4db872', listo_recoger:'#4db872', entregado:'#5a5448' })[e] || '#5a5448'

onMounted(async () => {
  try {
    dash.value = await facturacionAPI.dashboard()
    await nextTick()
    if (chartRef.value && dash.value.por_dia?.length) {
      new Chart(chartRef.value, {
        type: 'bar',
        data: {
          labels: dash.value.por_dia.map(d => d.dia.slice(5)),
          datasets: [{ data: dash.value.por_dia.map(d => d.total), backgroundColor: 'rgba(232,152,32,0.2)', borderColor: '#e89820', borderWidth: 1, borderRadius: 3 }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#56524a', font: { size: 10, family: 'Barlow Condensed' } } },
            y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#56524a', font: { size: 10 }, callback: v => '$'+v } }
          }
        }
      })
    }
  } catch {} finally { loading.value = false }
})
</script>

<style scoped>
.kpi-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; margin-bottom: 18px; }
.amber-kpi { border-color: var(--amber-bdr) !important; }
.dash-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.chart-full { grid-column: 1 / -1; }
.pipeline { display: flex; flex-direction: column; }
.pipeline-row { display: flex; align-items: center; gap: 10px; padding: 10px 18px; border-bottom: 1px solid var(--border); cursor: pointer; transition: background .1s; }
.pipeline-row:last-child { border-bottom: none; }
.pipeline-row:hover { background: var(--bg-3); }
.pr-label { min-width: 130px; }
.pr-bar-wrap { flex: 1; height: 3px; background: var(--bg-4); border-radius: 99px; overflow: hidden; }
.pr-bar { height: 100%; border-radius: 99px; transition: width .8s ease; }
.pr-num { font-family: var(--fd); font-size: 17px; font-weight: 800; min-width: 26px; text-align: right; }
.tec-list { display: flex; flex-direction: column; }
.tec-row { display: flex; align-items: center; gap: 10px; padding: 11px 18px; border-bottom: 1px solid var(--border); }
.tec-row:last-child { border-bottom: none; }
.tec-rank { font-family: var(--fd); font-size: 10px; font-weight: 700; color: var(--text-3); min-width: 18px; }
.tec-av { width: 28px; height: 28px; border-radius: 6px; background: var(--amber); color: #0c0c0e; display: flex; align-items: center; justify-content: center; font-family: var(--fd); font-size: 12px; font-weight: 800; flex-shrink: 0; }
.tec-info { flex: 1; }
.tec-name { font-size: 12px; font-weight: 600; color: var(--text); margin-bottom: 4px; }
.tec-bar-w { height: 3px; background: var(--bg-4); border-radius: 99px; overflow: hidden; }
.tec-bar { height: 100%; background: var(--amber); border-radius: 99px; transition: width 1s ease; }
.tec-count { text-align: right; }
.tec-num { font-family: var(--fd); font-size: 15px; font-weight: 800; }
.tec-lbl { font-family: var(--fd); font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); }
@media (max-width: 900px) { .kpi-row { grid-template-columns: 1fr 1fr; } .dash-grid { grid-template-columns: 1fr; } .chart-full { grid-column: auto; } }
</style>
