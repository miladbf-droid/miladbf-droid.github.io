import { dragEnable, select, zoom, zoomIdentity, type ZoomTransform } from 'd3';
import { arrange, labelPositions, labelText, network, type Point, type Edge } from './network';
import { defaultNode, link, publicationLine } from '../data/works';
import { href } from '../lib/urls';
import { onPage, queryHistory } from '../lib/navigation';

onPage('#interactive-map', (root, signal) => {
  const writeHistory = queryHistory(signal, restore);
  const get = <T extends Element = HTMLElement>(id:string) => root.querySelector<T>('#' + id)!;
  const form = root.querySelector('form')!;
  const query = get<HTMLInputElement>('map-query');
  const type = get<HTMLSelectElement>('map-type');
  const topic = get<HTMLSelectElement>('map-topic');
  const picker = get<HTMLSelectElement>('map-picker');
  const detail = get('map-detail');
  const svg = get<SVGSVGElement>('graph');
  const plot = select(svg);
  const plus = get<HTMLButtonElement>('zoom-in');
  const minus = get<HTMLButtonElement>('zoom-out');
  const fit = get<HTMLButtonElement>('zoom-fit');
  let selected = defaultNode;
  let data = network('', '', '');
  let transform:ZoomTransform = zoomIdentity;
  let width = 0, height = 0;
  let typing = false;
  let panning = false;

  // The graph uses CSS-pixel coordinates at each breakpoint. Zoom changes the
  // space between points more than their symbol size, keeping labels legible.
  function drawLabels() {
    const ratio = Math.sqrt(transform.k);
    const labels = labelPositions(data.points, selected, width, height, ratio);
    plot.selectAll<SVGGElement,Point>('[data-node]')
      .attr('transform', p => `translate(${p.x},${p.y}) scale(${1/ratio})`);
    plot.selectAll<SVGTextElement,Point>('.map-name')
      .attr('x', p => (labels.get(p.id)?.x ?? 0) * ratio)
      .attr('y', p => (labels.get(p.id)?.y ?? 0) * ratio)
      .attr('visibility', p => labels.has(p.id) ? 'visible' : 'hidden');
  }
  const camera = zoom<SVGSVGElement, unknown>()
    .scaleExtent([1,4])
    .filter(event => {
      if (event.type === 'wheel') return event.ctrlKey || event.metaKey;
      if (event.type === 'touchstart') return event.touches.length > 1 || transform.k > 1;
      return !event.button;
    })
    .on('start.pan', event => { panning = event.sourceEvent?.type === 'mousedown'; })
    .on('end.pan', () => { panning = false; })
    .on('zoom', event => {
      transform = event.transform;
      svg.style.touchAction = transform.k > 1 ? 'none' : 'pan-y';
      plot.select('.map-pan').attr('transform', transform.toString());
      fit.textContent = Math.round(transform.k*100) + '%';
      fit.setAttribute('aria-label',fit.textContent + ' · Fit graph to view');
      plus.disabled = transform.k >= 4;
      minus.disabled = transform.k <= 1;
      drawLabels();
    });
  plot.call(camera).on('dblclick.zoom', null);
  plus.addEventListener('click', () => plot.call(camera.scaleBy,1.4), { signal });
  minus.addEventListener('click', () => plot.call(camera.scaleBy,1/1.4), { signal });
  fit.addEventListener('click', () => plot.call(camera.transform,zoomIdentity), { signal });

  function keepVisible(point:Point) {
    const [x,y] = transform.apply([point.x, point.y]);
    if (x < 22 || y < 22 || x > width-22 || y > height-22) {
      plot.call(camera.translateTo,point.x,point.y);
    }
  }

  function paint() {
    width = svg.clientWidth;
    height = svg.clientHeight;
    if (!width || !height) return;
    arrange(data,width,height);
    camera.translateExtent([[-width*.2,-height*.2],[width*1.2,height*1.2]]);
    plot.select('#map-lines').selectAll('line').data(data.edges).join('line')
      .attr('class','map-edge').attr('aria-hidden','true')
      .attr('x1', e=>e.source.x).attr('y1', e=>e.source.y)
      .attr('x2', e=>e.target.x).attr('y2', e=>e.target.y);
    const layer = plot.select('#map-points');
    layer.selectAll('*').remove();
    const groups = layer.selectAll('g').data(data.points).join('g')
      .attr('data-node', p=>p.id).attr('role','button').attr('tabindex',0)
      .attr('aria-controls','map-detail')
      .attr('aria-label', p=>[p.work?.type ?? p.kind,p.number,
        labelText(p,width) === p.name ? '' : labelText(p,width),p.name].filter(Boolean).join(' '))
      .on('click', (e,p) => { if (!e.defaultPrevented) pick(p.id); })
      .on('focus', (_,p) => keepVisible(p))
      .on('keydown', (e,p) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick(p.id);
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const step = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1;
          const index = (data.points.indexOf(p) + step + data.points.length) % data.points.length;
          svg.querySelectorAll<SVGGElement>('[data-node]')[index].focus({preventScroll:true});
        }
      });
    groups.append('title').text(p=>p.name);
    groups.append('circle').attr('r',19).attr('class','ring');
    groups.filter(p=>p.kind==='Topic').append('path').attr('class','diamond').attr('d','M0 -14L14 0 0 14 -14 0Z');
    groups.filter(p=>p.kind==='Method').append('rect').attr('class','square')
      .attr('x',-8).attr('y',-8).attr('width',16).attr('height',16);
    const works = groups.filter(p=>p.kind==='Work');
    works.append('circle').attr('class','round').attr('r',14.5);
    works.append('text').attr('class','map-number').text(p=>p.number!);
    groups.filter(p=>!p.work).append('text')
      .attr('class',p=>'map-name map-'+p.kind.toLowerCase()).text(p=>labelText(p,width));
    groups.append('circle').attr('r',20).attr('fill','transparent');
    plot.call(camera.transform,zoomIdentity);
    highlight();
  }

  function highlight() {
    plot.selectAll<SVGGElement,Point>('[data-node]').attr('aria-pressed',p=>String(p.id===selected));
    plot.selectAll<SVGLineElement,Edge>('.map-edge')
      .classed('connected', e=>e.source.id===selected || e.target.id===selected);
    drawLabels();
  }

  function showDetails(point:Point) {
    const work = point.work;
    const related = data.edges.flatMap(e => e.source === point ? [e.target] : e.target === point ? [e.source] : []);
    get('map-kind').textContent = work
      ? [point.number,work.type,work.year].filter(Boolean).join(' / ') : point.kind;
    get('map-title').textContent = point.name;
    get('map-description').textContent = work ? work.title + '. ' + publicationLine(work) + '.' : point.description;
    const actions = get('map-actions');
    actions.replaceChildren();
    function action(url:string,text:string) {
      const a = document.createElement('a');
      a.href = url;
      a.textContent = text;
      actions.append(a);
    }
    if (work) {
      action(href('publications/#'+work.id), 'View record →');
      const url = link(work);
      if (url) action(url,work.doi ? 'DOI ↗' : 'Session ↗');
    }
    get('connections-label').textContent = work ? 'Connected topics and methods' : 'Connected works (' + related.length + ')';
    const list = get('connections');
    list.replaceChildren();
    for (const other of related) {
      const button = document.createElement('button');
      button.dataset.related = other.id;
      const code = document.createElement('span');
      code.className='code';
      code.textContent=other.number ?? other.kind;
      button.append(code, document.createTextNode(other.name));
      list.append(button);
    }
    picker.value=selected;
    keepVisible(point);
    highlight();
  }

  function save(replace=false) {
    const url = new URL(location.href);
    for (const field of [query,type,topic]) {
      if (field.value) url.searchParams.set(field.name,field.value);
      else url.searchParams.delete(field.name);
    }
    if (selected && (selected!==defaultNode || query.value || type.value || topic.value)) url.searchParams.set('node',selected);
    else url.searchParams.delete('node');
    url.hash = '';
    writeHistory(url,replace);
  }

  function pick(id:string) {
    const point = data.points.find(p=>p.id===id);
    if (!point) return;
    selected = point.id;
    showDetails(point);
    save();
  }

  function render(wanted?:string) {
    data=network(query.value, type.value, topic.value);
    const n=data.papers.length;
    const candidate = wanted || (query.value || type.value ? data.papers[0]?.id : topic.value || defaultNode);
    const point=data.points.find(p=>p.id===candidate) ?? data.papers[0];
    selected=point?.id ?? '';
    get('map-count').textContent=n + (n===1 ? ' work' : ' works');
    get('map-empty').hidden=!!point;
    detail.hidden=!point;
    get('map-help').hidden=!point;
    root.querySelector<HTMLElement>('.map-strip')!.hidden=!point;
    picker.replaceChildren();
    for (const kind of ['Work','Topic','Method']) {
      const items=data.points.filter(p=>p.kind===kind);
      if (!items.length) continue;
      const group=document.createElement('optgroup');
      group.label=kind+'s';
      for (const p of items) group.append(new Option((p.number ? p.number+' · ' : '')+p.name,p.id));
      picker.append(group);
    }
    paint();
    if (point) showDetails(point);
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    query.value=params.get('q') ?? '';
    for (const field of [topic,type]) {
      field.value=params.get(field.name) ?? '';
      if (field.selectedIndex<0) field.selectedIndex=0;
    }
    typing=false;
    render(params.get('node') ?? undefined);
  }
  get('connections').addEventListener('click', event => {
    const id = (event.target as Element).closest<HTMLElement>('[data-related]')?.dataset.related;
    if (!id) return;
    pick(id);
    detail.focus({preventScroll:true});
    detail.scrollIntoView({block:'nearest'});
  }, { signal });
  picker.addEventListener('change', () => pick(picker.value), { signal });
  query.addEventListener('input', () => {render();save(typing);typing=true}, { signal });
  query.addEventListener('blur', () => {typing=false}, { signal });
  for (const field of [type,topic]) field.addEventListener('change', () => {render();save()}, { signal });
  form.addEventListener('submit', e => {e.preventDefault();picker.focus()}, { signal });
  form.addEventListener('reset', e => {
    e.preventDefault();
    query.value=type.value=topic.value='';
    render();
    save();
    query.focus();
  }, { signal });
  get('map-clear').addEventListener('click', () => form.reset(), { signal });
  root.hidden=false;
  restore();
  document.querySelector<HTMLDetailsElement>('#map-index')!.open=false;
  const resize = new ResizeObserver(()=>{
    if (!signal.aborted && (width!==svg.clientWidth || height!==svg.clientHeight)) paint();
  });
  resize.observe(svg);
  signal.addEventListener('abort', () => {
    resize.disconnect();
    // D3 temporarily owns window-level listeners during a mouse drag.
    if (panning) {
      select(window).on('mousemove.zoom mouseup.zoom', null);
      dragEnable(window);
    }
    camera.on('start.pan zoom end.pan', null);
    plot.on('.zoom', null).interrupt();
    plot.selectAll('[data-node]').on('click focus keydown', null);
  }, { once: true });
});
