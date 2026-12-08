// Minimal watch-party relay. Rooms live in memory; the last known playback
// state is kept so late joiners start at the right spot.
const { WebSocketServer } = require('ws');
const { randomUUID } = require('crypto');

const PORT = Number(process.env.PORT) || 4000;
const ACTIONS = new Set(['play', 'pause', 'seek', 'rate']);
/** @type {Map<string, { key: string, clients: Map<import('ws').WebSocket, { id: string, name: string }>, state: any }>} */
const rooms = new Map();

const wss = new WebSocketServer({ port: PORT, maxPayload: 16 * 1024 });

const now = () => Date.now();
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const membersOf = (room) => [...room.clients.values()];
const broadcast = (room, msg) => room.clients.forEach((_, ws) => send(ws, msg));
// Where playback should be right now, given the last update.
const currentState = (s) => s && {
  ...s,
  time: s.paused ? s.time : s.time + ((now() - s.at) / 1000) * s.rate,
  at: now(),
};

wss.on('connection', (ws) => {
  const me = { id: randomUUID(), name: 'Guest' };
  let room = null;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }

    if (m.type === 'join' && !room) {
      const key = String(m.room || '').trim().slice(0, 64);
      if (!key) return send(ws, { type: 'error', message: 'Room name is required' });
      me.name = String(m.name || 'Guest').trim().slice(0, 32) || 'Guest';
      room = rooms.get(key) || { key, clients: new Map(), state: null };
      rooms.set(key, room);
      room.clients.set(ws, me);
      send(ws, { type: 'welcome', id: me.id, members: membersOf(room), state: currentState(room.state) });
      broadcast(room, { type: 'members', members: membersOf(room) });
      return;
    }
    if (!room) return;

    if (m.type === 'sync' && ACTIONS.has(m.action) && Number.isFinite(m.time)) {
      const prev = currentState(room.state) || { paused: true, rate: 1 };
      const rate = Number.isFinite(m.rate) && m.rate > 0 ? m.rate : prev.rate;
      const paused = m.action === 'pause' ? true : m.action === 'play' ? false : prev.paused;
      room.state = { paused, time: m.time, rate, at: now() };
      broadcast(room, { type: 'sync', from: me.id, action: m.action, time: m.time, rate, at: now() });
    } else if (m.type === 'chat' && typeof m.text === 'string' && m.text.trim()) {
      broadcast(room, { type: 'chat', from: me.id, name: me.name, text: m.text.trim().slice(0, 500), at: now() });
    }
  });

  ws.on('close', () => {
    if (!room) return;
    room.clients.delete(ws);
    if (room.clients.size === 0) rooms.delete(room.key);
    else broadcast(room, { type: 'members', members: membersOf(room) });
  });
});

// Drop dead connections every 30s.
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);
wss.on('close', () => clearInterval(heartbeat));

console.log(`Watch-party server listening on ws://localhost:${PORT}`);
