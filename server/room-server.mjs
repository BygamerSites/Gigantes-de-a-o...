import http from 'node:http';
import crypto from 'node:crypto';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 8787);
const BUILD = 'gda-online-v1';
const rooms = new Map();
const sockets = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function code() {
  let value;
  do { value = Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join(''); } while (rooms.has(value));
  return value;
}
function id() { return crypto.randomBytes(9).toString('base64url'); }
function maxPlayers(room) { return room.mode === 'coop-story' ? 2 : 4; }
function safeRoom(room) {
  return { code: room.code, hostId: room.hostId, mode: room.mode, status: room.status, maxPlayers: maxPlayers(room), players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, ready: p.ready, team: p.team, connected: p.connected })) };
}
function send(ws, message) { if (ws?.readyState === 1) ws.send(JSON.stringify(message)); }
function broadcast(room, message) { for (const player of room.players.values()) send(sockets.get(player.id), message); }
function publish(room) { broadcast(room, { type: 'room_state', room: safeRoom(room) }); }
function createRoom() {
  const room = { code: code(), hostId: null, mode: 'versus', status: 'lobby', players: new Map(), createdAt: Date.now(), lastActivity: Date.now() };
  rooms.set(room.code, room); return room;
}
function leave(playerId, reason = 'left') {
  const item = sockets.get(playerId); const room = item?.room;
  if (!room) return;
  room.players.delete(playerId); sockets.delete(playerId); room.lastActivity = Date.now();
  if (room.hostId === playerId) room.hostId = room.players.keys().next().value || null;
  if (!room.players.size) rooms.delete(room.code); else { publish(room); broadcast(room, { type: 'player_left', playerId, reason }); }
}
function roomForPublic() {
  return [...rooms.values()].find(r => r.status === 'lobby' && r.players.size < maxPlayers(r));
}
function join(ws, room, name) {
  if (room.status !== 'lobby') return send(ws, { type: 'error', code: 'ROOM_STARTED', message: 'Essa sala já começou.' });
  if (room.players.size >= maxPlayers(room)) return send(ws, { type: 'error', code: 'ROOM_FULL', message: 'Essa sala está cheia.' });
  const player = { id: id(), name: String(name || 'Jogador').slice(0, 18), ready: false, team: null, connected: true };
  room.players.set(player.id, player); if (!room.hostId) room.hostId = player.id;
  room.lastActivity = Date.now(); sockets.set(player.id, { ws, room });
  send(ws, { type: 'welcome', build: BUILD, playerId: player.id, room: safeRoom(room) }); publish(room);
}
function validRoomMessage(data) { return data && typeof data === 'object' && typeof data.type === 'string' && JSON.stringify(data).length < 8192; }

const server = http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, build: BUILD, rooms: rooms.size })); return; }
  res.writeHead(404); res.end('Not found');
});
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', ws => {
  ws.on('message', raw => {
    let data; try { data = JSON.parse(raw.toString()); } catch { return send(ws, { type: 'error', code: 'BAD_JSON', message: 'Mensagem inválida.' }); }
    if (!validRoomMessage(data)) return send(ws, { type: 'error', code: 'BAD_MESSAGE', message: 'Mensagem inválida.' });
    if (data.type === 'public_join') { const room = roomForPublic() || createRoom(); join(ws, room, data.name); return; }
    if (data.type === 'join_code') { const room = rooms.get(String(data.code || '').toUpperCase()); if (!room) return send(ws, { type: 'error', code: 'ROOM_NOT_FOUND', message: 'Código não encontrado.' }); join(ws, room, data.name); return; }
    const entry = [...sockets.values()].find(v => v.ws === ws); const playerId = [...sockets.entries()].find(([, v]) => v.ws === ws)?.[0]; const room = entry?.room; const player = room?.players.get(playerId);
    if (!room || !player) return send(ws, { type: 'error', code: 'NOT_IN_ROOM', message: 'Você não está em uma sala.' });
    room.lastActivity = Date.now();
    if (data.type === 'choose_mode') { if (room.hostId !== playerId || room.status !== 'lobby') return; const mode = data.mode === 'coop-story' ? 'coop-story' : 'versus'; room.mode = mode; for (const p of room.players.values()) { p.ready = false; if (mode === 'coop-story') p.team = 'coop'; } publish(room); return; }
    if (data.type === 'set_team') { if (room.mode !== 'versus' || room.status !== 'lobby') return; player.team = data.team === 'A' || data.team === 'B' ? data.team : null; publish(room); return; }
    if (data.type === 'ready') { player.ready = Boolean(data.ready); publish(room); return; }
    if (data.type === 'start') { if (room.hostId !== playerId || room.status !== 'lobby') return; const count = room.players.size; const enough = room.mode === 'coop-story' ? count === 2 : count >= 2; if (!enough || [...room.players.values()].some(p => !p.ready)) return send(ws, { type: 'error', code: 'NOT_READY', message: 'Todos os jogadores precisam estar prontos.' }); room.status = 'playing'; broadcast(room, { type: 'match_start', room: safeRoom(room), seed: crypto.randomInt(1, 2147483647) }); return; }
    if (data.type === 'input' || data.type === 'pose' || data.type === 'action') { if (room.status !== 'playing') return; broadcast(room, { ...data, from: playerId }); }
  });
  ws.on('close', () => { const playerId = [...sockets.entries()].find(([, v]) => v.ws === ws)?.[0]; if (playerId) leave(playerId, 'disconnect'); });
});
setInterval(() => { const now = Date.now(); for (const room of rooms.values()) if (!room.players.size || now - room.lastActivity > 30 * 60 * 1000) rooms.delete(room.code); }, 60_000);
server.listen(PORT, '0.0.0.0', () => console.log(`Gigantes de Aço online server listening on ${PORT}`));
