import test from 'node:test';
import assert from 'node:assert/strict';
import { cycleSeconds, sunlight } from '../src/scenes/daylight.ts';

test('a complete cycle has night, two warm horizons and a bright noon', () => {
  const at = fraction => sunlight(fraction * cycleSeconds);
  const dawn = at(1/12), day = at(1/3), sunset = at(7/12), midnight = at(5/6);
  assert.ok(dawn.warm > .8 && sunset.warm > .8);
  assert.ok(dawn.x < sunset.x);
  assert.equal(day.day, 1);
  assert.equal(day.warm, 0);
  assert.equal(midnight.day, 0);
  assert.equal(midnight.warm, 0);
  assert.ok(midnight.y < 0 && day.y > 0);
});

test('lighting repeats without a jump or dependence on the frame rate', () => {
  let last = sunlight(0);
  for (let frame = 1; frame <= cycleSeconds * 60; frame++) {
    const light = sunlight(frame/60), next = sunlight(frame/60 + cycleSeconds);
    assert.ok(light.day >= 0 && light.day <= 1 && light.warm >= 0 && light.warm <= 1);
    for (const k of Object.keys(light)) {
      assert.ok(Math.abs(light[k]-last[k]) < .01);
      assert.ok(Math.abs(light[k]-next[k]) < 1e-10);
    }
    last = light;
  }
});
