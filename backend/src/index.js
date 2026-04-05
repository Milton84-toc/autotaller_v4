require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { initializeDatabase } = require('./config/database');
const { apiLimiter, sanitizeBody } = require('./middleware/security');
const routes = require('./routes/index');
const { setupWebSocket } = require('./controllers/chatController');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Seguridad HTTP headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
      connectSrc: ["'self'", 'ws:', 'wss:'],
    }
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3001',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true,
  optionsSuccessStatus: 200
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOKIE_SECRET));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// XSS sanitizer en todos los bodies
app.use(sanitizeBody);

// Rate limiting global
app.use('/api', apiLimiter);

// Rutas
app.use('/api', routes);

// Proxy info (si está detrás de nginx/caddy)
app.set('trust proxy', 1);

// 404
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Error interno del servidor' : err.message });
});

// WebSocket para chat en tiempo real
const wss = setupWebSocket(server);

const start = async () => {
  try {
    await initializeDatabase();
    server.listen(PORT, () => {
      console.log(`\n  AutoTaller Pro v4`);
      console.log(`  API:       http://localhost:${PORT}/api`);
      console.log(`  WebSocket: ws://localhost:${PORT}/ws`);
      console.log(`  Salud:     http://localhost:${PORT}/api/health\n`);
    });
  } catch (err) {
    console.error('Error al iniciar:', err);
    process.exit(1);
  }
};

start();
