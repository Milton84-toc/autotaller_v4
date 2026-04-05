<template>
  <div class="inicio">
    <!-- Hero -->
    <div class="hero">
      <div class="hero-bg"></div>
      <img src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=1200&q=80&auto=format&fit=crop" class="hero-img" alt="Taller" />
      <div class="hero-content">
        <div class="hero-eyebrow">Portal del cliente</div>
        <h1 class="hero-name">{{ auth.usuario?.nombre?.split(' ')[0] }}</h1>
        <p class="hero-sub">Bienvenido a tu espacio de seguimiento en tiempo real</p>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-row" v-if="perfil">
      <div class="stat-box"><div class="sb-v">{{ perfil.vehiculos?.length || 0 }}</div><div class="sb-l">Vehículos</div></div>
      <div class="stat-box"><div class="sb-v" style="color:var(--or-2)">{{ activas }}</div><div class="sb-l">En servicio</div></div>
      <div class="stat-box"><div class="sb-v">{{ perfil.ordenes?.length || 0 }}</div><div class="sb-l">Servicios totales</div></div>
    </div>

    <!-- Órdenes activas -->
    <div v-if="activas > 0" class="seccion">
      <div class="sec-header">
        <div class="sec-title">Reparaciones en curso</div>
        <RouterLink to="/portal/mis-ordenes" class="sec-more">Ver todas</RouterLink>
      </div>
      <div class="ordenes-activas">
        <div v-for="o in ordenesActivas" :key="o.id" class="oa-card">
          <div class="oa-top">
            <span class="oa-num">{{ o.numero_orden }}</span>
            <span :class="['badge', estadoBadge(o.estado)]">{{ estadoLabel(o.estado) }}</span>
          </div>
          <div class="oa-vehicle">{{ o.marca }} {{ o.modelo }}</div>
          <div class="oa-placa">{{ o.placa }}</div>
          <div class="oa-prog">
            <div class="prog-track">
              <div v-for="(p, i) in pasos" :key="p.val" class="prog-step"
                :class="{ done: pasoIdx(o.estado) > i, active: pasoIdx(o.estado) === i }">
                <div class="prog-dot"></div>
                <div class="prog-lbl">{{ p.short }}</div>
              </div>
            </div>
          </div>
          <div class="oa-footer">
            <span v-if="o.pres_total" class="oa-price">${{ fmt(o.pres_total) }}</span>
            <RouterLink v-if="o.pres_estado === 'pendiente'" :to="'/portal/orden/' + o.id" class="btn btn-primary btn-sm">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Firmar cotización
            </RouterLink>
            <RouterLink v-else :to="'/portal/orden/' + o.id" class="btn btn-ghost btn-sm">Ver detalle</RouterLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Mis vehículos -->
    <div v-if="perfil?.vehiculos?.length" class="seccion">
      <div class="sec-header">
        <div class="sec-title">Mis vehículos</div>
        <RouterLink to="/portal/mis-autos" class="sec-more">Ver todos</RouterLink>
      </div>
      <div class="veh-row">
        <div v-for="v in perfil.vehiculos.slice(0,4)" :key="v.id" class="veh-card">
          <div class="vc-img"><img :src="carImg(v.tipo)" :alt="v.marca" /></div>
          <div class="vc-body">
            <div class="vc-placa">{{ v.placa }}</div>
            <div class="vc-model">{{ v.marca }} {{ v.modelo }}</div>
            <div class="vc-sub">{{ v.anio }} · {{ v.tipo }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Info taller -->
    <div class="taller-card">
      <div class="tc-img"><img src="https://images.unsplash.com/photo-1625047509168-a7026f36de04?w=600&q=80&auto=format&fit=crop" alt="Taller" /></div>
      <div class="tc-info">
        <div class="tc-label">Tu taller de confianza</div>
        <div class="tc-name">AutoTaller Pro</div>
        <div class="tc-details">
          <div class="tcd"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="10" r="3"/><path d="M12 21.7C17.3 17 20 10 20 10a8 8 0 10-16 0c0 3 2.7 7 8 11.7z"/></svg>Col. Escalón, San Salvador</div>
          <div class="tcd"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 0111.19 19 19.5 19.5 0 014.69 12 19.79 19.79 0 011.71 3.38 2 2 0 013.68 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L7.91 8.9a16 16 0 006.06 6.06l1.07-1.07a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>7890-1234</div>
          <div class="tcd"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>Lun–Sáb 7AM–6PM</div>
        </div>
        <div class="tc-servicios">
          <span v-for="s in ['Mantenimiento','Motor','Frenos','Suspensión','A/C','Transmisión','Electrónica','Diagnosis OBD']" :key="s" class="tc-chip">{{ s }}</span>
        </div>
        <RouterLink to="/portal/soporte" class="btn btn-primary btn-sm" style="margin-top:14px;align-self:flex-start">Iniciar chat de soporte</RouterLink>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { clientesAPI } from '@/services/api'
const auth = useAuthStore()
const perfil = ref(null)
const pasos = [{ val:'recibido', short:'Recibido' }, { val:'diagnostico', short:'Diagnóst.' }, { val:'en_reparacion', short:'Reparación' }, { val:'terminado', short:'Listo' }, { val:'entregado', short:'Entregado' }]
const ordenesActivas = computed(() => (perfil.value?.ordenes || []).filter(o => !['entregado','cancelado'].includes(o.estado)))
const activas = computed(() => ordenesActivas.value.length)
const estadoBadge = e => ({ recibido:'badge-blue', diagnostico:'badge-amber', esperando_repuestos:'badge-amber', en_reparacion:'badge-amber', terminado:'badge-green', listo_recoger:'badge-green', entregado:'badge-gray' })[e] || 'badge-gray'
const estadoLabel = e => ({ recibido:'Recibido', diagnostico:'En diagnóstico', esperando_repuestos:'Esperando repuestos', en_reparacion:'En reparación', terminado:'Terminado', listo_recoger:'Listo para recoger', entregado:'Entregado' })[e] || e
const pasoIdx = e => pasos.findIndex(p => p.val === e)
const fmt = v => Number(v||0).toLocaleString('es-SV', { minimumFractionDigits:2 })
const carImg = t => ({ sedan:'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&q=70&auto=format&fit=crop', suv:'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=400&q=70&auto=format&fit=crop', pickup:'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=70&auto=format&fit=crop', moto:'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400&q=70&auto=format&fit=crop' })[t] || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=400&q=70&auto=format&fit=crop'
onMounted(async () => { try { perfil.value = await clientesAPI.miPerfil() } catch {} })
</script>
<style scoped>
.inicio { display:flex; flex-direction:column; gap:24px; }
.hero { position:relative; border-radius:var(--r); overflow:hidden; height:220px; }
.hero-img { width:100%; height:100%; object-fit:cover; display:block; }
.hero-bg { position:absolute; inset:0; background:linear-gradient(135deg, rgba(8,8,9,.88) 45%, rgba(8,8,9,.3)); z-index:1; }
.hero-content { position:absolute; inset:0; z-index:2; padding:26px 30px; display:flex; flex-direction:column; justify-content:flex-end; }
.hero-eyebrow { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.18em; color:var(--or-2); margin-bottom:5px; }
.hero-name { font-size:2.2rem; font-weight:900; color:#fff; letter-spacing:-0.02em; line-height:1; margin-bottom:4px; text-transform:uppercase; }
.hero-sub { font-size:13px; color:rgba(255,255,255,.5); }
.stats-row { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
.stat-box { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); padding:16px; }
.sb-v { font-size:2rem; font-weight:900; letter-spacing:-0.02em; line-height:1; }
.sb-l { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.1em; color:var(--t3); margin-top:4px; }
.seccion { display:flex; flex-direction:column; gap:12px; }
.sec-header { display:flex; align-items:center; justify-content:space-between; }
.sec-title { font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:.08em; color:var(--t2); }
.sec-more { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:var(--or-2); text-decoration:none; }
.ordenes-activas { display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:12px; }
.oa-card { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); padding:16px; display:flex; flex-direction:column; gap:9px; }
.oa-top { display:flex; align-items:center; justify-content:space-between; }
.oa-num { font-family:var(--fm); font-size:11px; font-weight:700; color:var(--or-2); letter-spacing:.06em; }
.oa-vehicle { font-weight:700; font-size:14px; color:var(--t1); }
.oa-placa { font-family:var(--fm); font-size:11px; font-weight:700; color:var(--t3); }
.prog-track { display:flex; justify-content:space-between; position:relative; }
.prog-track::before { content:''; position:absolute; top:5px; left:0; right:0; height:2px; background:var(--s4); z-index:0; }
.prog-step { display:flex; flex-direction:column; align-items:center; gap:4px; z-index:1; flex:1; }
.prog-dot { width:10px; height:10px; border-radius:50%; background:var(--s4); border:2px solid var(--s2); }
.prog-step.done .prog-dot { background:var(--green); }
.prog-step.active .prog-dot { background:var(--or); box-shadow:0 0 0 3px var(--or-glow); }
.prog-lbl { font-size:7px; font-weight:700; text-transform:uppercase; color:var(--t3); }
.prog-step.active .prog-lbl { color:var(--or-2); }
.prog-step.done .prog-lbl { color:var(--green); }
.oa-footer { display:flex; align-items:center; justify-content:space-between; padding-top:8px; border-top:1px solid var(--b1); }
.oa-price { font-family:var(--fm); font-size:14px; font-weight:800; }
.veh-row { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:10px; }
.veh-card { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); overflow:hidden; transition:border-color .15s; }
.veh-card:hover { border-color:var(--b2); }
.vc-img { height:120px; overflow:hidden; }
.vc-img img { width:100%; height:100%; object-fit:cover; }
.vc-body { padding:10px 12px; }
.vc-placa { font-family:var(--fm); font-size:12px; font-weight:700; color:var(--or-2); letter-spacing:.06em; }
.vc-model { font-size:13px; font-weight:700; color:var(--t1); margin-top:2px; }
.vc-sub { font-size:10px; color:var(--t3); text-transform:capitalize; }
.taller-card { background:var(--s2); border:1px solid var(--b1); border-radius:var(--r); overflow:hidden; display:grid; grid-template-columns:220px 1fr; }
.tc-img { height:100%; min-height:180px; overflow:hidden; }
.tc-img img { width:100%; height:100%; object-fit:cover; display:block; }
.tc-info { padding:20px; display:flex; flex-direction:column; gap:12px; }
.tc-label { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.14em; color:var(--or-2); }
.tc-name { font-size:1.4rem; font-weight:900; text-transform:uppercase; letter-spacing:-.01em; }
.tc-details { display:flex; flex-direction:column; gap:6px; }
.tcd { display:flex; align-items:center; gap:8px; font-size:12px; color:var(--t2); }
.tc-servicios { display:flex; flex-wrap:wrap; gap:5px; }
.tc-chip { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.05em; background:var(--s3); border:1px solid var(--b2); color:var(--t3); padding:3px 8px; border-radius:3px; }
@media (max-width:768px) { .stats-row { grid-template-columns:1fr 1fr; } .taller-card { grid-template-columns:1fr; } .tc-img { min-height:140px; } }
</style>
