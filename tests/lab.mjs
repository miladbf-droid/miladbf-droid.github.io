import assert from 'node:assert/strict'
import { simulate, duration } from '../src/lib/reservoir.ts'

export async function verifyLab(page, url) {
  await page.goto(url + 'lab/#pareto')
  const chart = page.locator('#lab-chart')
  const primary = page.locator('#storage-time')
  const picker = page.locator('#trade-setting')
  const select = async (hours) => picker.selectOption(String(hours))
  const displayed = id => page.locator('#' + id).textContent()
  await page.locator('#lab-chart[data-ready="worker"]').waitFor()
  assert.equal(await chart.locator('[data-hour]').count(), 24)
  assert.equal(await page.locator('#trade-table tbody tr').count(), 24)
  assert.equal(await page.locator('.lab-disclaimer').first().textContent(), 'Illustrative, not research findings')
  const expected = Array.from({length:24}, (_, i) => {
    const run = simulate(i+1)
    return { peak: run.peakFlow, delay: run.lagMinutes, max: Math.max(...run.steps.map(s=>s.storage)) }
  })
  // For this pulse each successive run reduces peak flow and stores more.
  assert.ok(expected.every((r,i)=>!i || (r.max>expected[i-1].max && r.peak<expected[i-1].peak)))
  assert.equal((await chart.locator('#lab-front').getAttribute('points')).split(' ').length,24)
  const check = async (h) => {
    const r = expected[h-1]
    assert.equal(await displayed('trade-volume'), Math.round(r.max).toLocaleString('en-US') + ' m³')
    assert.equal(await displayed('trade-delay'), duration(r.delay))
    assert.equal(await displayed('trade-peak'), r.peak.toFixed(1) + ' m³/s')
    assert.equal(await displayed('peak-a'), await displayed('trade-peak'))
    assert.equal(await picker.inputValue(),String(h))
    assert.equal(await primary.inputValue(),String(h))
    assert.equal(await chart.locator('.trade-point.selected').getAttribute('data-hour'),String(h))
    assert.equal(await page.locator('#trade-table [aria-pressed=true]').getAttribute('data-load'),String(h))
  }
  await check(6)
  const first = await page.locator('#outflow-a').getAttribute('d')
  const dot = chart.locator('[data-hour="1"]')
  if (await page.evaluate(()=>navigator.maxTouchPoints>0)) await dot.tap()
  else await dot.click()
  await check(1)
  assert.notEqual(await page.locator('#outflow-a').getAttribute('d'),first)
  await select(24)
  await check(24)
  await primary.press('ArrowLeft')
  await check(23)
  await page.locator('#compare-flow').check()
  assert.equal(await chart.locator('#second-mark').getAttribute('visibility'),'visible')
  await page.locator('#second-time').press('Home')
  assert.equal(Number(await chart.locator('#second-mark').getAttribute('x')) + 10,
    Number(await dot.getAttribute('cx')))
  await page.locator('#run-comparison').click()
  await page.locator('#trade-status').getByText(/24 of 24/).waitFor()
  if (await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    assert.equal(await chart.locator('#lab-front').evaluate(el=>el.getAnimations().length),0)
  }
  await page.locator('#trade-table summary').click()
  await page.locator('#trade-table [data-load="12"]').press('Enter')
  await check(12)
  assert.equal(await page.locator('#second-time').inputValue(),'1')
  await page.locator('#trade-table tr[data-setting="7"] td').first().click()
  await check(7)
  await page.locator('#trade-table summary').click()
  assert.match(await page.locator('#view-pulse').getAttribute('href'),/storage=7#watershed$/)
  await page.locator('.trade-values a[href="#experiment"]').click()
  assert.ok(page.url().endsWith('/lab/#experiment'))
  await page.locator('#reset-flow').click()
  await check(6)
  assert.equal(await chart.locator('#second-mark').getAttribute('visibility'),'hidden')
}
