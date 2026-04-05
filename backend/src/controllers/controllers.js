const { pool } = require('../config/database');
const { auditLog } = require('../middleware/security');

// ──── CLIENTES ────
const clientes = {
  listar: async (req, res) => {
    try {
      const { q } = req.query;
      let sql = 'SELECT c.*, COUNT(v.id) as total_vehiculos FROM clientes c LEFT JOIN vehiculos v ON v.cliente_id=c.id AND v.activo=1 WHERE c.activo=1';
      const params = [];
      if (q) { sql += ' AND (c.nombre LIKE ? OR c.telefono LIKE ? OR c.email LIKE ? OR c.dui LIKE ?)'; params.push(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`); }
      sql += ' GROUP BY c.id ORDER BY c.nombre';
      const [rows] = await pool.execute(sql, params);
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  obtener: async (req, res) => {
    try {
      const [c] = await pool.execute('SELECT * FROM clientes WHERE id=? AND activo=1', [req.params.id]);
      if (!c.length) return res.status(404).json({ error: 'No encontrado' });
      const [v] = await pool.execute('SELECT * FROM vehiculos WHERE cliente_id=? AND activo=1', [req.params.id]);
      const [o] = await pool.execute('SELECT o.*, v.marca, v.modelo, v.placa FROM ordenes_trabajo o JOIN vehiculos v ON o.vehiculo_id=v.id WHERE o.cliente_id=? ORDER BY o.creado_en DESC LIMIT 20', [req.params.id]);
      res.json({ ...c[0], vehiculos: v, ordenes: o });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  crear: async (req, res) => {
    try {
      const { nombre, email, telefono, dui, nit, nrc, giro, tipo_contribuyente, direccion, departamento, municipio } = req.body;
      const [r] = await pool.execute(
        'INSERT INTO clientes (nombre,email,telefono,dui,nit,nrc,giro,tipo_contribuyente,direccion,departamento,municipio) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        [nombre, email, telefono, dui, nit, nrc, giro, tipo_contribuyente||'natural', direccion, departamento, municipio]
      );
      res.status(201).json({ id: r.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  actualizar: async (req, res) => {
    try {
      const { nombre, email, telefono, dui, nit, nrc, giro, tipo_contribuyente, direccion, departamento, municipio } = req.body;
      await pool.execute(
        'UPDATE clientes SET nombre=?,email=?,telefono=?,dui=?,nit=?,nrc=?,giro=?,tipo_contribuyente=?,direccion=?,departamento=?,municipio=? WHERE id=?',
        [nombre, email, telefono, dui, nit, nrc, giro, tipo_contribuyente||'natural', direccion, departamento, municipio, req.params.id]
      );
      res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  eliminar: async (req, res) => {
    try { await pool.execute('UPDATE clientes SET activo=0 WHERE id=?', [req.params.id]); res.json({ ok: true }); }
    catch (err) { res.status(500).json({ error: err.message }); }
  },
  miPerfil: async (req, res) => {
    try {
      const [c] = await pool.execute('SELECT * FROM clientes WHERE usuario_id=?', [req.user.id]);
      if (!c.length) return res.json(null);
      const [v] = await pool.execute('SELECT * FROM vehiculos WHERE cliente_id=? AND activo=1', [c[0].id]);
      const [o] = await pool.execute('SELECT o.*, v.marca, v.modelo, v.placa, p.total as pres_total, p.estado as pres_estado FROM ordenes_trabajo o JOIN vehiculos v ON o.vehiculo_id=v.id LEFT JOIN presupuestos p ON p.orden_id=o.id WHERE o.cliente_id=? ORDER BY o.creado_en DESC', [c[0].id]);
      res.json({ ...c[0], vehiculos: v, ordenes: o });
    } catch (err) { res.status(500).json({ error: err.message }); }
  }
};

// ──── VEHICULOS ────
const vehiculos = {
  listar: async (req, res) => {
    try {
      const { cliente_id, q } = req.query;
      let sql = 'SELECT v.*, c.nombre as cliente_nombre, c.telefono as cliente_tel FROM vehiculos v JOIN clientes c ON v.cliente_id=c.id WHERE v.activo=1';
      const params = [];
      if (cliente_id) { sql += ' AND v.cliente_id=?'; params.push(cliente_id); }
      if (q) { sql += ' AND (v.placa LIKE ? OR v.marca LIKE ? OR v.modelo LIKE ? OR v.vin LIKE ?)'; params.push(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`); }
      sql += ' ORDER BY v.creado_en DESC';
      const [rows] = await pool.execute(sql, params);
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  obtener: async (req, res) => {
    try {
      const [v] = await pool.execute('SELECT v.*, c.nombre as cliente_nombre FROM vehiculos v JOIN clientes c ON v.cliente_id=c.id WHERE v.id=?', [req.params.id]);
      if (!v.length) return res.status(404).json({ error: 'No encontrado' });
      const [h] = await pool.execute('SELECT o.*, GROUP_CONCAT(d.problema SEPARATOR " | ") as diags FROM ordenes_trabajo o LEFT JOIN diagnosticos d ON d.orden_id=o.id WHERE o.vehiculo_id=? GROUP BY o.id ORDER BY o.creado_en DESC', [req.params.id]);
      res.json({ ...v[0], historial: h });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  crear: async (req, res) => {
    try {
      const { cliente_id, marca, modelo, anio, placa, vin, color, kilometraje, tipo } = req.body;
      const [r] = await pool.execute('INSERT INTO vehiculos (cliente_id,marca,modelo,anio,placa,vin,color,kilometraje,tipo) VALUES (?,?,?,?,?,?,?,?,?)', [cliente_id, marca, modelo, anio, placa.toUpperCase(), vin, color, kilometraje, tipo||'sedan']);
      res.status(201).json({ id: r.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  actualizar: async (req, res) => {
    try {
      const { marca, modelo, anio, placa, vin, color, kilometraje, tipo } = req.body;
      await pool.execute('UPDATE vehiculos SET marca=?,modelo=?,anio=?,placa=?,vin=?,color=?,kilometraje=?,tipo=? WHERE id=?', [marca, modelo, anio, placa, vin, color, kilometraje, tipo, req.params.id]);
      res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  }
};

// ──── ORDENES ────
const generarNumero = () => { const d = new Date(); return `OT-${String(d.getFullYear()).slice(-2)}${String(d.getMonth()+1).padStart(2,'0')}-${Math.floor(Math.random()*9000)+1000}`; };

const ordenes = {
  listar: async (req, res) => {
    try {
      const { estado, tecnico_id, cliente_id } = req.query;
      let sql = `SELECT o.*, v.marca, v.modelo, v.placa, v.color, c.nombre as cliente_nombre, c.telefono as cliente_tel,
        u.nombre as tecnico_nombre, p.estado as pres_estado, p.total as pres_total
        FROM ordenes_trabajo o JOIN vehiculos v ON o.vehiculo_id=v.id JOIN clientes c ON o.cliente_id=c.id
        LEFT JOIN usuarios u ON o.tecnico_id=u.id LEFT JOIN presupuestos p ON p.orden_id=o.id WHERE 1=1`;
      const params = [];
      if (estado) { sql += ' AND o.estado=?'; params.push(estado); }
      if (tecnico_id) { sql += ' AND o.tecnico_id=?'; params.push(tecnico_id); }
      if (cliente_id) { sql += ' AND o.cliente_id=?'; params.push(cliente_id); }
      sql += ' ORDER BY o.creado_en DESC';
      const [rows] = await pool.execute(sql, params);
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  obtener: async (req, res) => {
    try {
      const [o] = await pool.execute(`SELECT o.*, v.marca, v.modelo, v.placa, v.vin, v.color, v.tipo as v_tipo, v.kilometraje as v_km,
        c.nombre as cliente_nombre, c.telefono as cliente_tel, c.email as cliente_email, c.nit as cliente_nit,
        u.nombre as tecnico_nombre, cr.nombre as creado_por_nombre
        FROM ordenes_trabajo o JOIN vehiculos v ON o.vehiculo_id=v.id JOIN clientes c ON o.cliente_id=c.id
        LEFT JOIN usuarios u ON o.tecnico_id=u.id LEFT JOIN usuarios cr ON o.creado_por=cr.id WHERE o.id=?`, [req.params.id]);
      if (!o.length) return res.status(404).json({ error: 'No encontrada' });
      const [fotos] = await pool.execute('SELECT * FROM fotos_vehiculo WHERE orden_id=?', [req.params.id]);
      const [checklist] = await pool.execute('SELECT * FROM checklist_entrada WHERE orden_id=?', [req.params.id]);
      const [diagnosticos] = await pool.execute('SELECT d.*, u.nombre as tecnico FROM diagnosticos d LEFT JOIN usuarios u ON d.tecnico_id=u.id WHERE d.orden_id=? ORDER BY d.creado_en', [req.params.id]);
      const [pres] = await pool.execute('SELECT * FROM presupuestos WHERE orden_id=?', [req.params.id]);
      const [items] = await pool.execute('SELECT * FROM presupuesto_items WHERE orden_id=?', [req.params.id]);
      const [hist] = await pool.execute('SELECT h.*, u.nombre as usuario FROM historial_estados h LEFT JOIN usuarios u ON h.usuario_id=u.id WHERE h.orden_id=? ORDER BY h.creado_en', [req.params.id]);
      const [docs] = await pool.execute('SELECT * FROM documentos_legales WHERE orden_id=?', [req.params.id]);
      const [garantias] = await pool.execute('SELECT * FROM garantias WHERE orden_id=?', [req.params.id]);
      res.json({ ...o[0], fotos, checklist, diagnosticos, presupuesto: pres[0]||null, items_presupuesto: items, historial: hist, documentos: docs, garantias });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  crear: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const { vehiculo_id, cliente_id, nivel_combustible, kilometraje_entrada, observaciones_entrada, fecha_prometida, prioridad, tecnico_id, checklist } = req.body;
      const numero = generarNumero();
      const [r] = await conn.execute(
        'INSERT INTO ordenes_trabajo (numero_orden,vehiculo_id,cliente_id,creado_por,tecnico_id,nivel_combustible,kilometraje_entrada,observaciones_entrada,fecha_prometida,prioridad) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [numero, vehiculo_id, cliente_id, req.user.id, tecnico_id||null, nivel_combustible||0, kilometraje_entrada, observaciones_entrada, fecha_prometida||null, prioridad||'normal']
      );
      const id = r.insertId;
      if (checklist?.length) for (const item of checklist) await conn.execute('INSERT INTO checklist_entrada (orden_id,item,estado,observacion) VALUES (?,?,?,?)', [id, item.item, item.estado||'ok', item.observacion||null]);
      await conn.execute('INSERT INTO historial_estados (orden_id,estado_nuevo,usuario_id,nota) VALUES (?,?,?,?)', [id,'recibido',req.user.id,'Orden creada']);
      await conn.commit();
      await auditLog(req.user.id, req.user.email, 'orden_creada', 'ordenes_trabajo', id, { numero }, req);
      res.status(201).json({ id, numero_orden: numero });
    } catch (err) { await conn.rollback(); res.status(500).json({ error: err.message }); }
    finally { conn.release(); }
  },
  cambiarEstado: async (req, res) => {
    try {
      const { estado, nota, tecnico_id } = req.body;
      const [actual] = await pool.execute('SELECT estado FROM ordenes_trabajo WHERE id=?', [req.params.id]);
      if (!actual.length) return res.status(404).json({ error: 'No encontrada' });
      let sql = 'UPDATE ordenes_trabajo SET estado=?'; const params = [estado];
      if (tecnico_id) { sql += ',tecnico_id=?'; params.push(tecnico_id); }
      sql += ' WHERE id=?'; params.push(req.params.id);
      await pool.execute(sql, params);
      await pool.execute('INSERT INTO historial_estados (orden_id,estado_anterior,estado_nuevo,usuario_id,nota) VALUES (?,?,?,?,?)', [req.params.id, actual[0].estado, estado, req.user.id, nota||null]);
      res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  agregarDiagnostico: async (req, res) => {
    try {
      const { sistema, problema, gravedad, recomendacion } = req.body;
      const [r] = await pool.execute('INSERT INTO diagnosticos (orden_id,tecnico_id,sistema,problema,gravedad,recomendacion) VALUES (?,?,?,?,?,?)', [req.params.id, req.user.id, sistema, problema, gravedad, recomendacion]);
      res.status(201).json({ id: r.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  guardarPresupuesto: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const { items, tiempo_estimado_horas, observaciones } = req.body;
      const id = req.params.id;
      await conn.execute('DELETE FROM presupuesto_items WHERE orden_id=?', [id]);
      let subtotal = 0;
      for (const item of items) {
        const sub = item.cantidad * item.precio_unitario * (1-(item.descuento||0)/100);
        subtotal += sub;
        await conn.execute('INSERT INTO presupuesto_items (orden_id,tipo,descripcion,inventario_id,cantidad,precio_unitario,descuento,subtotal) VALUES (?,?,?,?,?,?,?,?)', [id, item.tipo, item.descripcion, item.inventario_id||null, item.cantidad, item.precio_unitario, item.descuento||0, sub]);
        if (item.inventario_id) {
          await conn.execute('UPDATE inventario SET stock=stock-? WHERE id=? AND stock>=?', [item.cantidad, item.inventario_id, item.cantidad]);
          await conn.execute('INSERT INTO movimientos_inventario (inventario_id,orden_id,usuario_id,tipo,cantidad,precio_unitario,motivo) VALUES (?,?,?,?,?,?,?)', [item.inventario_id, id, req.user.id, 'salida', item.cantidad, item.precio_unitario, 'Orden '+id]);
        }
      }
      const iva = subtotal * 0.13; const total = subtotal + iva;
      await conn.execute(`INSERT INTO presupuestos (orden_id,subtotal,impuesto,total,tiempo_estimado_horas,observaciones,estado) VALUES (?,?,?,?,?,?,'pendiente') ON DUPLICATE KEY UPDATE subtotal=?,impuesto=?,total=?,tiempo_estimado_horas=?,observaciones=?,estado='pendiente'`, [id,subtotal,iva,total,tiempo_estimado_horas||0,observaciones,subtotal,iva,total,tiempo_estimado_horas||0,observaciones]);
      await conn.execute('UPDATE ordenes_trabajo SET total_estimado=? WHERE id=?', [total, id]);
      await conn.commit();
      res.json({ subtotal, iva, total });
    } catch (err) { await conn.rollback(); res.status(500).json({ error: err.message }); }
    finally { conn.release(); }
  },
  aprobarPresupuesto: async (req, res) => {
    try {
      const { decision, firma } = req.body;
      await pool.execute('UPDATE presupuestos SET estado=?,aprobado_en=NOW(),firma_aprobacion=? WHERE orden_id=?', [decision, firma||null, req.params.id]);
      if (decision === 'aprobado') {
        await pool.execute("UPDATE ordenes_trabajo SET estado='en_reparacion',cotizacion_aceptada=1,cotizacion_aceptada_en=NOW(),cotizacion_firma=? WHERE id=?", [firma||null, req.params.id]);
      }
      await auditLog(req.user.id, req.user.email, `presupuesto_${decision}`, 'presupuestos', null, { orden_id: req.params.id, firma_presente: !!firma }, req);
      res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  agregarFotos: async (req, res) => {
    try {
      const { fotos } = req.body; const ids = [];
      for (const f of fotos) { const [r] = await pool.execute('INSERT INTO fotos_vehiculo (orden_id,url,tipo,descripcion) VALUES (?,?,?,?)', [req.params.id, f.url, f.tipo||'otro', f.descripcion||null]); ids.push(r.insertId); }
      res.status(201).json({ ids });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  agregarDocumento: async (req, res) => {
    try {
      const { tipo, contenido, firma_cliente } = req.body;
      const [r] = await pool.execute('INSERT INTO documentos_legales (orden_id,tipo,contenido,firma_cliente,ip_cliente,user_agent_cliente,firmado_en) VALUES (?,?,?,?,?,?,?)', [req.params.id, tipo, contenido, firma_cliente||null, req.ip, req.headers['user-agent']?.substring(0,255), firma_cliente?new Date():null]);
      res.status(201).json({ id: r.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  agregarGarantia: async (req, res) => {
    try {
      const { descripcion, fecha_inicio, fecha_fin } = req.body;
      const [r] = await pool.execute('INSERT INTO garantias (orden_id,descripcion,fecha_inicio,fecha_fin) VALUES (?,?,?,?)', [req.params.id, descripcion, fecha_inicio, fecha_fin]);
      res.status(201).json({ id: r.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
  }
};

// ──── INVENTARIO ────
const inventario = {
  listar: async (req, res) => {
    try {
      const { q, stock_bajo } = req.query;
      let sql = 'SELECT i.*, p.nombre as proveedor_nombre FROM inventario i LEFT JOIN proveedores p ON i.proveedor_id=p.id WHERE i.activo=1';
      const params = [];
      if (q) { sql += ' AND (i.nombre LIKE ? OR i.codigo LIKE ? OR i.marca LIKE ?)'; params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
      if (stock_bajo === '1') sql += ' AND i.stock<=i.stock_minimo';
      sql += ' ORDER BY i.nombre';
      const [rows] = await pool.execute(sql, params);
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  estadisticas: async (req, res) => {
    try {
      const [t] = await pool.execute('SELECT COUNT(*) as total, SUM(stock*precio_costo) as valor FROM inventario WHERE activo=1');
      const [c] = await pool.execute('SELECT COUNT(*) as total FROM inventario WHERE activo=1 AND stock<=stock_minimo');
      const [s] = await pool.execute('SELECT COUNT(*) as total FROM inventario WHERE activo=1 AND stock=0');
      res.json({ total: t[0].total, valor_total: t[0].valor, criticos: c[0].total, sin_stock: s[0].total });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  crear: async (req, res) => {
    try {
      const { codigo, nombre, descripcion, categoria, marca, stock, stock_minimo, precio_costo, precio_venta, proveedor_id } = req.body;
      const [r] = await pool.execute('INSERT INTO inventario (codigo,nombre,descripcion,categoria,marca,stock,stock_minimo,precio_costo,precio_venta,proveedor_id) VALUES (?,?,?,?,?,?,?,?,?,?)', [codigo, nombre, descripcion, categoria, marca, stock||0, stock_minimo||5, precio_costo, precio_venta, proveedor_id||null]);
      res.status(201).json({ id: r.insertId });
    } catch (err) {
      if (err.code==='ER_DUP_ENTRY') return res.status(409).json({ error: 'Código ya existe' });
      res.status(500).json({ error: err.message });
    }
  },
  actualizar: async (req, res) => {
    try {
      const { nombre, descripcion, categoria, marca, stock_minimo, precio_costo, precio_venta, proveedor_id } = req.body;
      await pool.execute('UPDATE inventario SET nombre=?,descripcion=?,categoria=?,marca=?,stock_minimo=?,precio_costo=?,precio_venta=?,proveedor_id=? WHERE id=?', [nombre, descripcion, categoria, marca, stock_minimo, precio_costo, precio_venta, proveedor_id||null, req.params.id]);
      res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  ajustarStock: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const { tipo, cantidad, motivo } = req.body;
      const [items] = await conn.execute('SELECT * FROM inventario WHERE id=?', [req.params.id]);
      if (!items.length) return res.status(404).json({ error: 'No encontrado' });
      let nuevo = items[0].stock;
      if (tipo==='entrada') nuevo += cantidad;
      else if (tipo==='salida') { if (nuevo < cantidad) { await conn.rollback(); return res.status(400).json({ error: 'Stock insuficiente' }); } nuevo -= cantidad; }
      else nuevo = cantidad;
      await conn.execute('UPDATE inventario SET stock=? WHERE id=?', [nuevo, req.params.id]);
      await conn.execute('INSERT INTO movimientos_inventario (inventario_id,usuario_id,tipo,cantidad,motivo) VALUES (?,?,?,?,?)', [req.params.id, req.user.id, tipo, cantidad, motivo]);
      await conn.commit();
      res.json({ stock: nuevo });
    } catch (err) { await conn.rollback(); res.status(500).json({ error: err.message }); }
    finally { conn.release(); }
  }
};

// ──── PROVEEDORES ────
const proveedores = {
  listar: async (req, res) => {
    try {
      const [rows] = await pool.execute('SELECT p.*, COUNT(i.id) as total_productos FROM proveedores p LEFT JOIN inventario i ON i.proveedor_id=p.id AND i.activo=1 WHERE p.activo=1 GROUP BY p.id ORDER BY p.nombre');
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  crear: async (req, res) => {
    try {
      const { nombre, contacto, telefono, email, nit, nrc, direccion, tiempo_entrega_dias } = req.body;
      const [r] = await pool.execute('INSERT INTO proveedores (nombre,contacto,telefono,email,nit,nrc,direccion,tiempo_entrega_dias) VALUES (?,?,?,?,?,?,?,?)', [nombre, contacto, telefono, email, nit, nrc, direccion, tiempo_entrega_dias||1]);
      res.status(201).json({ id: r.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
  }
};

module.exports = { clientes, vehiculos, ordenes, inventario, proveedores };
