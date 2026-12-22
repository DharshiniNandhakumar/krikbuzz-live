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
