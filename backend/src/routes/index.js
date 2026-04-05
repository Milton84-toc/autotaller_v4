const express = require('express');
const r = express.Router();
const { authMiddleware, requireRol, loginLimiter } = require('../middleware/security');
const auth = require('../controllers/authController');
const { clientes, vehiculos, ordenes, inventario, proveedores } = require('../controllers/controllers');
const { facturacion, reclamos, serviciosCatalogo } = require('../controllers/facturacionController');
const { pool } = require('../config/database');

// ── AUTH (público) ──────────────────────────────────
r.post('/auth/login',    loginLimiter, auth.login);
r.post('/auth/register', auth.register);
r.get ('/auth/me',       authMiddleware, auth.me);
r.put ('/auth/perfil',   authMiddleware, auth.actualizarPerfil);
r.put ('/auth/password', authMiddleware, auth.cambiarPassword);
r.put ('/auth/foto',     authMiddleware, auth.actualizarFoto);
r.post('/auth/cookies',  authMiddleware, auth.aceptarCookies);
r.post('/auth/codigos',  authMiddleware, requireRol('admin'), auth.generarCodigo);
r.get ('/auth/codigos',  authMiddleware, requireRol('admin'), auth.listarCodigos);

// ── CLIENTES ────────────────────────────────────────
r.get ('/clientes',     authMiddleware, clientes.listar);
r.get ('/clientes/mi-perfil', authMiddleware, requireRol('usuario'), clientes.miPerfil);
r.get ('/clientes/:id', authMiddleware, clientes.obtener);
r.post('/clientes',     authMiddleware, requireRol('admin','tecnico','atencion'), clientes.crear);
r.put ('/clientes/:id', authMiddleware, requireRol('admin','tecnico'), clientes.actualizar);
r.delete('/clientes/:id', authMiddleware, requireRol('admin'), clientes.eliminar);

// ── VEHÍCULOS ───────────────────────────────────────
r.get ('/vehiculos',     authMiddleware, vehiculos.listar);
r.get ('/vehiculos/:id', authMiddleware, vehiculos.obtener);
r.post('/vehiculos',     authMiddleware, requireRol('admin','tecnico'), vehiculos.crear);
r.put ('/vehiculos/:id', authMiddleware, requireRol('admin','tecnico'), vehiculos.actualizar);

// ── ÓRDENES ─────────────────────────────────────────
r.get ('/ordenes',                          authMiddleware, ordenes.listar);
r.get ('/ordenes/:id',                      authMiddleware, ordenes.obtener);
r.post('/ordenes',                          authMiddleware, requireRol('admin','tecnico'), ordenes.crear);
r.patch('/ordenes/:id/estado',              authMiddleware, requireRol('admin','tecnico'), ordenes.cambiarEstado);
r.post('/ordenes/:id/diagnostico',          authMiddleware, requireRol('admin','tecnico'), ordenes.agregarDiagnostico);
r.post('/ordenes/:id/presupuesto',          authMiddleware, requireRol('admin','tecnico'), ordenes.guardarPresupuesto);
r.patch('/ordenes/:id/presupuesto/decision',authMiddleware, ordenes.aprobarPresupuesto);
r.post('/ordenes/:id/fotos',               authMiddleware, requireRol('admin','tecnico'), ordenes.agregarFotos);
r.post('/ordenes/:id/documentos',          authMiddleware, requireRol('admin','tecnico'), ordenes.agregarDocumento);
r.post('/ordenes/:id/garantia',            authMiddleware, requireRol('admin'), ordenes.agregarGarantia);

// ── INVENTARIO ──────────────────────────────────────
r.get ('/inventario/estadisticas', authMiddleware, inventario.estadisticas);
r.get ('/inventario',              authMiddleware, inventario.listar);
r.post('/inventario',              authMiddleware, requireRol('admin'), inventario.crear);
r.put ('/inventario/:id',          authMiddleware, requireRol('admin'), inventario.actualizar);
r.post('/inventario/:id/stock',    authMiddleware, requireRol('admin','tecnico'), inventario.ajustarStock);

// ── PROVEEDORES ─────────────────────────────────────
r.get ('/proveedores',  authMiddleware, proveedores.listar);
r.post('/proveedores',  authMiddleware, requireRol('admin'), proveedores.crear);

// ── FACTURACIÓN ─────────────────────────────────────
r.get ('/dashboard',          authMiddleware, requireRol('admin'), facturacion.dashboard);
r.get ('/facturas',           authMiddleware, requireRol('admin','atencion'), facturacion.listar);
r.post('/facturas',           authMiddleware, requireRol('admin'), facturacion.crear);
r.get ('/facturas/:id/dte',   authMiddleware, facturacion.obtenerDTE);
r.post('/facturas/:id/pago',  authMiddleware, requireRol('admin'), facturacion.registrarPago);

// ── RECLAMOS ────────────────────────────────────────
r.get ('/reclamos',          authMiddleware, reclamos.listar);
r.post('/reclamos',          authMiddleware, reclamos.crear);
r.patch('/reclamos/:id',     authMiddleware, requireRol('admin','atencion'), reclamos.responder);

