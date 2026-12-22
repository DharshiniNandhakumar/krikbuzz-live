import { Router } from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';
import { ballsSince, lastBall, matchExists, parseSince, toMessage } from './balls.js';
import { bowlNext } from './simulator.js';
import { leaderboard, predict } from './predictions.js';
import { getChat, postChat } from './chat.js';
import { postAsk } from './ask.js';

export const matchRouter = Router();

matchRouter.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT id, name FROM matches ORDER BY id');
  const matches = await Promise.all(rows.map(async (match) => {
    const row = await lastBall(match.id);
    const last = row ? toMessage(row) : null;
    return { ...match, status: 'live', innings: last?.innings ?? 1, score: last?.score ?? null, lastSeq: last?.seq ?? 0 };
  }));
  res.json({ matches });
});

// Every route below needs a match that exists.
matchRouter.param('id', async (req, res, next, id) => {
  if (!(await matchExists(id))) return res.status(404).json({ error: 'match not found' });
  next();
});

matchRouter.get('/:id/balls', async (req, res) => {
  const since = parseSince(req.query.since);
  if (Number.isNaN(since)) return res.status(400).json({ error: 'since must be a whole number' });
  res.json({ balls: await ballsSince(req.params.id, since ?? 0) });
});

matchRouter.post('/:id/simulate', requireAuth('admin'), async (req, res) => {
  res.status(201).json({ ball: await bowlNext(req.params.id) });
});

matchRouter.post('/:id/predictions', requireAuth(), predict);

matchRouter.get('/:id/leaderboard', async (req, res) => {
  res.json({ leaderboard: await leaderboard(req.params.id) });
});

matchRouter.get('/:id/chat', getChat);
matchRouter.post('/:id/chat', requireAuth(), postChat);
matchRouter.post('/:id/ask', postAsk);
