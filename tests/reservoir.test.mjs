import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DT, STEPS, simulate } from '../src/lib/reservoir.ts';

function close(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
}

test('the pulse is sampled at 15-minute midpoints with the first tied peak retained', () => {
  const { hours, steps, inflowPeak } = simulate();
  assert.equal(hours, 6);
  assert.equal(DT, 900);
  assert.equal(STEPS, 384);
  assert.equal(steps.length, STEPS);
  assert.equal(inflowPeak, 47);
  close(steps[0].inflow, 100 / 96);
  close(steps[47].inflow, 100 * 95 / 96);
  assert.equal(steps[47].inflow, steps[48].inflow);
  assert.equal(steps[0].inflow, steps[95].inflow);
  assert.ok(steps.slice(96).every(step => step.inflow === 0));
});

test('volume balance includes the final stored volume at every slider setting', () => {
  for (let hours = 1; hours <= 24; hours++) {
    const { steps } = simulate(hours);
    let inputVolume = 0;
    let outputVolume = 0;
    for (const { inflow, outflow, storage } of steps) {
      assert.ok(storage >= -1e-9 && outflow >= -1e-9);
      inputVolume += inflow * DT;
      outputVolume += outflow * DT;
      close(inputVolume - outputVolume, storage, 1e-6);
    }
    close(inputVolume, 4_320_000, 1e-6);
    // After hour 24 no more water enters. Check the analytical decay over 72 hours.
    close(steps.at(-1).storage, steps[95].storage * Math.exp(-72 / hours), 1e-6);
    close(outputVolume + steps.at(-1).storage, inputVolume, 1e-6);
  }
});

test('peaks share the inflow grid at the minimum, default and maximum settings', () => {
  for (const [hours, flow, lag, percent] of [
    [1, 94.13421752, 45, '4.9'],
    [6, 68.82587799, 225, '30.4'],
    [24, 33.63661450, 480, '66.0'],
  ]) {
    const run = simulate(hours);
    close(run.peakFlow, flow);
    assert.equal(run.reduction.toFixed(1), percent);
    assert.equal(run.lagMinutes, lag);
    assert.equal(run.peakFlow, Math.max(...run.steps.map(s => s.outflow)));
    assert.equal(run.peakFlow, run.steps[run.outflowPeak].outflow);
  }
});

test('rejects invalid time constants', () => {
  for (const hours of [-1, 0, 25, NaN, Infinity]) {
    assert.throws(() => simulate(hours), RangeError);
  }
});
