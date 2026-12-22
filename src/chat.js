import { pool } from './db.js';
import { broadcast } from './hub.js';
import { rateLimiter } from './limit.js';
import { isAbusive } from './moderation.js';

const allow = rateLimiter(5, 10000); // 5 messages per 10 seconds per fan

export async function postChat(req, res) {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 300) return res.status(400).json({ error: 'text must be 1 to 300 characters' });
  if (!allow(req.user.id)) return res.status(429).json({ error: 'slow down: 5 messages per 10 seconds' });
  if (await isAbusive(text)) return res.status(422).json({ error: 'message blocked by moderation' });
  const { rows } = await pool.query(
    `WITH m AS (INSERT INTO chat_messages (match_id, user_id, text) VALUES ($1,$2,$3) RETURNING *)
     SELECT m.id, u.name, m.text, m.created_at AS "createdAt" FROM m JOIN users u ON u.id = m.user_id`,
    [req.params.id, req.user.id, text]
  );
  broadcast({ type: 'chat', matchId: req.params.id, message: rows[0] });
  res.status(201).json({ message: rows[0] });
}

export async function getChat(req, res) {
  const { rows } = await pool.query(
    `SELECT m.id, u.name, m.text, m.created_at AS "createdAt"
     FROM chat_messages m JOIN users u ON u.id = m.user_id
     WHERE m.match_id=$1 ORDER BY m.id DESC LIMIT 50`,
    [req.params.id]
  );
  res.json({ messages: rows.reverse() });
}
