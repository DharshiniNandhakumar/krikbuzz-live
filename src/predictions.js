import { pool } from './db.js';
import { pointsFor, openGame, inningsOver, BUCKETS } from './scoring.js';
import { lastBall } from './balls.js';
import { broadcast } from './hub.js';
import { exclusive } from './simulator.js';

export async function leaderboard(matchId) {
  const { rows } = await pool.query(
    `SELECT u.id AS "userId", u.name, SUM(p.points)::int AS points
     FROM predictions p JOIN users u ON u.id = p.user_id
     WHERE p.match_id = $1 AND p.points IS NOT NULL
     GROUP BY u.id, u.name ORDER BY points DESC, u.id LIMIT 50`,
    [matchId]
  );
  return rows.map((row, i) => ({ rank: i + 1, ...row }));
}

// Called after every ball. Scores the over once it has finished.
export async function scoreOver(row) {
  const state = { legalBalls: row.score_balls, wickets: row.score_wickets, runs: row.score_runs, target: row.target };
  const overDone = row.extra_type === null && row.score_balls % 6 === 0;
  if (!overDone && !inningsOver(state)) return;
  const where = [row.match_id, row.game, row.innings, row.over_no];
  const total = await pool.query(
    'SELECT SUM(runs + extras)::int AS runs FROM balls WHERE match_id=$1 AND game=$2 AND innings=$3 AND over_no=$4', where
  );
  for (const bucket of BUCKETS) {
    await pool.query(
      `UPDATE predictions SET points=$5
       WHERE match_id=$1 AND game=$2 AND innings=$3 AND over_no=$4 AND bucket=$6 AND points IS NULL`,
      [...where, pointsFor(bucket, total.rows[0].runs), bucket]
    );
  }
  broadcast({ type: 'leaderboard', matchId: row.match_id, leaderboard: await leaderboard(row.match_id) });
}

export async function predict(req, res) {
  const { innings, over, bucket } = req.body ?? {};
  if (![1, 2].includes(innings) || !Number.isInteger(over) || over < 1 || over > 20 || !BUCKETS.includes(bucket))
    return res.status(400).json({ error: 'need innings 1 or 2, over 1 to 20, bucket 0-5, 6-10 or 11+' });

  // exclusive: no ball can be bowled between the lock check and the save.
  const [status, body] = await exclusive(async () => {
    const r = await lastBall(req.params.id);
    const last = r
      ? { game: r.game, innings: r.innings, over: r.over_no,
          finished: inningsOver({ legalBalls: r.score_balls, wickets: r.score_wickets, runs: r.score_runs, target: r.target }) }
      : { game: 1, innings: 1, over: 0, finished: false };
    const game = openGame(last, innings, over);
    if (game === null) return [409, { error: 'locked: that over has already started' }];
    const saved = await pool.query(
      `INSERT INTO predictions (user_id, match_id, game, innings, over_no, bucket)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,
      [req.user.id, req.params.id, game, innings, over, bucket]
    );
    if (!saved.rowCount) return [409, { error: 'you already predicted this over' }];
    return [201, { prediction: { innings, over, bucket } }];
  });
  res.status(status).json(body);
}
