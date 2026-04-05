const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const clients = new Map(); // userId -> { ws, rol, nombre }

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    // Autenticar por query param token
    const url = new URL(req.url, 'http://localhost');
    const token = url.searchParams.get('token');

    let user;
    try {
      user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      ws.send(JSON.stringify({ tipo: 'error', mensaje: 'Token inválido' }));
      ws.close();
      return;
    }

    clients.set(user.id, { ws, rol: user.rol, nombre: user.nombre, userId: user.id });

    ws.send(JSON.stringify({ tipo: 'connected', userId: user.id, nombre: user.nombre }));

    // Notificar a agentes que hay cliente conectado
    if (user.rol === 'usuario') {
      notificarAgentes({ tipo: 'cliente_conectado', userId: user.id, nombre: user.nombre });
    }

    ws.on('message', async (data) => {
      try {
        const msg = JSON.parse(data.toString());

        if (msg.tipo === 'mensaje') {
          const { conversacion_id, mensaje } = msg;

          // Guardar en DB
          const [r] = await pool.execute(
            'INSERT INTO chat_mensajes (conversacion_id, usuario_id, mensaje) VALUES (?,?,?)',
            [conversacion_id, user.id, mensaje]
          );

          // Obtener conversación para saber a quién reenviar
          const [conv] = await pool.execute('SELECT * FROM chat_conversaciones WHERE id=?', [conversacion_id]);
          if (!conv.length) return;

          const destinatarios = [conv[0].cliente_id, conv[0].agente_id].filter(Boolean);

          const payload = JSON.stringify({
            tipo: 'mensaje_nuevo',
            id: r.insertId,
            conversacion_id,
            usuario_id: user.id,
            nombre: user.nombre,
            rol: user.rol,
            mensaje,
            creado_en: new Date().toISOString()
          });

          destinatarios.forEach(uid => {
            const client = clients.get(uid);
            if (client && client.ws.readyState === WebSocket.OPEN) {
              client.ws.send(payload);
            }
          });
        }

        if (msg.tipo === 'tomar_conversacion') {
          await pool.execute(
            "UPDATE chat_conversaciones SET agente_id=?, estado='en_curso' WHERE id=?",
            [user.id, msg.conversacion_id]
          );
          const [conv] = await pool.execute('SELECT * FROM chat_conversaciones WHERE id=?', [msg.conversacion_id]);
          const clienteClient = clients.get(conv[0].cliente_id);
          if (clienteClient && clienteClient.ws.readyState === WebSocket.OPEN) {
            clienteClient.ws.send(JSON.stringify({
              tipo: 'agente_conectado',
              nombre: user.nombre,
              conversacion_id: msg.conversacion_id
            }));
          }
        }

        if (msg.tipo === 'marcar_leido') {
          await pool.execute('UPDATE chat_mensajes SET leido=1 WHERE conversacion_id=? AND usuario_id!=?', [msg.conversacion_id, user.id]);
        }

        if (msg.tipo === 'typing') {
          const [conv] = await pool.execute('SELECT * FROM chat_conversaciones WHERE id=?', [msg.conversacion_id]);
          if (!conv.length) return;
          const destinatarios = [conv[0].cliente_id, conv[0].agente_id].filter(id => id && id !== user.id);
          destinatarios.forEach(uid => {
            const c = clients.get(uid);
            if (c && c.ws.readyState === WebSocket.OPEN) {
              c.ws.send(JSON.stringify({ tipo: 'typing', userId: user.id, nombre: user.nombre }));
            }
          });
        }

      } catch (err) {
        console.error('WS error:', err.message);
      }
    });

    ws.on('close', () => {
      clients.delete(user.id);
      if (user.rol === 'usuario') {
        notificarAgentes({ tipo: 'cliente_desconectado', userId: user.id });
      }
    });
  });

  return wss;
}

function notificarAgentes(payload) {
  const json = JSON.stringify(payload);
  for (const [, client] of clients) {
    if ((client.rol === 'atencion' || client.rol === 'admin') && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(json);
    }
  }
}

function getClients() { return clients; }

module.exports = { setupWebSocket, getClients };
