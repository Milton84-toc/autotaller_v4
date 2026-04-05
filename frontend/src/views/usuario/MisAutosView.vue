<template>
  <div>
    <div class="u-page-header">
      <h1 class="u-page-title">Mis vehículos</h1>
      <p class="u-page-sub">{{ vehiculos.length }} vehículos registrados</p>
    </div>
    <div v-if="loading" style="display:flex;justify-content:center;padding:60px"><div class="spinner spinner-lg"></div></div>
    <div v-else-if="!vehiculos.length" class="u-empty">
      <img src="https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=300&q=60&auto=format&fit=crop" style="width:180px;height:110px;object-fit:cover;border-radius:var(--r);opacity:.3"/>
      <div style="font-family:var(--fd);font-size:1rem;font-weight:700;text-transform:uppercase;color:var(--text-3)">Sin vehículos registrados</div>
      <div style="font-size:12px;color:var(--text-3)">Cuando lleves tu vehículo al taller, aparecerá aquí</div>
    </div>
    <div v-else class="autos-grid">
      <div v-for="v in vehiculos" :key="v.id" class="auto-card">
        <div class="ac-img">
          <img :src="carImg(v.tipo)" :alt="v.marca + ' ' + v.modelo" />
          <div class="ac-img-overlay">
            <span class="ac-tipo">{{ v.tipo }}</span>
            <span class="ac-placa">{{ v.placa }}</span>
          </div>
        </div>
        <div class="ac-body">
          <div class="ac-marca">{{ v.marca }}</div>
          <div class="ac-modelo">{{ v.modelo }} {{ v.anio }}</div>
          <div class="ac-divider"></div>
          <div class="ac-details">
            <div v-if="v.color" class="ac-det"><span>Color</span>{{ v.color }}</div>
            <div v-if="v.kilometraje" class="ac-det"><span>Km al ingreso</span>{{ v.kilometraje?.toLocaleString() }} km</div>
            <div v-if="v.vin" class="ac-det"><span>VIN</span><span style="font-family:monospace;font-size:11px">{{ v.vin.slice(-10) }}</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { ordenesAPI } from '@/services/api'
const vehiculos = ref([]), loading = ref(true)
const carImg = t => ({ sedan:'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=500&q=70&auto=format&fit=crop', suv:'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=500&q=70&auto=format&fit=crop', pickup:'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&q=70&auto=format&fit=crop', moto:'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=500&q=70&auto=format&fit=crop', camion:'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=500&q=70&auto=format&fit=crop' })[t] || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&q=70&auto=format&fit=crop'
onMounted(async () => { try { const p = await ordenesAPI.miPerfil(); vehiculos.value = p?.vehiculos || [] } catch {} finally { loading.value = false } })
</script>
<style scoped>
.u-page-header { margin-bottom: 20px; }
.u-page-title { font-family: var(--fd); font-size: 1.7rem; font-weight: 800; text-transform: uppercase; }
.u-page-sub { font-family: var(--fd); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-top: 3px; }
.u-empty { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px 20px; text-align: center; }
.autos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
.auto-card { background: var(--bg-2); border: 1px solid var(--border); border-radius: var(--r); overflow: hidden; transition: all .15s; }
.auto-card:hover { border-color: var(--border-2); transform: translateY(-2px); box-shadow: var(--shadow); }
.ac-img { position: relative; height: 170px; overflow: hidden; }
.ac-img img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .3s; }
.auto-card:hover .ac-img img { transform: scale(1.03); }
.ac-img-overlay { position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(to top, rgba(12,12,14,.9), transparent); padding: 12px 14px; display: flex; align-items: flex-end; justify-content: space-between; }
.ac-tipo { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: rgba(255,255,255,.5); }
.ac-placa { font-family: var(--fd); font-size: 13px; font-weight: 800; color: var(--amber); letter-spacing: .08em; }
.ac-body { padding: 14px 16px; }
.ac-marca { font-family: var(--fd); font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: var(--text-3); }
.ac-modelo { font-family: var(--fd); font-size: 1.2rem; font-weight: 800; text-transform: uppercase; letter-spacing: .01em; color: var(--text); margin-bottom: 8px; }
.ac-divider { height: 1px; background: var(--border); margin-bottom: 10px; }
.ac-details { display: flex; flex-direction: column; gap: 4px; }
.ac-det { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-2); }
.ac-det span:first-child { color: var(--text-3); }
</style>
