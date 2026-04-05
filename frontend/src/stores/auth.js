import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authAPI } from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const token   = ref(localStorage.getItem('token') || null)
  const usuario = ref(JSON.parse(localStorage.getItem('usuario') || 'null'))

  const isAuth     = computed(() => !!token.value)
  const isAdmin    = computed(() => usuario.value?.rol === 'admin')
  const isTecnico  = computed(() => usuario.value?.rol === 'tecnico')
  const isUsuario  = computed(() => usuario.value?.rol === 'usuario')
  const isAtencion = computed(() => usuario.value?.rol === 'atencion')
  const rol        = computed(() => usuario.value?.rol)

  async function login(email, password) {
    const data = await authAPI.login({ email, password })
    token.value   = data.token
    usuario.value = data.usuario
    localStorage.setItem('token',   data.token)
    localStorage.setItem('usuario', JSON.stringify(data.usuario))
    return data
  }

  function logout() {
    token.value = null; usuario.value = null
    localStorage.removeItem('token'); localStorage.removeItem('usuario')
  }

  async function cargarPerfil() {
    if (!token.value) return
    try {
      const d = await authAPI.me()
      usuario.value = d
      localStorage.setItem('usuario', JSON.stringify(d))
    } catch { logout() }
  }

  async function actualizarPerfil(datos) {
    await authAPI.actualizarPerfil(datos)
    usuario.value = { ...usuario.value, ...datos }
    localStorage.setItem('usuario', JSON.stringify(usuario.value))
  }

  return { token, usuario, isAuth, isAdmin, isTecnico, isUsuario, isAtencion, rol, login, logout, cargarPerfil, actualizarPerfil }
})
