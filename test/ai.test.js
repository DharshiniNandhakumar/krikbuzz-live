import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ??= 'postgresql://unused:unused@localhost:1/unused';
process.env.JWT_SECRET ??= 'test';
const { commentaryFor, usable } = await import('../src/commentary.js');
const { rateLimiter } = await import('../src/limit.js');
const { hasBadWord } = await import('../src/moderation.js');
const { quickIntent } = await import('../src/ask.js');

test('commentary uses the names from the ball', () => {
  const line = commentaryFor({ batter: 'Arjun', bowler: 'Ravi', runs: 4, wicket: false, extraType: null });
  assert.match(line, /Arjun/);
  assert.match(line, /Ravi/);
});

test('AI lines with numbers or unknown blanks are rejected', () => {
  assert.equal(usable('{batter} has 50 now'), false);
  assert.equal(usable('{team} are flying'), false);
  assert.equal(usable('{batter} is flying'), true);
});

test('sixth chat message inside 10 seconds is refused', () => {
  const allow = rateLimiter(5, 10000);
  for (let i = 0; i < 5; i++) assert.equal(allow('u', 1000), true);
  assert.equal(allow('u', 1000), false);
  assert.equal(allow('u', 11001), true);
});

test('abuse is caught without the AI', () => {
  assert.equal(hasBadWord('you idiot'), true);
  assert.equal(hasBadWord('great shot'), false);
});

test('questions about the future are refused', () => {
  assert.equal(quickIntent('Who will win?').intent, 'unknown');
  assert.equal(quickIntent('who is the top scorer?').intent, 'top_scorer');
});
