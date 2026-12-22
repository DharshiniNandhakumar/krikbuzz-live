import { WebSocketServer } from 'ws';
import { ballsSince, matchExists, parseSince } from './balls.js';

const rooms = new Map(); // matchId -> Set of clients

export function broadcast(message) {
  const text = JSON.stringify(message);
  for (const client of rooms.get(message.matchId) ?? []) {
    if (client.buffer) client.buffer.push(message); // still catching up
    else client.ws.send(text);
  }
}

async function onConnection(ws, req) {
  ws.on('error', () => {});
  const params = new URL(req.url, 'http://localhost').searchParams;
  const matchId = params.get('matchId');
  const since = parseSince(params.get('since'));
  if (Number.isNaN(since) || !(await matchExists(matchId))) return ws.close(1008, 'bad matchId or since');
  if (ws.readyState !== ws.OPEN) return;

  // 1. Join the room first and hold live balls in a buffer, so none are lost.
  const client = { ws, buffer: [] };
  if (!rooms.has(matchId)) rooms.set(matchId, new Set());
  rooms.get(matchId).add(client);
  ws.on('close', () => rooms.get(matchId).delete(client));

  // 2. Send the missed balls from the database.
  let lastSent = since ?? 0;
  if (since !== null) {
    for (const ball of await ballsSince(matchId, since)) {
      ws.send(JSON.stringify(ball));
      lastSent = ball.seq;
    }
  }
  // 3. Send the buffered ones (skipping duplicates), then go live.
  for (const ball of client.buffer) if (!ball.seq || ball.seq > lastSent) ws.send(JSON.stringify(ball));
  client.buffer = null;
}

export function attachHub(server) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
  wss.on('connection', (ws, req) => {
    ws.isAlive = true;
    ws.on('pong', () => (ws.isAlive = true));
    onConnection(ws, req).catch((err) => {
      console.error(err);
      ws.close(1011, 'server error');
    });
  });
  // Drop dead connections (phone lost network without saying goodbye).
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);
}
