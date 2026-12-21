import { duration } from '../lib/reservoir'
import { compareSettings, front, peakText, volumeText, x, y, type Setting } from './comparison'

const html = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const input = (id: string) => html<HTMLInputElement>(id)

export function connectComparison(signal: AbortSignal) {
  const primary = input('storage-time')
  const secondary = input('second-time')
  const compare = input('compare-flow')
  const selector = html<HTMLSelectElement>('trade-setting')
  const chart = document.querySelector<SVGSVGElement>('#lab-chart')!
  const line = chart.querySelector<SVGPolylineElement>('#lab-front')!
  const ring = chart.querySelector('#trade-mark')!
  const square = chart.querySelector('#second-mark')!
  const points = [...chart.querySelectorAll<SVGCircleElement>('[data-hour]')]
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('#trade-table [data-load]')]
  const run = html<HTMLButtonElement>('run-comparison')
  const status = html('trade-status')
  let results: Setting[] = []
  let worker: Worker | undefined
  let animation: Animation | undefined
  let firstView = true
  let inView = false
  let repeat = false

  function sync() {
    if (signal.aborted || !results.length) return
    const selected = results[primary.valueAsNumber - 1]
    const second = results[secondary.valueAsNumber - 1]
    selector.value = primary.value
    const pulse = html<HTMLAnchorElement>('view-pulse')
    const url = new URL(pulse.href)
    url.searchParams.set('storage', primary.value)
    pulse.href = url.href
    html('trade-peak').textContent = peakText(selected)
    html('trade-volume').textContent = volumeText(selected)
    html('trade-delay').textContent = duration(selected.lagMinutes)
    ring.setAttribute('cx', String(x(selected.volume)))
    ring.setAttribute('cy', String(y(selected.peakFlow)))
    square.setAttribute('visibility', compare.checked ? 'visible' : 'hidden')
    square.setAttribute('x', String(x(second.volume) - 10))
    square.setAttribute('y', String(y(second.peakFlow) - 10))
    points.forEach(point => point.classList.toggle('selected', point.dataset.hour === primary.value))
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.load === primary.value)))
  }

  function load(hours: string) {
    // Use the same control as the hydrograph, preserving its optional second run.
    primary.value = hours
    primary.dispatchEvent(new Event('input', { bubbles: true }))
  }

  function drawFront() {
    if (signal.aborted || !results.length || !inView || (!firstView && !repeat)) return
    firstView = false
    animation?.cancel()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && line.animate) {
      animation = line.animate([
        {strokeDasharray:'1', strokeDashoffset:1},
        {strokeDasharray:'1', strokeDashoffset:0},
      ], { duration: 940, easing: 'ease-out' })
    }
    if (repeat) {
      const n = results.filter(s => s.efficient).length
      status.textContent = `Comparison complete. ${n} of ${results.length} settings lie on the front.`
      repeat = false
    }
  }

  function render(data: Setting[]) {
    if (signal.aborted) return
    results = data
    line.setAttribute('points', front(results))
    selector.disabled = false
    run.hidden = false
    run.disabled = false
    buttons.forEach(button => button.disabled = false)
    sync()
    drawFront()
    chart.dataset.ready = worker ? 'worker' : 'local'
  }

  function calculate() {
    if (worker) worker.postMessage('compare')
    else render(compareSettings())
  }

  function fallback() {
    if (signal.aborted) return
    worker?.terminate()
    worker = undefined
    // Preserve the interaction when a browser blocks worker scripts.
    calculate()
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    drawFront()
  }, { threshold: .1 })
  observer.observe(chart)
  primary.addEventListener('input', sync, { signal })
  secondary.addEventListener('input', sync, { signal })
  compare.addEventListener('change', () => queueMicrotask(sync), { signal })
  html('reset-flow').addEventListener('click', () => queueMicrotask(sync), { signal })
  selector.addEventListener('change', () => load(selector.value), { signal })
  html('trade-table').addEventListener('click', event => {
    const row = (event.target as Element).closest<HTMLElement>('tr[data-setting]')
    if (row) load(row.dataset.setting!)
  }, { signal })
  chart.addEventListener('click', e => {
    const matrix = chart.getScreenCTM()
    if (!matrix) return
    // Touch targets share a boundary where adjacent points are close together.
    let distance = 23, hours = ''
    for (const dot of points) {
      const point = new DOMPoint(dot.cx.baseVal.value, dot.cy.baseVal.value).matrixTransform(matrix)
      const delta = Math.hypot(point.x - e.clientX, point.y - e.clientY)
      if (delta < distance) { distance = delta; hours = dot.dataset.hour! }
    }
    if (hours) load(hours)
  }, { signal })
  run.addEventListener('click', () => {
    repeat = true
    run.disabled = true
    status.textContent = 'Comparing settings…'
    calculate()
  }, { signal })
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<Setting[]>) => render(e.data)
    worker.onerror = e => { e.preventDefault(); fallback() }
    calculate()
  } catch {
    fallback()
  }
  signal.addEventListener('abort', () => {
    if (worker) {
      worker.onmessage = worker.onerror = null
      worker.terminate()
    }
    animation?.cancel()
    observer.disconnect()
  }, { once: true })
}
