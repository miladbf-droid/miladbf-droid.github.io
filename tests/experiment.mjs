import assert from 'node:assert/strict';

export async function verifyExperiment(page, base) {
  await page.goto(base + 'research/reservoir-releases/#experiment');
  const lab = page.locator('#experiment');
  const primary = lab.locator('#storage-time');
  const secondary = lab.locator('#second-time');
  const compare = lab.locator('#compare-flow');
  const inspect = lab.locator('#inspect-flow');
  const plot = lab.locator('.plot');
  const text = id => lab.locator('#' + id).innerText();
  const initial = async () => {
    assert.equal(await primary.inputValue(), '6');
    assert.equal(await compare.isChecked(), false);
    assert.ok(await secondary.isHidden());
    assert.ok(await lab.locator('#outflow-b').isHidden());
    assert.equal(await text('peak-a'), '68.8 m³/s');
    assert.match(await text('change-a'), /30\.4% lower and 3 h 45 min later/);
    assert.equal(await text('flow-time'), '15:30–15:45');
    assert.equal(await text('sample-a'), '68.8');
  };

  await primary.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await lab.getByText('Illustrative simulation using synthetic inflow', { exact: true }).waitFor();
  await lab.getByText('Flow (m³/s)', { exact: true }).waitFor();
  await lab.getByText('Elapsed time (hours)', { exact: true }).waitFor();
  await initial();
  const before = await plot.boundingBox();
  await primary.press('Home');
  assert.equal(await text('peak-a'), '94.1 m³/s');
  assert.match(await text('change-a'), /4\.9% lower and 45 min later/);
  await primary.press('End');
  assert.equal(await text('peak-a'), '33.6 m³/s');
  assert.match(await text('change-a'), /66\.0% lower and 8 h later/);

  await compare.check();
  assert.equal(await secondary.inputValue(), '12');
  assert.equal(await text('peak-b'), '51.0 m³/s');
  await secondary.press('Home');
  assert.equal(await text('peak-b'), '94.1 m³/s');
  assert.equal(await text('peak-a'), '33.6 m³/s');
  assert.ok(await lab.locator('#outflow-b').isVisible());
  const after = await plot.boundingBox();
  assert.equal(after.width, before.width);
  assert.equal(after.height, before.height);
  assert.equal(await plot.locator('svg').getAttribute('viewBox'), '0 0 768 100');

  await inspect.press('Home');
  assert.equal(await text('flow-time'), '0:00–0:15');
  await inspect.press('ArrowRight');
  assert.equal(await text('flow-time'), '0:15–0:30');
  await inspect.press('End');
  assert.equal(await text('flow-time'), '95:45–96:00');
  assert.equal(await text('sample-in'), '0.0');
  assert.equal(await text('sample-a'), '1.5');
  assert.equal(await text('sample-b'), '0.0');
  assert.match(await inspect.getAttribute('aria-valuetext'), /second outflow 0\.0 cubic metres per second/);

  // Allow for rounding a chart position to a whole CSS pixel on small screens.
  const position = { x: after.width / 2, y: after.height / 2 };
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await inspect.tap({ position });
  else await inspect.click({ position });
  assert.ok(Math.abs(Number(await inspect.inputValue()) - 192) <= 3);
  await inspect.hover({ position: { x: after.width / 4, y: after.height / 2 } });
  assert.ok(Math.abs(Number(await inspect.inputValue()) - 96) <= 3);
  await lab.locator('summary').click();
  assert.match(await text('balance-a'), /4,186,806 m³ released, 133,194 m³ stored/);
  assert.ok(await lab.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await lab.locator('summary').click();
  await lab.locator('#reset-flow').click();
  await initial();
}
