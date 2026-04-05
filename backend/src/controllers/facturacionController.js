const { pool } = require('../config/database');
const { auditLog } = require('../middleware/security');

// ──────────────────────────────────────────────
// FACTURA ELECTRÓNICA — EL SALVADOR (DTE/DGII)
// ──────────────────────────────────────────────
const generarDTE = (factura, cliente, empresa, items) => {
  const now = new Date();
  const correlativo = String(factura.numero_correlativo).padStart(15, '0');
  const esCCF = factura.tipo_documento === 'ccf';

  return {
    identificacion: {
      version: 3,
      ambiente: process.env.NODE_ENV === 'production' ? '01' : '00',
      tipoDte: esCCF ? '03' : '01',
      numeroControl: `DTE-${esCCF ? '03' : '01'}-${factura.serie}-${correlativo}`,
      codigoGeneracion: require('crypto').randomUUID().toUpperCase(),
      tipoModelo: 1,
      tipoOperacion: 1,
      tipoContingencia: null,
      motivoContingencia: null,
      fecEmi: factura.fecha_emision || now.toISOString().split('T')[0],
      horEmi: now.toTimeString().split(' ')[0],
      tipoMoneda: 'USD'
    },
    documentoRelacionado: null,
    emisor: {
      nit: empresa.nit?.replace(/-/g, '') || '00000000000000',
      nrc: empresa.nrc?.replace(/-/g, '') || '0000000',
      nombre: empresa.nombre,
      codActividad: empresa.cae || '461110',
      descActividad: empresa.actividad || 'Servicios de mecánica automotriz',
      nombreComercial: empresa.nombre,
      tipoEstablecimiento: '01',
      direccion: {
        departamento: '06',
        municipio: '14',
        complemento: empresa.direccion || 'San Salvador'
      },
      telefono: empresa.telefono?.replace(/[^0-9]/g, '') || '00000000',
      correo: empresa.email || 'facturacion@autotaller.com',
      codEstableMH: null,
      codEstable: null,
      codPuntoVentaMH: null,
      codPuntoVenta: null
    },
    receptor: {
      tipoDocumento: esCCF ? '36' : (cliente.nit ? '36' : '13'),
      numDocumento: esCCF ? (cliente.nit?.replace(/-/g, '') || cliente.dui?.replace(/-/g, '')) : (cliente.dui?.replace(/-/g, '') || ''),
      nrc: esCCF ? (cliente.nrc?.replace(/-/g, '') || null) : null,
      nombre: cliente.nombre,
      codActividad: esCCF ? (cliente.giro ? '461110' : null) : null,
      descActividad: esCCF ? (cliente.giro || null) : null,
      direccion: esCCF ? {
        departamento: '06',
        municipio: '14',
        complemento: cliente.direccion || 'San Salvador'
      } : null,
      telefono: cliente.telefono?.replace(/[^0-9]/g, '') || null,
      correo: cliente.email || null
    },
    cuerpoDocumento: items.map((item, i) => ({
      numItem: i + 1,
      tipoItem: item.tipo === 'repuesto' ? 1 : 2,
      numeroDocumento: null,
      cantidad: parseFloat(item.cantidad),
      codigo: item.inventario_id ? `REP-${item.inventario_id}` : `SRV-${i + 1}`,
      codTributo: esCCF ? '20' : null,
      uniMedida: item.tipo === 'repuesto' ? 59 : 99,
      descripcion: item.descripcion,
      precioUni: parseFloat(item.precio_unitario),
      montoDescu: parseFloat(item.descuento || 0),
      ventaNoSuj: 0,
      ventaExenta: 0,
      ventaGravada: parseFloat(item.subtotal),
      tributos: esCCF ? ['20'] : null,
      psv: 0,
      noGravado: 0,
      ivaItem: esCCF ? parseFloat((item.subtotal * 0.13).toFixed(2)) : 0
    })),
    resumen: {
      totalNoSuj: 0,
      totalExenta: 0,
      totalGravada: parseFloat(factura.subtotal),
      subTotalVentas: parseFloat(factura.subtotal),
      descuNoSuj: 0,
      descuExenta: 0,
      descuGravada: parseFloat(factura.descuento || 0),
      porcentajeDescuento: 0,
      totalDescu: parseFloat(factura.descuento || 0),
      tributos: [{
        codigo: '20',
        descripcion: 'Impuesto al Valor Agregado 13%',
        valor: parseFloat(factura.iva)
      }],
      subTotal: parseFloat(factura.subtotal),
      ivaPerci1: 0,
      ivaRete1: 0,
      reteRenta: 0,
      montoTotalOperacion: parseFloat(factura.total),
      totalNoGravado: 0,
      totalPagar: parseFloat(factura.total),
      totalLetras: numeroALetras(parseFloat(factura.total)),
      totalIva: parseFloat(factura.iva),
      saldoFavor: 0,
      condicionOperacion: 1,
      pagos: [{
        codigo: '01',
        montoPago: parseFloat(factura.total),
        referencia: null,
        plazo: null,
        periodo: null
      }],
      numPagoElectronico: null
    },
    extension: null,
    apendice: null
  };
};