// ── SERVICIOS CATÁLOGO (público sin auth) ───────────
r.get ('/servicios',  serviciosCatalogo.listar);
r.post('/servicios',  authMiddleware, requireRol('admin'), serviciosCatalogo.crear);

// ── TÉCNICOS ────────────────────────────────────────
r.get('/tecnicos', authMiddleware, async (req, res) => {
  const [rows] = await pool.execute(`SELECT u.id, u.nombre, u.especialidad, u.foto, u.email, u.telefono,
    COUNT(CASE WHEN o.estado NOT IN ('entregado','cancelado') THEN 1 END) as trabajos_activos,
    COUNT(o.id) as total_trabajos
    FROM usuarios u LEFT JOIN ordenes_trabajo o ON o.tecnico_id=u.id
    WHERE u.rol='tecnico' AND u.activo=1 GROUP BY u.id ORDER BY total_trabajos DESC`);
  res.json(rows);
});

// ── USUARIOS (admin) ─────────────────────────────────
r.get('/usuarios',         authMiddleware, requireRol('admin'), async (req, res) => {
  const [rows] = await pool.execute('SELECT id,nombre,email,rol,especialidad,telefono,activo,ultimo_login,creado_en FROM usuarios ORDER BY rol,nombre');
  res.json(rows);
});
r.patch('/usuarios/:id/toggle', authMiddleware, requireRol('admin'), async (req, res) => {
  await pool.execute('UPDATE usuarios SET activo=NOT activo WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

// ── RECORDATORIOS ────────────────────────────────────
r.get ('/recordatorios', authMiddleware, async (req, res) => {
  const [rows] = await pool.execute('SELECT r.*, c.nombre as cliente, c.telefono, v.marca, v.modelo, v.placa FROM recordatorios r JOIN clientes c ON r.cliente_id=c.id JOIN vehiculos v ON r.vehiculo_id=v.id ORDER BY r.fecha_envio ASC');
  res.json(rows);
});
r.post('/recordatorios', authMiddleware, requireRol('admin','tecnico'), async (req, res) => {
  const { cliente_id, vehiculo_id, tipo, mensaje, canal, fecha_envio } = req.body;
  const [rr] = await pool.execute('INSERT INTO recordatorios (cliente_id,vehiculo_id,tipo,mensaje,canal,fecha_envio) VALUES (?,?,?,?,?,?)', [cliente_id, vehiculo_id, tipo, mensaje, canal, fecha_envio]);
  res.status(201).json({ id: rr.insertId });
});

// ── CHAT ─────────────────────────────────────────────
r.get('/chat/conversaciones', authMiddleware, async (req, res) => {
  let sql, params = [];
  if (req.user.rol === 'usuario') {
    sql = 'SELECT cc.*, u.nombre as agente_nombre FROM chat_conversaciones cc LEFT JOIN usuarios u ON cc.agente_id=u.id WHERE cc.cliente_id=? ORDER BY cc.creado_en DESC';
    const [cUsuario] = await pool.execute('SELECT id FROM usuarios WHERE id=?', [req.user.id]);
    params = [req.user.id];
  } else {
    sql = 'SELECT cc.*, u.nombre as cliente_nombre FROM chat_conversaciones cc JOIN usuarios u ON cc.cliente_id=u.id ORDER BY cc.creado_en DESC LIMIT 50';
  }
  const [rows] = await pool.execute(sql, params);
  res.json(rows);
});
r.post('/chat/conversaciones', authMiddleware, async (req, res) => {
  const { tema } = req.body;
  const [r] = await pool.execute('INSERT INTO chat_conversaciones (cliente_id, tema) VALUES (?,?)', [req.user.id, tema||'Consulta general']);
  res.status(201).json({ id: r.insertId });
});
r.get('/chat/conversaciones/:id/mensajes', authMiddleware, async (req, res) => {
  const [rows] = await pool.execute('SELECT m.*, u.nombre, u.rol FROM chat_mensajes m JOIN usuarios u ON m.usuario_id=u.id WHERE m.conversacion_id=? ORDER BY m.creado_en ASC', [req.params.id]);
  res.json(rows);
});
r.post('/chat/conversaciones/:id/calificar', authMiddleware, async (req, res) => {
  const { calificacion } = req.body;
  await pool.execute("UPDATE chat_conversaciones SET calificacion=?, estado='cerrado', cerrado_en=NOW() WHERE id=?", [calificacion, req.params.id]);
  res.json({ ok: true });
});

// ── AUDITORÍA ────────────────────────────────────────
r.get('/auditoria', authMiddleware, requireRol('admin'), async (req, res) => {
  const [rows] = await pool.execute('SELECT l.*, u.nombre FROM logs_auditoria l LEFT JOIN usuarios u ON l.usuario_id=u.id ORDER BY l.creado_en DESC LIMIT 200');
  res.json(rows);
});

// ── POLÍTICAS ────────────────────────────────────────
r.get('/politicas/vigente', async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM politicas_privacidad WHERE activa=1 ORDER BY creado_en DESC LIMIT 1');
  res.json(rows[0] || null);
});

// ── SALUD ────────────────────────────────────────────
r.get('/health', (req, res) => res.json({ status: 'ok', version: '4.0', time: new Date().toISOString() }));

module.exports = r;
