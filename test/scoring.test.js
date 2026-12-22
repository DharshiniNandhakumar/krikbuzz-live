import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBall, newInnings, overs, runRate, pointsFor, openGame } from '../src/scoring.js';

const dot = { runs: 0, extras: 0, extraType: null, wicket: false };
const wide = { runs: 0, extras: 1, extraType: 'wide', wicket: false };

test('a wide adds a run but is not a legal ball', () => {
  const { state } = applyBall(newInnings(1, 1), wide);
  assert.equal(state.runs, 1);
  assert.equal(state.legalBalls, 0);
});

test('six legal balls make one over', () => {
  let s = newInnings(1, 1);
  for (let i = 0; i < 6; i++) s = applyBall(s, dot).state;
  assert.equal(overs(s.legalBalls), '1.0');
  assert.equal(applyBall(s, dot).ball.over, 2);
});

test('run rate is runs per six legal balls', () => {
  assert.equal(runRate(12, 9), 8);
  assert.equal(runRate(0, 0), 0);
});

test('second innings starts after ten wickets, then a new game', () => {
  let s = newInnings(1, 1);
  for (let i = 0; i < 10; i++) s = applyBall(s, { ...dot, wicket: true }).state;
  const second = applyBall(s, dot);
  assert.equal(second.ball.innings, 2);
  assert.equal(second.state.target, 1);
  const third = applyBall(applyBall(s, { ...dot, runs: 1 }).state, dot);
  assert.equal(third.ball.game, 2);
});

test('10 for the right bucket, 3 for the one beside it', () => {
  assert.equal(pointsFor('6-10', 8), 10);
  assert.equal(pointsFor('0-5', 8), 3);
  assert.equal(pointsFor('0-5', 14), 0);
});

test('an over locks once it starts', () => {
  const last = { game: 1, innings: 1, over: 3, finished: false };
  assert.equal(openGame(last, 1, 3), null);
  assert.equal(openGame(last, 1, 4), 1);
  assert.equal(openGame({ ...last, innings: 2, finished: true }, 1, 1), 2);
});
