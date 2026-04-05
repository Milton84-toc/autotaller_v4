const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
});

const TABLES = [
`CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  rol ENUM('admin','tecnico','usuario','atencion') NOT NULL DEFAULT 'usuario',
  especialidad VARCHAR(150),
  activo TINYINT(1) DEFAULT 1,
  foto VARCHAR(255),
  telefono VARCHAR(20),
  nit VARCHAR(20),
  dui VARCHAR(20),
  direccion TEXT,
  bio TEXT,
  intentos_login TINYINT DEFAULT 0,
  bloqueado_hasta TIMESTAMP NULL,
  ultimo_login TIMESTAMP NULL,
  acepto_terminos TINYINT(1) DEFAULT 0,
  acepto_terminos_en TIMESTAMP NULL,
  acepto_cookies TINYINT(1) DEFAULT 0,
  two_factor_secret VARCHAR(32),
  two_factor_activo TINYINT(1) DEFAULT 0,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS codigos_invitacion (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(80) UNIQUE NOT NULL,
  rol ENUM('admin','tecnico','usuario','atencion') NOT NULL,
  generado_por INT,
  usado TINYINT(1) DEFAULT 0,
  usado_en TIMESTAMP NULL,
  usado_por_email VARCHAR(150),
  expira_en TIMESTAMP NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS logs_auditoria (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT,
  email VARCHAR(150),
  accion VARCHAR(100) NOT NULL,
  entidad VARCHAR(50),
  entidad_id INT,
  datos_anteriores JSON,
  datos_nuevos JSON,
  ip VARCHAR(45),
  user_agent TEXT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_usuario (usuario_id),
  INDEX idx_accion (accion),
  INDEX idx_fecha (creado_en)
)`,
`CREATE TABLE IF NOT EXISTS clientes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  email VARCHAR(150),
  telefono VARCHAR(20) NOT NULL,
  dui VARCHAR(20),
  nit VARCHAR(20),
  nrc VARCHAR(20),
  giro VARCHAR(100),
  tipo_contribuyente ENUM('natural','juridico') DEFAULT 'natural',
  direccion TEXT,
  departamento VARCHAR(50),
  municipio VARCHAR(50),
  firma_digital LONGTEXT,
  activo TINYINT(1) DEFAULT 1,
  usuario_id INT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS vehiculos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT NOT NULL,
  marca VARCHAR(80) NOT NULL,
  modelo VARCHAR(80) NOT NULL,
  anio YEAR NOT NULL,
  placa VARCHAR(20) NOT NULL,
  vin VARCHAR(50),
  color VARCHAR(50),
  kilometraje INT,
  tipo ENUM('sedan','pickup','suv','moto','camion','otro') DEFAULT 'sedan',
  activo TINYINT(1) DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (cliente_id) REFERENCES clientes(id)
)`,
`CREATE TABLE IF NOT EXISTS ordenes_trabajo (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero_orden VARCHAR(20) UNIQUE NOT NULL,
  vehiculo_id INT NOT NULL,
  cliente_id INT NOT NULL,
  tecnico_id INT,
  creado_por INT,
  estado ENUM('recibido','diagnostico','esperando_repuestos','en_reparacion','terminado','listo_recoger','entregado','cancelado') DEFAULT 'recibido',
  nivel_combustible TINYINT DEFAULT 0,
  kilometraje_entrada INT,
  observaciones_entrada TEXT,
  firma_cliente LONGTEXT,
  firma_aceptada TINYINT(1) DEFAULT 0,
  firma_aceptada_en TIMESTAMP NULL,
  cotizacion_aceptada TINYINT(1) DEFAULT 0,
  cotizacion_aceptada_en TIMESTAMP NULL,
  cotizacion_firma LONGTEXT,
  fecha_prometida DATETIME,
  prioridad ENUM('baja','normal','alta','urgente') DEFAULT 'normal',
  total_estimado DECIMAL(10,2) DEFAULT 0,
  total_final DECIMAL(10,2) DEFAULT 0,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id),
  FOREIGN KEY (cliente_id) REFERENCES clientes(id),
  FOREIGN KEY (tecnico_id) REFERENCES usuarios(id),
  FOREIGN KEY (creado_por) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS fotos_vehiculo (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  url VARCHAR(500) NOT NULL,
  tipo ENUM('frontal','trasera','lateral_izq','lateral_der','interior','detalle','otro') DEFAULT 'otro',
  descripcion VARCHAR(255),
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE
)`,
`CREATE TABLE IF NOT EXISTS checklist_entrada (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  item VARCHAR(150) NOT NULL,
  estado ENUM('ok','danado','falta','no_aplica') DEFAULT 'ok',
  observacion VARCHAR(255),
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE
)`,
`CREATE TABLE IF NOT EXISTS diagnosticos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  tecnico_id INT NOT NULL,
  sistema ENUM('motor','frenos','suspension','electronica','transmision','ac','escape','carroceria','otro') NOT NULL,
  problema TEXT NOT NULL,
  gravedad ENUM('leve','media','grave','critica') NOT NULL,
  recomendacion TEXT,
  resuelto TINYINT(1) DEFAULT 0,
  fotos JSON,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
  FOREIGN KEY (tecnico_id) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS proveedores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  contacto VARCHAR(150),
  telefono VARCHAR(20),
  email VARCHAR(150),
  nit VARCHAR(20),
  nrc VARCHAR(20),
  direccion TEXT,
  tiempo_entrega_dias TINYINT DEFAULT 1,
  activo TINYINT(1) DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS inventario (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(50) UNIQUE NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT,
  categoria VARCHAR(80),
  marca VARCHAR(80),
  stock INT DEFAULT 0,
  stock_minimo INT DEFAULT 5,
  precio_costo DECIMAL(10,2) NOT NULL,
  precio_venta DECIMAL(10,2) NOT NULL,
  proveedor_id INT,
  compatibilidad TEXT,
  activo TINYINT(1) DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (proveedor_id) REFERENCES proveedores(id)
)`,
`CREATE TABLE IF NOT EXISTS movimientos_inventario (
  id INT AUTO_INCREMENT PRIMARY KEY,
  inventario_id INT NOT NULL,
  orden_id INT,
  usuario_id INT NOT NULL,
  tipo ENUM('entrada','salida','ajuste','devolucion') NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(10,2),
  motivo VARCHAR(255),
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (inventario_id) REFERENCES inventario(id),
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS presupuesto_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  tipo ENUM('repuesto','mano_obra','otro') NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  inventario_id INT,
  cantidad DECIMAL(10,2) DEFAULT 1,
  precio_unitario DECIMAL(10,2) NOT NULL,
  descuento DECIMAL(5,2) DEFAULT 0,
  subtotal DECIMAL(10,2) NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
  FOREIGN KEY (inventario_id) REFERENCES inventario(id)
)`,
`CREATE TABLE IF NOT EXISTS presupuestos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL UNIQUE,
  subtotal DECIMAL(10,2) DEFAULT 0,
  impuesto DECIMAL(10,2) DEFAULT 0,
  descuento DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) DEFAULT 0,
  tiempo_estimado_horas DECIMAL(5,2) DEFAULT 0,
  estado ENUM('pendiente','aprobado','rechazado','modificacion_solicitada') DEFAULT 'pendiente',
  aprobado_en TIMESTAMP NULL,
  firma_aprobacion LONGTEXT,
  observaciones TEXT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE
)`,
`CREATE TABLE IF NOT EXISTS facturas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero_factura VARCHAR(30) UNIQUE NOT NULL,
  tipo_documento ENUM('ccf','factura','nota_credito') DEFAULT 'factura',
  orden_id INT NOT NULL,
  cliente_id INT NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  descuento DECIMAL(10,2) DEFAULT 0,
  iva DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  estado ENUM('pendiente','parcial','pagada','anulada') DEFAULT 'pendiente',
  metodo_pago ENUM('efectivo','tarjeta','transferencia','cheque','mixto') DEFAULT 'efectivo',
  serie VARCHAR(10),
  numero_correlativo INT,
  sello_digital TEXT,
  json_dte JSON,
  notas TEXT,
  fecha_emision DATE,
  fecha_vencimiento DATE,
  stripe_payment_intent VARCHAR(255),
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id),
  FOREIGN KEY (cliente_id) REFERENCES clientes(id),
  INDEX idx_estado (estado),
  INDEX idx_fecha (creado_en)
)`,
`CREATE TABLE IF NOT EXISTS pagos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  factura_id INT NOT NULL,
  monto DECIMAL(10,2) NOT NULL,
  metodo ENUM('efectivo','tarjeta','transferencia','cheque') NOT NULL,
  referencia VARCHAR(100),
  usuario_id INT NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (factura_id) REFERENCES facturas(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS documentos_legales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  tipo ENUM('autorizacion_reparacion','deslinde_responsabilidad','consentimiento_pruebas','garantia','contrato_servicio','otro') NOT NULL,
  contenido LONGTEXT NOT NULL,
  firma_cliente LONGTEXT,
  ip_cliente VARCHAR(45),
  user_agent_cliente TEXT,
  firmado_en TIMESTAMP NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE
)`,
`CREATE TABLE IF NOT EXISTS garantias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  descripcion TEXT NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  activa TINYINT(1) DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id)
)`,
`CREATE TABLE IF NOT EXISTS reclamos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero_reclamo VARCHAR(20) UNIQUE NOT NULL,
  cliente_id INT NOT NULL,
  orden_id INT,
  factura_id INT,
  tipo ENUM('calidad','tiempo','cobro','garantia','trato','otro') NOT NULL,
  descripcion TEXT NOT NULL,
  estado ENUM('recibido','en_proceso','resuelto','cerrado','rechazado') DEFAULT 'recibido',
  prioridad ENUM('baja','normal','alta','urgente') DEFAULT 'normal',
  respuesta TEXT,
  atendido_por INT,
  resuelto_en TIMESTAMP NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (cliente_id) REFERENCES clientes(id),
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id),
  FOREIGN KEY (factura_id) REFERENCES facturas(id),
  FOREIGN KEY (atendido_por) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS chat_conversaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT NOT NULL,
  agente_id INT,
  estado ENUM('abierto','en_curso','cerrado','bot') DEFAULT 'abierto',
  tema VARCHAR(100),
  calificacion TINYINT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cerrado_en TIMESTAMP NULL,
  FOREIGN KEY (cliente_id) REFERENCES usuarios(id),
  FOREIGN KEY (agente_id) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS chat_mensajes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  conversacion_id INT NOT NULL,
  usuario_id INT NOT NULL,
  mensaje TEXT NOT NULL,
  tipo ENUM('texto','imagen','archivo','sistema') DEFAULT 'texto',
  leido TINYINT(1) DEFAULT 0,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversacion_id) REFERENCES chat_conversaciones(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS recordatorios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT NOT NULL,
  vehiculo_id INT NOT NULL,
  tipo ENUM('aceite','frenos','revision','llanta','otro') NOT NULL,
  mensaje TEXT NOT NULL,
  canal ENUM('whatsapp','email','sms') DEFAULT 'email',
  fecha_envio DATETIME NOT NULL,
  enviado TINYINT(1) DEFAULT 0,
  enviado_en TIMESTAMP NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cliente_id) REFERENCES clientes(id),
  FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id)
)`,
`CREATE TABLE IF NOT EXISTS historial_estados (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  estado_anterior VARCHAR(50),
  estado_nuevo VARCHAR(50) NOT NULL,
  usuario_id INT,
  nota TEXT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (orden_id) REFERENCES ordenes_trabajo(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`,
`CREATE TABLE IF NOT EXISTS servicios_catalogo (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT,
  categoria VARCHAR(80),
  precio_base DECIMAL(10,2),
  precio_max DECIMAL(10,2),
  duracion_estimada_horas DECIMAL(4,2),
  activo TINYINT(1) DEFAULT 1,
  imagen VARCHAR(255),
  popular TINYINT(1) DEFAULT 0,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS politicas_privacidad (
  id INT AUTO_INCREMENT PRIMARY KEY,
  version VARCHAR(10) NOT NULL,
  contenido LONGTEXT NOT NULL,
  activa TINYINT(1) DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS aceptacion_politicas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  politica_id INT NOT NULL,
  ip VARCHAR(45),
  user_agent TEXT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (politica_id) REFERENCES politicas_privacidad(id)
)`,
`CREATE TABLE IF NOT EXISTS ordenes_compra (
  id INT AUTO_INCREMENT PRIMARY KEY,
  proveedor_id INT NOT NULL,
  usuario_id INT NOT NULL,
  estado ENUM('pendiente','enviada','recibida','cancelada') DEFAULT 'pendiente',
  total DECIMAL(10,2) DEFAULT 0,
  notas TEXT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  recibido_en TIMESTAMP NULL,
  FOREIGN KEY (proveedor_id) REFERENCES proveedores(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`
];

