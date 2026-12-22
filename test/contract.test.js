// Checks the required API contract against a running server.
// Run: BASE_URL=http://localhost:3000 npm test   (skipped when BASE_URL is not set)
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL?.replace(/\/$/, '');
const it = (name, fn) => test(name, { skip: !BASE && 'BASE_URL not set', timeout: 90000 }, fn);

async function call(path, body, token) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers });
  return { status: res.status, body: await res.json() };
}

const who = { email: `test${Date.now()}@example.com`, password: 'secret123', name: 'Contract Test' };
let token;

it('health', async () => {
  assert.deepEqual((await call('/api/health')).body, { status: 'ok' });
});

it('signup and login return a token and user', async () => {
  const signup = await call('/api/auth/signup', who);
  assert.equal(signup.status, 201);
  assert.equal(signup.body.user.role, 'fan');
  const login = await call('/api/auth/login', { email: who.email, password: who.password });
  assert.ok(login.body.token && login.body.user);
  token = login.body.token;
});

it('matches lists the demo match', async () => {
  const { body } = await call('/api/matches');
  assert.ok(body.matches.some((m) => m.id === 'demo'));
});

it('balls?since returns only later balls, in order', async () => {
  const { body } = await call('/api/matches');
  const since = Math.max(0, body.matches.find((m) => m.id === 'demo').lastSeq - 5);
  const { balls } = (await call(`/api/matches/demo/balls?since=${since}`)).body;
  assert.ok(balls.length > 0);
  balls.forEach((b, i) => assert.ok(b.seq > (i ? balls[i - 1].seq : since)));
});

it('websocket sends ball messages with increasing seq', async () => {
  const ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws?matchId=demo&since=0');
  const seqs = await new Promise((resolve, reject) => {
    const got = [];
    ws.onerror = () => reject(new Error('socket error'));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === 'ball' && got.push(m.seq) === 3) resolve(got);
    };
  });
  ws.close();
  assert.ok(seqs[0] < seqs[1] && seqs[1] < seqs[2]);
});

it('prediction needs login, and cannot be made twice', async () => {
  const pick = { innings: 2, over: 20, bucket: '6-10' };
  assert.equal((await call('/api/matches/demo/predictions', pick)).status, 401);
  const first = await call('/api/matches/demo/predictions', pick, token);
  assert.ok([201, 409].includes(first.status)); // 409 if that over already started
  assert.equal((await call('/api/matches/demo/predictions', pick, token)).status, 409);
});

it('leaderboard', async () => {
  assert.ok(Array.isArray((await call('/api/matches/demo/leaderboard')).body.leaderboard));
});

it('chat blocks abuse with 422 and limits to 5 in 10 seconds', async () => {
  assert.equal((await call('/api/matches/demo/chat', { text: 'you idiot' }, token)).status, 422);
  const statuses = [];
  for (let i = 0; i < 5; i++) statuses.push((await call('/api/matches/demo/chat', { text: 'idiot' }, token)).status);
  assert.equal(statuses.at(-1), 429);
});

it('ask returns an answer', async () => {
  const { body } = await call('/api/matches/demo/ask', { question: 'what is the score' });
  assert.match(body.answer, /Innings/);
});

it('simulate is admin only', async () => {
  assert.equal((await call('/api/matches/demo/simulate', {}, token)).status, 403);
});
