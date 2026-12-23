import { pool } from './db.js';
import { applyBall, newInnings, randomOutcome } from './scoring.js';
import { lastBall, toMessage } from './balls.js';
import { broadcast } from './hub.js';
import { commentaryFor } from './commentary.js';
import { scoreOver } from './predictions.js';

const BALL_EVERY_MS = 2500; // the rule is at least one ball every 3 seconds
let queue = Promise.resolve();

// Continue from the last saved ball, so a server restart does not reset the match.
async function loadState(matchId) {
  const r = await lastBall(matchId);
  if (!r) return newInnings(1, 1);
  return {
    game: r.game, innings: r.innings, target: r.target,
    runs: r.score_runs, wickets: r.score_wickets, legalBalls: r.score_balls,
    striker: r.striker, nonStriker: r.non_striker,
  };
}

async function bowl(matchId) {
  const { ball: b, state: s } = applyBall(await loadState(matchId), randomOutcome());
  const { rows } = await pool.query(
    `INSERT INTO balls (match_id, game, innings, over_no, ball_no, batter, bowler, runs, extras, extra_type, wicket,
       score_runs, score_wickets, score_balls, target, striker, non_striker, commentary)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING *`,
    [matchId, b.game, b.innings, b.over, b.ball, b.batter, b.bowler, b.runs, b.extras, b.extraType, b.wicket,
      s.runs, s.wickets, s.legalBalls, s.target, s.striker, s.nonStriker, commentaryFor(b)]
  );
  const message = toMessage(rows[0]);
  broadcast(message);
  // A scoring problem must not stop the live feed.
  await scoreOver(rows[0]).catch((err) => console.error('scoring:', err.message));
  return message;
}

// One ball at a time, so seq order always matches the order balls are sent.
export function exclusive(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

export const bowlNext = (matchId) => exclusive(() => bowl(matchId));

export function startSimulator() {
  const tick = async () => {
    const started = Date.now();
    try {
      await bowlNext('demo');
    } catch (err) {
      console.error('simulator:', err.message);
    }
    setTimeout(tick, Math.max(0, BALL_EVERY_MS - (Date.now() - started)));
  };
  tick();
    // Free database space is small: remove balls older than 6 hours, once an hour.
  setInterval(() => {
    pool.query("DELETE FROM balls WHERE created_at < now() - interval '6 hours'")
      .catch((err) => console.error('cleanup:', err.message));
  }, 3600000);
}