const SEED = async (conn) => {
  const [existing] = await conn.execute('SELECT COUNT(*) as c FROM clientes');
  if (existing[0].c > 0) return;

  const bcrypt = require('bcryptjs');
  const h = async p => bcrypt.hash(p, 12);

  await conn.execute(`INSERT INTO usuarios (nombre, email, password, rol, especialidad, telefono, activo, acepto_terminos) VALUES
    ('Carlos Mendoza García','admin@autotaller.com',?,'admin',NULL,'7890-1234',1,1),
    ('Roberto Flores','roberto@autotaller.com',?,'tecnico','Motor y Transmisión','7891-2345',1,1),
    ('Ana Beatriz Castro','ana@autotaller.com',?,'tecnico','Electrónica Automotriz','7892-3456',1,1),
    ('Miguel Rivas','miguel@autotaller.com',?,'tecnico','Frenos y Suspensión','7893-4567',1,1),
    ('Sofía Ramírez','sofia@autotaller.com',?,'atencion',NULL,'7894-5678',1,1),
    ('Juan Carlos Pérez','juan@gmail.com',?,'usuario',NULL,'7895-6789',1,1),
    ('María Elena López','maria@gmail.com',?,'usuario',NULL,'7896-7890',1,1)
  `, [await h('Admin2024!'), await h('Tec2024!'), await h('Tec2024!'), await h('Tec2024!'), await h('Ate2024!'), await h('User2024!'), await h('User2024!')]);

  await conn.execute(`INSERT INTO clientes (nombre, email, telefono, dui, nit, direccion, departamento, municipio, usuario_id) VALUES
    ('Juan Carlos Pérez','juan@gmail.com','7895-6789','01234567-8','0614-010101-101-0','Col. Escalón, 25 Av. Norte','San Salvador','San Salvador',6),
    ('María Elena López','maria@gmail.com','7896-7890','09876543-2','0614-020202-202-0','Res. Miraflores, Calle Real','San Salvador','San Salvador',7),
    ('Roberto Gutiérrez','roberto.g@gmail.com','7897-8901','05555555-5','0614-030303-303-0','Santa Tecla, Av. San Marcos 12','La Libertad','Santa Tecla',NULL),
    ('Diana Hernández','diana.h@hotmail.com','7898-9012','07777777-7','0614-040404-404-0','Soyapango, Col. Brisas 45','San Salvador','Soyapango',NULL)
  `);

  await conn.execute(`INSERT INTO vehiculos (cliente_id, marca, modelo, anio, placa, vin, color, kilometraje, tipo) VALUES
    (1,'Toyota','Corolla',2019,'P-123456','1NXBR32E75Z425845','Blanco perla',45200,'sedan'),
    (1,'Nissan','Frontier',2020,'P-234567','1N6AD0EV5AC412345','Gris metálico',32000,'pickup'),
    (2,'Honda','CR-V',2021,'P-345678','5J6RW2H53MA012345','Negro',18500,'suv'),
    (3,'Chevrolet','Silverado',2018,'P-456789','3GCUKREC5JG123456','Rojo',67800,'pickup'),
    (4,'Hyundai','Tucson',2022,'P-567890','KM8J3CA46NU012345','Azul',12000,'suv')
  `);

  await conn.execute(`INSERT INTO proveedores (nombre, contacto, telefono, email, tiempo_entrega_dias) VALUES
    ('AutoParts SV','Carlos Jiménez','2222-1111','ventas@autopartssv.com',1),
    ('Repuestos El Salvador','Mario Campos','2333-2222','info@repuestoses.com',2),
    ('NAPA Auto Parts SV','Ana Recinos','2444-3333','sv@napaparts.com',3)
  `);

  await conn.execute(`INSERT INTO inventario (codigo, nombre, categoria, marca, stock, stock_minimo, precio_costo, precio_venta, proveedor_id) VALUES
    ('FIL-ACE-001','Filtro de aceite Toyota Corolla','Filtros','Denso',24,5,3.50,7.00,1),
    ('FIL-ACE-002','Filtro de aceite Honda CR-V','Filtros','Bosch',18,5,3.80,7.50,1),
    ('FIL-AIR-001','Filtro de aire Toyota','Filtros','Denso',12,4,5.00,10.00,1),
    ('ACE-MOT-001','Aceite motor 5W-30 1L Castrol','Lubricantes','Castrol',60,10,8.00,14.50,2),
    ('ACE-MOT-002','Aceite motor 10W-40 1L Mobil','Lubricantes','Mobil',45,10,7.50,13.50,2),
    ('PAS-FRE-001','Pastillas freno delantero Toyota','Frenos','Brembo',6,3,22.00,42.00,3),
    ('DIS-FRE-001','Disco de freno Toyota Corolla','Frenos','Bosch',3,2,35.00,68.00,3),
    ('BUJ-001','Bujías NGK iridium set x4','Encendido','NGK',15,4,18.00,34.00,1),
    ('BAT-001','Batería 12V 60Ah Bosch','Eléctrico','Bosch',5,2,65.00,120.00,2),
    ('AMO-001','Amortiguador delantero Toyota par','Suspensión','Monroe',3,2,55.00,98.00,3),
    ('LLA-001','Líquido de frenos DOT4 500ml','Fluidos','Bosch',20,5,4.50,9.00,2),
    ('ANT-001','Anticongelante concentrado 1L','Fluidos','Prestone',14,4,6.00,11.50,2),
    ('COR-001','Correa de distribución Toyota','Motor','Gates',4,2,28.00,55.00,3),
    ('PAS-FRE-002','Pastillas freno Honda CR-V','Frenos','Brembo',4,2,25.00,48.00,3),
    ('ACE-CAJ-001','Aceite caja automática ATF 1L','Transmisión','Valvoline',10,3,12.00,22.00,2)
  `);

  await conn.execute(`INSERT INTO ordenes_trabajo (numero_orden,vehiculo_id,cliente_id,tecnico_id,creado_por,estado,nivel_combustible,kilometraje_entrada,observaciones_entrada,prioridad,total_estimado,firma_aceptada) VALUES
    ('OT-2401-1001',1,1,2,1,'en_reparacion',6,45200,'Cliente reporta ruido en motor al arrancar en frío','alta',285.00,1),
    ('OT-2401-1002',3,2,3,1,'diagnostico',4,18500,'Luz de Check Engine encendida, no sabe desde cuándo','normal',0,1),
    ('OT-2401-1003',4,3,2,1,'listo_recoger',7,67800,'Cambio de frenos delanteros y servicio de aceite','normal',195.00,1),
    ('OT-2401-1004',5,4,4,1,'esperando_repuestos',3,12000,'Ruido en suspensión delantera derecha al doblar','alta',320.00,1),
    ('OT-2401-1005',2,1,2,1,'recibido',5,32000,'Revisión general 30,000 km y cambio de batería','baja',0,0)
  `);

  await conn.execute(`INSERT INTO diagnosticos (orden_id,tecnico_id,sistema,problema,gravedad,recomendacion) VALUES
    (1,2,'motor','Fuga de aceite en empaque de válvulas. Golpeteo metálico al arrancar.','grave','Cambio de empaque de válvulas. Revisar nivel de aceite.'),
    (2,3,'electronica','Código P0420 — eficiencia del catalizador banco 1 bajo el límite.','media','Revisar sensor O2 trasero. Evaluar catalizador.'),
    (3,2,'frenos','Pastillas delanteras al 10% de vida. Discos con ralladuras.','grave','Cambio de pastillas y rectificación de discos.'),
    (4,4,'suspension','Bujes de barra estabilizadora desgastados. Amortiguadores con fuga.','grave','Cambio de amortiguadores delanteros y bujes completos.')
  `);

  await conn.execute(`INSERT INTO presupuestos (orden_id,subtotal,impuesto,total,tiempo_estimado_horas,estado,aprobado_en) VALUES
    (1,252.21,32.79,285.00,4.0,'aprobado',NOW()),
    (3,172.57,22.43,195.00,2.5,'aprobado',NOW()),
    (4,283.19,36.81,320.00,5.0,'pendiente',NULL)
  `);

  await conn.execute(`INSERT INTO presupuesto_items (orden_id,tipo,descripcion,cantidad,precio_unitario,descuento,subtotal) VALUES
    (1,'repuesto','Empaque de válvulas Toyota Corolla',1,45.00,0,45.00),
    (1,'mano_obra','Reparación empaque de válvulas',3,60.00,0,180.00),
    (1,'repuesto','Aceite motor 5W-30 x4L',4,14.50,0,58.00),
    (3,'repuesto','Pastillas freno delantero Brembo',1,42.00,0,42.00),
    (3,'mano_obra','Cambio de pastillas y ajuste',1.5,40.00,0,60.00),
    (3,'repuesto','Aceite + filtro',1,21.00,0,21.00),
    (4,'repuesto','Amortiguadores delanteros Monroe par',1,98.00,0,98.00),
    (4,'repuesto','Kit de bujes barra estabilizadora',1,45.00,0,45.00),
    (4,'mano_obra','Instalación suspensión delantera',4,35.00,0,140.00)
  `);

  await conn.execute(`INSERT INTO facturas (numero_factura,tipo_documento,orden_id,cliente_id,subtotal,iva,total,estado,metodo_pago,serie,numero_correlativo,fecha_emision) VALUES
    ('FAC-2024-00001','factura',3,3,172.57,22.43,195.00,'pagada','efectivo','A',1,'2024-01-15'),
    ('FAC-2024-00002','ccf',1,1,252.21,32.79,285.00,'pendiente','transferencia','A',2,'2024-01-16')
  `);

  await conn.execute(`INSERT INTO pagos (factura_id,monto,metodo,referencia,usuario_id) VALUES
    (1,195.00,'efectivo',NULL,1)
  `);

  await conn.execute(`INSERT INTO historial_estados (orden_id,estado_anterior,estado_nuevo,usuario_id,nota) VALUES
    (1,NULL,'recibido',1,'Vehículo recibido en recepción'),
    (1,'recibido','diagnostico',2,'Inició diagnóstico mecánico'),
    (1,'diagnostico','en_reparacion',2,'Presupuesto aprobado por cliente, iniciando reparación'),
    (2,NULL,'recibido',1,'Vehículo recibido'),
    (2,'recibido','diagnostico',3,'Conectando escáner OBD-II'),
    (3,NULL,'recibido',1,'Vehículo recibido'),
    (3,'recibido','en_reparacion',2,'Iniciando trabajo'),
    (3,'en_reparacion','terminado',2,'Trabajo completado'),
    (3,'terminado','listo_recoger',1,'Factura generada'),
    (4,NULL,'recibido',1,'Vehículo recibido'),
    (4,'recibido','diagnostico',4,'Diagnóstico iniciado'),
    (4,'diagnostico','esperando_repuestos',4,'Pedido amortiguadores a proveedor'),
    (5,NULL,'recibido',1,'Vehículo recibido')
  `);

  await conn.execute(`INSERT INTO reclamos (numero_reclamo,cliente_id,orden_id,tipo,descripcion,estado,prioridad) VALUES
    ('REC-2024-001',2,NULL,'tiempo','Esperé más de 3 días sin información sobre mi vehículo. Nadie me llamó.','en_proceso','alta'),
    ('REC-2024-002',1,1,'calidad','El ruido en el motor volvió a los 2 días de retirar el vehículo.','recibido','urgente')
  `);

  await conn.execute(`INSERT INTO servicios_catalogo (nombre,descripcion,categoria,precio_base,precio_max,duracion_estimada_horas,popular) VALUES
    ('Cambio de aceite y filtro','Cambio de aceite de motor y filtro de aceite. Incluye revisión de niveles.','Mantenimiento',25.00,45.00,0.5,1),
    ('Diagnóstico computarizado','Diagnóstico completo con escáner OBD-II. Lectura de códigos de falla.','Diagnóstico',20.00,30.00,0.5,1),
    ('Cambio de pastillas de freno','Cambio de pastillas delanteras o traseras. Incluye revisión de discos.','Frenos',60.00,120.00,1.5,1),
    ('Alineación y balanceo','Alineación computarizada 4 ruedas y balanceo de llantas.','Llantas',25.00,35.00,1.0,1),
    ('Cambio de correa de distribución','Cambio de correa de distribución con kit completo de tensores.','Motor',150.00,250.00,4.0,0),
    ('Servicio de transmisión automática','Cambio de aceite ATF y filtro de transmisión. Diagnóstico de cambios.','Transmisión',80.00,150.00,2.0,0),
    ('Carga y revisión de A/C','Carga de gas refrigerante R134a. Revisión de compresor y mangueras.','Aire acondicionado',45.00,90.00,1.0,1),
    ('Cambio de amortiguadores','Cambio de amortiguadores delanteros o traseros. Par completo.','Suspensión',120.00,200.00,3.0,0),
    ('Revisión general 10,000 km','Revisión completa: aceite, frenos, llantas, luces, fluidos, filtros.','Mantenimiento',45.00,65.00,1.5,1),
    ('Escáner y programación ECU','Programación y actualización de módulos electrónicos.','Electrónica',50.00,150.00,2.0,0)
  `);

  await conn.execute(`INSERT INTO politicas_privacidad (version, contenido, activa) VALUES
    ('1.0', '{"titulo":"Política de Privacidad - AutoTaller Pro","fecha":"2024-01-01","contenido":"En cumplimiento con la Ley de Protección al Consumidor de El Salvador y demás normativas aplicables, AutoTaller Pro se compromete a proteger la información personal de sus clientes. Los datos recopilados se utilizan exclusivamente para la prestación de servicios de taller mecánico y comunicaciones relacionadas. No compartimos información con terceros sin consentimiento expreso. Puede ejercer sus derechos de acceso, rectificación y cancelación contactándonos al correo privacidad@autotaller.com"}', 1)
  `);

  await conn.execute(`INSERT INTO chat_conversaciones (cliente_id, agente_id, estado, tema) VALUES
    (6, 5, 'en_curso', 'Consulta sobre estado de vehículo')
  `);

  await conn.execute(`INSERT INTO chat_mensajes (conversacion_id, usuario_id, mensaje, tipo) VALUES
    (1, 6, 'Hola, quiero saber cuándo estará listo mi Toyota Corolla', 'texto'),
    (1, 5, 'Buenos días Juan Carlos! Déjeme revisar su orden... Su vehículo OT-2401-1001 está actualmente en reparación. El técnico Roberto ya inició el trabajo en el empaque de válvulas. Estimamos que estará listo mañana a las 3 PM.', 'texto'),
    (1, 6, 'Perfecto, gracias. ¿Me pueden enviar actualización cuando terminen?', 'texto'),
    (1, 5, 'Claro que sí, le enviaremos un mensaje cuando su vehículo esté listo para recoger.', 'texto')
  `);

  await conn.execute(`INSERT INTO recordatorios (cliente_id, vehiculo_id, tipo, mensaje, canal, fecha_envio) VALUES
    (1, 1, 'aceite', 'Estimado Juan Carlos, su Toyota Corolla P-123456 está próximo al cambio de aceite (5,000 km). Llámenos al 7890-1234 para agendar su cita.', 'email', DATE_ADD(NOW(), INTERVAL 7 DAY)),
    (2, 3, 'revision', 'Estimada María Elena, le recordamos que su Honda CR-V P-345678 tiene revisión programada el próximo mes.', 'email', DATE_ADD(NOW(), INTERVAL 20 DAY))
  `);

  console.log('  Datos de prueba insertados (seed completo v4)');
};

async function initializeDatabase() {
  const conn = await pool.getConnection();
  try {
    console.log('Conectando a MySQL Aiven...');
    for (const sql of TABLES) {
      await conn.execute(sql);
    }
    console.log(`Tablas verificadas (${TABLES.length})`);
    await SEED(conn);
  } catch (err) {
    console.error('Error BD:', err.message);
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, initializeDatabase };
