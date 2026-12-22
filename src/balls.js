import { pool } from './db.js';
import { overs, runRate } from './scoring.js';

// Database row -> the JSON that clients receive.
export const toMessage = (r) => ({
  type: 'ball',
  seq: Number(r.seq),
  matchId: r.match_id,
  game: r.game,
  innings: r.innings,
  over: r.over_no,
  ball: r.ball_no,
  batter: r.batter,
  bowler: r.bowler,
  runs: r.runs,
  extras: r.extras,
  extraType: r.extra_type,
  wicket: r.wicket,
  commentary: r.commentary,
  score: {
    runs: r.score_runs,
    wickets: r.score_wickets,
    overs: overs(r.score_balls),
    runRate: runRate(r.score_runs, r.score_balls),
    target: r.target,
  },
});

export async function ballsSince(matchId, since) {
  const { rows } = await pool.query('SELECT * FROM balls WHERE match_id=$1 AND seq>$2 ORDER BY seq', [matchId, since]);
  return rows.map(toMessage);
}

export async function lastBall(matchId) {
  const { rows } = await pool.query('SELECT * FROM balls WHERE match_id=$1 ORDER BY seq DESC LIMIT 1', [matchId]);
  return rows[0];
}

export async function matchExists(matchId) {
  const { rowCount } = await pool.query('SELECT 1 FROM matches WHERE id=$1', [matchId]);
  return rowCount > 0;
}

// "?since=12" -> 12. Missing -> null. Anything else -> NaN.
export const parseSince = (value) => {
  if (value === undefined || value === null) return null;
  return /^\d{1,15}$/.test(value) ? Number(value) : NaN;
};
