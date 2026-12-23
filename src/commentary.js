// The free AI plan cannot be called for every ball. So the AI writes a set of lines
// every few hours, with blanks for the names, and we fill the blanks from the ball data.
// This is instant, never blocks the feed, and the AI cannot invent a number.
import { askLLM, parseJson } from './llm.js';

const fallback = {
  dot: ['{batter} cannot get {bowler} away. Dot ball.'],
  one: ['{batter} nudges {bowler} for a single.'],
  two: ['{batter} works it off {bowler} and they run two.'],
  four: ['FOUR! {batter} finds the rope off {bowler}.'],
  six: ['SIX! {batter} sends {bowler} into the crowd.'],
  wicket: ['OUT! {bowler} gets {batter}.'],
  wide: ['{bowler} sprays it wide to {batter}.'],
  noball: ['No-ball from {bowler} to {batter}.'],
};
let lines = fallback;

export const kindOf = (b) =>
  b.wicket ? 'wicket' : b.extraType ? b.extraType : ({ 0: 'dot', 1: 'one', 2: 'two', 4: 'four', 6: 'six' })[b.runs] ?? 'one';

// Words that would be wrong for each kind of ball.
const wrong = {
  dot: /\bout\b|boundary|rope|single|four|six|wicket|\bwide|no.?ball/i,
  one: /\bout\b|boundary|rope|four|six|wicket|\btwo\b|\bwide|no.?ball/i,
  two: /\bout\b|boundary|rope|single|four|six|wicket/i,
  four: /single|six|wicket|\bout\b|\btwo\b/i,
  six: /\bout\b|single|\bfour\b|wicket|\btwo\b/i,
  wicket: /single|boundary|four|six/i,
  wide: /\bout\b|single|boundary|four|six|wicket/i,
  noball: /\bout\b|single|boundary|four|six|wicket/i,
};

// Only accept lines that use our blanks, contain no numbers and match the kind of ball.
export const usable = (line, kind) =>
  typeof line === 'string' && line.length <= 140 && !/\d/.test(line) &&
  !/\{(?!batter\}|bowler\})/.test(line) && line.includes('{') && !wrong[kind]?.test(line);

export function commentaryFor(ball, random = Math.random) {
  const options = lines[kindOf(ball)];
  return options[Math.floor(random() * options.length)]
    .replaceAll('{batter}', ball.batter)
    .replaceAll('{bowler}', ball.bowler);
}

async function refresh() {
  const text = await askLLM(
    'openai/gpt-oss-20b',
    'You write cricket commentary. Reply with JSON only.',
    `For each key (${Object.keys(fallback).join(', ')}) give 4 different one-line comments. ` +
      'Use {batter} and {bowler} for names. No digits, no scores, no real player or team names. ' +
      'Format: {"dot":["..."],"one":["..."]}',
    3000,
    { json: true }
  );
  if (!text) return console.log('commentary: using backup lines');
  try {
    const made = parseJson(text);
    lines = Object.fromEntries(Object.entries(fallback).map(([kind, backup]) => {
      const good = (made[kind] ?? []).filter((line) => usable(line, kind));
      return [kind, good.length ? good : backup];
    }));
    console.log('commentary: new AI lines loaded');
  } catch (err) {
    console.log('commentary: using backup lines, bad reply:', err.message, text.slice(0, 200));
  }
}

export function startCommentary() {
  refresh();
  setInterval(refresh, 3 * 3600000);
}
