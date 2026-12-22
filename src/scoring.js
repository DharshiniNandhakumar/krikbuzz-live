// Pure cricket rules: no database, no network. Easy to unit test.
const TEAMS = [
  { batters: ['Arjun', 'Karthik', 'Vikram', 'Surya', 'Rahul', 'Naveen', 'Ashwin', 'Deepak', 'Mani', 'Ravi', 'Selvam'], bowlers: ['Mani', 'Ravi', 'Selvam', 'Ashwin', 'Deepak'] },
  { batters: ['Rohit', 'Ishan', 'Tilak', 'Sameer', 'Nikhil', 'Harsh', 'Kunal', 'Piyush', 'Jasprit', 'Akash', 'Mohit'], bowlers: ['Jasprit', 'Akash', 'Mohit', 'Piyush', 'Kunal'] },
];

export const newInnings = (game, innings, target = null) => ({
  game, innings, target,
  runs: 0, wickets: 0, legalBalls: 0,
  striker: 0, nonStriker: 1,
});

export const overs = (legalBalls) => `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
export const runRate = (runs, legalBalls) => (legalBalls ? Number(((runs * 6) / legalBalls).toFixed(2)) : 0);

export const inningsOver = (s) =>
  s.legalBalls >= 120 || s.wickets >= 10 || (s.target !== null && s.runs >= s.target);

// What happens on one delivery. random is a function returning 0..1.
export function randomOutcome(random = Math.random) {
  const r = random();
  if (r < 0.04) return { runs: 0, extras: 1, extraType: 'wide', wicket: false };
  if (r < 0.06) return { runs: random() < 0.5 ? 0 : 4, extras: 1, extraType: 'noball', wicket: false };
  if (r < 0.11) return { runs: 0, extras: 0, extraType: null, wicket: true };
  const runs = [0, 0, 0, 1, 1, 1, 1, 2, 4, 6][Math.floor(random() * 10)];
  return { runs, extras: 0, extraType: null, wicket: false };
}

// Takes the current state and an outcome, returns the ball and the next state.
export function applyBall(state, outcome) {
  let s = state;
  if (inningsOver(s)) {
    s = s.innings === 1 ? newInnings(s.game, 2, s.runs + 1) : newInnings(s.game + 1, 1);
  }
  const next = { ...s };
  const batting = TEAMS[s.innings - 1];
  const bowling = TEAMS[2 - s.innings];
  const overIndex = Math.floor(s.legalBalls / 6);
  const legal = outcome.extraType === null;

  const ball = {
    ...outcome,
    game: s.game,
    innings: s.innings,
    over: overIndex + 1,
    ball: (s.legalBalls % 6) + 1, // a wide or no-ball is bowled again with the same number
    batter: batting.batters[s.striker],
    bowler: bowling.bowlers[overIndex % bowling.bowlers.length],
  };

  next.runs += outcome.runs + outcome.extras;
  if (legal) next.legalBalls += 1;
  if (outcome.wicket) {
    next.wickets += 1;
    next.striker = Math.min(next.wickets + 1, 10);
  } else if (outcome.runs % 2 === 1) {
    [next.striker, next.nonStriker] = [next.nonStriker, next.striker];
  }
  if (legal && next.legalBalls % 6 === 0) {
    [next.striker, next.nonStriker] = [next.nonStriker, next.striker];
  }
  return { ball, state: next };
}

// ---- Predictions ----
export const BUCKETS = ['0-5', '6-10', '11+'];
export const bucketFor = (runs) => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+');

// 10 for the right bucket, 3 for the one beside it, otherwise 0.
export function pointsFor(predicted, runs) {
  const distance = Math.abs(BUCKETS.indexOf(predicted) - BUCKETS.indexOf(bucketFor(runs)));
  return distance === 0 ? 10 : distance === 1 ? 3 : 0;
}

// Can fans still predict this over? last = the latest ball's place in the match.
// Returns the game number to save it under, or null if it is locked.
export function openGame(last, innings, over) {
  let { game, innings: current, over: started, finished } = last;
  if (finished) {
    // The innings is over, so the next one has not started yet.
    if (current === 1) current = 2;
    else { game += 1; current = 1; }
    started = 0;
  }
  const open = innings > current || (innings === current && over > started);
  return open ? game : null;
}
