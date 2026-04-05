const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { auditLog } = require('../middleware/security');

const CODIGOS_FIJOS = {
  admin:    process.env.CODIGO_ADMIN    || 'ADMIN-MASTER-SV-2024',
  tecnico:  process.env.CODIGO_TECNICO  || 'TEC-PRO-TALLER-2024',
  atencion: process.env.CODIGO_ATENCION || 'ATENCION-CLIENTE-2024',
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email y contraseña requeridos' });

    const [rows] = await pool.execute('SELECT * FROM usuarios WHERE email = ?', [email]);
    if (!rows.length) {
      await auditLog(null, email, 'login_fallido', null, null, { motivo: 'usuario_no_existe' }, req);
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const u = rows[0];

    if (!u.activo) return res.status(403).json({ error: 'Cuenta desactivada. Contacta al administrador.' });

    // Verificar bloqueo temporal
    if (u.bloqueado_hasta && new Date(u.bloqueado_hasta) > new Date()) {
      const mins = Math.ceil((new Date(u.bloqueado_hasta) - new Date()) / 60000);
      return res.status(429).json({ error: `Cuenta bloqueada temporalmente. Intenta en ${mins} minutos.` });
    }

    const valid = await bcrypt.compare(password, u.password);
    if (!valid) {
      const intentos = (u.intentos_login || 0) + 1;
      const maxIntentos = parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5;
      let bloqueadoHasta = null;
      if (intentos >= maxIntentos) {
        const minutos = parseInt(process.env.LOCK_TIME_MINUTES) || 15;
        bloqueadoHasta = new Date(Date.now() + minutos * 60000);
      }
      await pool.execute('UPDATE usuarios SET intentos_login=?, bloqueado_hasta=? WHERE id=?', [intentos, bloqueadoHasta, u.id]);
      await auditLog(u.id, email, 'login_fallido', 'usuarios', u.id, { intentos }, req);
      const restantes = Math.max(0, maxIntentos - intentos);
      return res.status(401).json({ error: `Contraseña incorrecta. ${restantes > 0 ? `${restantes} intentos restantes.` : 'Cuenta bloqueada 15 min.'}` });
    }

    // Reset intentos
    await pool.execute('UPDATE usuarios SET intentos_login=0, bloqueado_hasta=NULL, ultimo_login=NOW() WHERE id=?', [u.id]);

    const token = jwt.sign(
      { id: u.id, nombre: u.nombre, email: u.email, rol: u.rol },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    await auditLog(u.id, email, 'login_exitoso', 'usuarios', u.id, null, req);

    res.json({
      token,
      usuario: { id: u.id, nombre: u.nombre, email: u.email, rol: u.rol, especialidad: u.especialidad, foto: u.foto, acepto_terminos: u.acepto_terminos }
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const register = async (req, res) => {
  try {
    const { nombre, email, password, rol, especialidad, telefono, codigo_invitacion, acepto_terminos } = req.body;

    if (!nombre || !email || !password) return res.status(400).json({ error: 'Nombre, email y contraseña requeridos' });
    if (password.length < 8) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
    if (!acepto_terminos) return res.status(400).json({ error: 'Debes aceptar los términos y condiciones' });

    const rolFinal = rol || 'usuario';

    // Primer usuario = admin automático
    const [conteo] = await pool.execute('SELECT COUNT(*) as total FROM usuarios');
    if (conteo[0].total === 0) {
      const hash = await bcrypt.hash(password, 12);
      const [r] = await pool.execute(
        'INSERT INTO usuarios (nombre, email, password, rol, telefono, acepto_terminos, acepto_terminos_en) VALUES (?,?,?,?,?,1,NOW())',
        [nombre, email, hash, 'admin', telefono || null]
      );
      return res.status(201).json({ id: r.insertId, mensaje: 'Primer usuario creado como Administrador', rol: 'admin' });
    }

    // Roles privilegiados requieren código
    if (['admin', 'tecnico', 'atencion'].includes(rolFinal)) {
      if (!codigo_invitacion) return res.status(403).json({ error: `El rol "${rolFinal}" requiere código de invitación` });
      const [codigos] = await pool.execute(
        'SELECT * FROM codigos_invitacion WHERE codigo=? AND rol=? AND usado=0 AND (expira_en IS NULL OR expira_en>NOW())',
        [codigo_invitacion, rolFinal]
      );
      if (!codigos.length && CODIGOS_FIJOS[rolFinal] !== codigo_invitacion)
        return res.status(403).json({ error: 'Código de invitación inválido o expirado' });
      if (codigos.length)
        await pool.execute('UPDATE codigos_invitacion SET usado=1, usado_en=NOW(), usado_por_email=? WHERE id=?', [email, codigos[0].id]);
    }

    const hash = await bcrypt.hash(password, 12);
    const [r] = await pool.execute(
      'INSERT INTO usuarios (nombre, email, password, rol, especialidad, telefono, acepto_terminos, acepto_terminos_en) VALUES (?,?,?,?,?,?,1,NOW())',
      [nombre, email, hash, rolFinal, especialidad || null, telefono || null]
    );

    // Si es usuario, crear cliente asociado
    if (rolFinal === 'usuario') {
      await pool.execute(
        'INSERT INTO clientes (nombre, email, telefono, usuario_id) VALUES (?,?,?,?)',
        [nombre, email, telefono || '0000-0000', r.insertId]
      );
    }

    await auditLog(r.insertId, email, 'registro', 'usuarios', r.insertId, { rol: rolFinal }, req);
    res.status(201).json({ id: r.insertId, mensaje: 'Cuenta creada exitosamente', rol: rolFinal });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Este email ya está registrado' });
    res.status(500).json({ error: err.message });
  }
};

const me = async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, nombre, email, rol, especialidad, foto, telefono, nit, dui, direccion, bio, ultimo_login, acepto_cookies FROM usuarios WHERE id=?',
    [req.user.id]
  );
  res.json(rows[0] || {});
};

const actualizarPerfil = async (req, res) => {
  try {
    const { nombre, telefono, dui, nit, direccion, bio, especialidad } = req.body;
    await pool.execute(
      'UPDATE usuarios SET nombre=?, telefono=?, dui=?, nit=?, direccion=?, bio=?, especialidad=? WHERE id=?',
      [nombre, telefono, dui, nit, direccion, bio, especialidad || null, req.user.id]
    );
    await auditLog(req.user.id, req.user.email, 'perfil_actualizado', 'usuarios', req.user.id, { nombre }, req);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const cambiarPassword = async (req, res) => {
  try {
    const { password_actual, password_nuevo } = req.body;
    if (!password_actual || !password_nuevo) return res.status(400).json({ error: 'Se requieren ambas contraseñas' });
    if (password_nuevo.length < 8) return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres' });

    const [rows] = await pool.execute('SELECT password FROM usuarios WHERE id=?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });

    if (!await bcrypt.compare(password_actual, rows[0].password))
      return res.status(401).json({ error: 'Contraseña actual incorrecta' });

    const hash = await bcrypt.hash(password_nuevo, 12);
    await pool.execute('UPDATE usuarios SET password=? WHERE id=?', [hash, req.user.id]);
    await auditLog(req.user.id, req.user.email, 'password_cambiado', 'usuarios', req.user.id, null, req);
    res.json({ ok: true, mensaje: 'Contraseña actualizada exitosamente' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const actualizarFoto = async (req, res) => {
  try {
    const { foto_base64 } = req.body;
    await pool.execute('UPDATE usuarios SET foto=? WHERE id=?', [foto_base64, req.user.id]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const aceptarCookies = async (req, res) => {
  try {
    await pool.execute('UPDATE usuarios SET acepto_cookies=1 WHERE id=?', [req.user.id]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const generarCodigo = async (req, res) => {
  try {
    const { rol, expira_horas } = req.body;
    if (!['tecnico', 'admin', 'usuario', 'atencion'].includes(rol))
      return res.status(400).json({ error: 'Rol inválido' });
    const codigo = `INV-${rol.toUpperCase()}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const expira = expira_horas ? new Date(Date.now() + expira_horas * 3600000) : null;
    await pool.execute('INSERT INTO codigos_invitacion (codigo, rol, generado_por, expira_en) VALUES (?,?,?,?)', [codigo, rol, req.user.id, expira]);
    res.json({ codigo, rol, expira_en: expira });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const listarCodigos = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT c.*, u.nombre as generado_por_nombre FROM codigos_invitacion c LEFT JOIN usuarios u ON c.generado_por=u.id ORDER BY c.creado_en DESC LIMIT 50');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { login, register, me, actualizarPerfil, cambiarPassword, actualizarFoto, aceptarCookies, generarCodigo, listarCodigos };