function numeroALetras(numero) {
  const unidades = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  const decenas = ['', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const centenas = ['', 'CIEN', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  const entero = Math.floor(numero);
  const decimales = Math.round((numero - entero) * 100);
  let texto = '';
  if (entero >= 1000) { texto += unidades[Math.floor(entero / 1000)] + ' MIL '; }
  const cientos = Math.floor((entero % 1000) / 100);
  const decena = Math.floor((entero % 100) / 10);
  const unidad = entero % 10;
  if (cientos > 0) texto += centenas[cientos] + ' ';
  if (decena > 0) texto += decenas[decena] + ' ';
  if (unidad > 0) texto += unidades[unidad] + ' ';
  return `${texto.trim()} ${String(decimales).padStart(2, '0')}/100 DÓLARES`;
}

// ──────────────────────────────────────────────
// FACTURACIÓN
// ──────────────────────────────────────────────
const facturacion = {
  dashboard: async (req, res) => {
    try {
      const [hoy]    = await pool.execute("SELECT COALESCE(SUM(monto),0) as ingresos, COUNT(DISTINCT factura_id) as transacciones FROM pagos WHERE DATE(creado_en)=CURDATE()");
      const [semana] = await pool.execute("SELECT COALESCE(SUM(monto),0) as ingresos FROM pagos WHERE creado_en>=DATE_SUB(NOW(),INTERVAL 7 DAY)");
      const [mes]    = await pool.execute("SELECT COALESCE(SUM(monto),0) as ingresos FROM pagos WHERE MONTH(creado_en)=MONTH(NOW()) AND YEAR(creado_en)=YEAR(NOW())");
      const [pend]   = await pool.execute("SELECT COUNT(*) as total, COALESCE(SUM(total),0) as monto FROM facturas WHERE estado IN ('pendiente','parcial')");
      const [porEst] = await pool.execute("SELECT estado, COUNT(*) as total FROM ordenes_trabajo GROUP BY estado");
      const [topTec] = await pool.execute("SELECT u.nombre, COUNT(o.id) as trabajos, COALESCE(SUM(f.total),0) as facturado FROM usuarios u JOIN ordenes_trabajo o ON o.tecnico_id=u.id LEFT JOIN facturas f ON f.orden_id=o.id WHERE u.rol='tecnico' GROUP BY u.id ORDER BY trabajos DESC LIMIT 5");
      const [porDia] = await pool.execute("SELECT DATE(p.creado_en) as dia, SUM(p.monto) as total FROM pagos p WHERE p.creado_en>=DATE_SUB(NOW(),INTERVAL 30 DAY) GROUP BY DATE(p.creado_en) ORDER BY dia");
      res.json({ hoy: hoy[0], semana: semana[0].ingresos, mes: mes[0].ingresos, pendientes: pend[0], por_estado: porEst, top_tecnicos: topTec, por_dia: porDia });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },

  listar: async (req, res) => {
    try {
      const { estado, desde, hasta } = req.query;
      let sql = 'SELECT f.*, c.nombre as cliente_nombre, c.nit as cliente_nit, o.numero_orden FROM facturas f JOIN clientes c ON f.cliente_id=c.id JOIN ordenes_trabajo o ON f.orden_id=o.id WHERE 1=1';
      const params = [];
      if (estado) { sql += ' AND f.estado=?'; params.push(estado); }
      if (desde) { sql += ' AND DATE(f.creado_en)>=?'; params.push(desde); }
      if (hasta) { sql += ' AND DATE(f.creado_en)<=?'; params.push(hasta); }
      sql += ' ORDER BY f.creado_en DESC';
      const [rows] = await pool.execute(sql, params);
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },

  crear: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const { orden_id, metodo_pago, notas, tipo_documento } = req.body;
      const [pres] = await conn.execute('SELECT * FROM presupuestos WHERE orden_id=?', [orden_id]);
      if (!pres.length || pres[0].estado !== 'aprobado')
        return res.status(400).json({ error: 'Se requiere presupuesto aprobado por el cliente' });
      const [orden] = await conn.execute('SELECT * FROM ordenes_trabajo WHERE id=?', [orden_id]);
      const [cliente] = await conn.execute('SELECT * FROM clientes WHERE id=?', [orden[0].cliente_id]);

      // Número correlativo
      const [ultimo] = await conn.execute("SELECT MAX(numero_correlativo) as max FROM facturas WHERE tipo_documento=?", [tipo_documento || 'factura']);
      const correlativo = (ultimo[0].max || 0) + 1;
      const serie = 'A';
      const tipoDoc = tipo_documento || (cliente[0].nrc ? 'ccf' : 'factura');
      const numero = `FAC-${new Date().getFullYear()}-${String(correlativo).padStart(5, '0')}`;
      const fechaEmision = new Date().toISOString().split('T')[0];
      const fechaVencimiento = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

      const [items] = await conn.execute('SELECT * FROM presupuesto_items WHERE orden_id=?', [orden_id]);

      const facturaData = {
        numero_factura: numero, tipo_documento: tipoDoc, orden_id,
        cliente_id: orden[0].cliente_id,
        subtotal: pres[0].subtotal, iva: pres[0].impuesto,
        descuento: pres[0].descuento || 0, total: pres[0].total,
        metodo_pago: metodo_pago || 'efectivo', notas,
        serie, numero_correlativo: correlativo,
        fecha_emision: fechaEmision, fecha_vencimiento: fechaVencimiento
      };

      const empresa = {
        nombre: process.env.EMPRESA_NOMBRE,
        nit: process.env.EMPRESA_NIT, nrc: process.env.EMPRESA_NRC,
        actividad: process.env.EMPRESA_ACTIVIDAD,
        direccion: process.env.EMPRESA_DIRECCION,
        telefono: process.env.EMPRESA_TELEFONO,
        email: process.env.EMPRESA_EMAIL,
        cae: process.env.EMPRESA_CAE
      };

      const jsonDte = generarDTE(facturaData, cliente[0], empresa, items);
      const sello = process.env.EMPRESA_SELLO_DIGITAL || 'SELLO_PENDIENTE_CONFIGURACION';

      const [r] = await conn.execute(
        'INSERT INTO facturas (numero_factura,tipo_documento,orden_id,cliente_id,subtotal,iva,descuento,total,metodo_pago,notas,serie,numero_correlativo,sello_digital,json_dte,fecha_emision,fecha_vencimiento) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [numero, tipoDoc, orden_id, orden[0].cliente_id, pres[0].subtotal, pres[0].impuesto, pres[0].descuento || 0, pres[0].total, metodo_pago || 'efectivo', notas, serie, correlativo, sello, JSON.stringify(jsonDte), fechaEmision, fechaVencimiento]
      );

      await conn.execute("UPDATE ordenes_trabajo SET estado='terminado' WHERE id=?", [orden_id]);
      await conn.commit();

      await auditLog(req.user.id, req.user.email, 'factura_creada', 'facturas', r.insertId, { numero, total: pres[0].total }, req);
      res.status(201).json({ id: r.insertId, numero_factura: numero, json_dte: jsonDte });
    } catch (err) { await conn.rollback(); res.status(500).json({ error: err.message }); }
    finally { conn.release(); }
  },

  obtenerDTE: async (req, res) => {
    try {
      const [rows] = await pool.execute('SELECT * FROM facturas WHERE id=?', [req.params.id]);
      if (!rows.length) return res.status(404).json({ error: 'Factura no encontrada' });
      res.json({ dte: rows[0].json_dte, factura: rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },

  registrarPago: async (req, res) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const { monto, metodo, referencia } = req.body;
      const [f] = await conn.execute('SELECT * FROM facturas WHERE id=?', [req.params.id]);
      if (!f.length) return res.status(404).json({ error: 'Factura no encontrada' });
      await conn.execute('INSERT INTO pagos (factura_id,monto,metodo,referencia,usuario_id) VALUES (?,?,?,?,?)', [req.params.id, monto, metodo, referencia || null, req.user.id]);
      const [pagados] = await conn.execute('SELECT SUM(monto) as total FROM pagos WHERE factura_id=?', [req.params.id]);
      const totalPagado = pagados[0].total || 0;
      const estado = totalPagado >= f[0].total ? 'pagada' : 'parcial';
      await conn.execute('UPDATE facturas SET estado=? WHERE id=?', [estado, req.params.id]);
      if (estado === 'pagada') await conn.execute("UPDATE ordenes_trabajo SET estado='listo_recoger' WHERE id=?", [f[0].orden_id]);
      await conn.commit();
      res.json({ estado, total_pagado: totalPagado });
    } catch (err) { await conn.rollback(); res.status(500).json({ error: err.message }); }
    finally { conn.release(); }
  }
};

// ──────────────────────────────────────────────
// RECLAMOS
// ──────────────────────────────────────────────
const reclamos = {
  listar: async (req, res) => {
    try {
      const { estado, cliente_id } = req.query;
      let sql = `SELECT r.*, c.nombre as cliente_nombre, o.numero_orden, u.nombre as atendido_por_nombre
        FROM reclamos r JOIN clientes c ON r.cliente_id=c.id
        LEFT JOIN ordenes_trabajo o ON r.orden_id=o.id
        LEFT JOIN usuarios u ON r.atendido_por=u.id WHERE 1=1`;
      const params = [];
      if (estado) { sql += ' AND r.estado=?'; params.push(estado); }
      if (cliente_id) { sql += ' AND r.cliente_id=?'; params.push(cliente_id); }
      sql += ' ORDER BY r.creado_en DESC';
      const [rows] = await pool.execute(sql, params);
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },

  crear: async (req, res) => {
    try {
      const { cliente_id, orden_id, factura_id, tipo, descripcion, prioridad } = req.body;
      const [conteo] = await pool.execute("SELECT COUNT(*) as c FROM reclamos WHERE YEAR(creado_en)=YEAR(NOW())");
      const numero = `REC-${new Date().getFullYear()}-${String(conteo[0].c + 1).padStart(4, '0')}`;
      const [r] = await pool.execute(
        'INSERT INTO reclamos (numero_reclamo, cliente_id, orden_id, factura_id, tipo, descripcion, prioridad) VALUES (?,?,?,?,?,?,?)',
        [numero, cliente_id, orden_id || null, factura_id || null, tipo, descripcion, prioridad || 'normal']
      );
      await auditLog(req.user.id, req.user.email, 'reclamo_creado', 'reclamos', r.insertId, { numero, tipo }, req);
      res.status(201).json({ id: r.insertId, numero_reclamo: numero });
    } catch (err) { res.status(500).json({ error: err.message }); }
  },

  responder: async (req, res) => {
    try {
      const { respuesta, estado } = req.body;
      await pool.execute(
        'UPDATE reclamos SET respuesta=?, estado=?, atendido_por=?, resuelto_en=? WHERE id=?',
        [respuesta, estado, req.user.id, estado === 'resuelto' ? new Date() : null, req.params.id]
      );
      res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
  }
};

// ──────────────────────────────────────────────
// SERVICIOS CATÁLOGO
// ──────────────────────────────────────────────
const serviciosCatalogo = {
  listar: async (req, res) => {
    try {
      const [rows] = await pool.execute('SELECT * FROM servicios_catalogo WHERE activo=1 ORDER BY popular DESC, nombre');
      res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
  },
  crear: async (req, res) => {
    try {
      const { nombre, descripcion, categoria, precio_base, precio_max, duracion_estimada_horas, popular } = req.body;
      const [r] = await pool.execute(
        'INSERT INTO servicios_catalogo (nombre,descripcion,categoria,precio_base,precio_max,duracion_estimada_horas,popular) VALUES (?,?,?,?,?,?,?)',
        [nombre, descripcion, categoria, precio_base, precio_max, duracion_estimada_horas, popular ? 1 : 0]
      );
      res.status(201).json({ id: r.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
  }
};

module.exports = { facturacion, reclamos, serviciosCatalogo };
