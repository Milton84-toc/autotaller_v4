const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// ─── JWT Auth ────────────────────────────────────────────────────
const authMiddleware = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer '))
    return res.status(401).json({ error: 'Token requerido' });
  try {
    req.user = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

const requireRol = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.rol))
    return res.status(403).json({ error: 'Sin permisos' });
  next();
};

// ─── Rate Limiting ───────────────────────────────────────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5,
  message: { error: 'Demasiados intentos. Intenta de nuevo en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: { error: 'Demasiadas peticiones. Intenta más tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Auditoría ───────────────────────────────────────────────────
const auditLog = async (usuarioId, email, accion, entidad = null, entidadId = null, datosNuevos = null, req = null) => {
  try {
    await pool.execute(
      'INSERT INTO logs_auditoria (usuario_id, email, accion, entidad, entidad_id, datos_nuevos, ip, user_agent) VALUES (?,?,?,?,?,?,?,?)',
      [usuarioId, email, accion, entidad, entidadId, datosNuevos ? JSON.stringify(datosNuevos) : null,
       req?.ip || null, req?.headers?.['user-agent']?.substring(0, 255) || null]
    );
  } catch (err) {
    console.error('Error en auditoría:', err.message);
  }
};

// ─── XSS Sanitizer ──────────────────────────────────────────────
const xss = require('xss');
const sanitizeBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    const sanitize = (obj) => {
      const result = {};
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === 'string') result[k] = xss(v);
        else if (typeof v === 'object' && v !== null && !Array.isArray(v)) result[k] = sanitize(v);
        else result[k] = v;
      }
      return result;
    };
    req.body = sanitize(req.body);
  }
  next();
};

module.exports = { authMiddleware, requireRol, loginLimiter, apiLimiter, auditLog, sanitizeBody };
