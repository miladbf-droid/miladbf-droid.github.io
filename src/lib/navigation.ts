/**
 * Astro evaluates each bundled module once. Mount its behavior again whenever
 * a new matching element arrives, and release the old DOM before a swap.
 */
export function onPage<T extends HTMLElement = HTMLElement>(
  selector: string,
  setup: (root: T, signal: AbortSignal) => void,
) {
  let mounted: T | null = null;
  let controller: AbortController | undefined;
  function unmount() {
    controller?.abort();
    controller = undefined;
    mounted = null;
  }
  function mount() {
    const root = document.querySelector<T>(selector);
    if (mounted === root) return;
    unmount();
    if (!root) return;
    mounted = root;
    controller = new AbortController();
    setup(root, controller.signal);
  }
  document.addEventListener('astro:before-swap', unmount);
  document.addEventListener('astro:after-swap', mount);
  document.addEventListener('astro:page-load', mount);
  window.addEventListener('pagehide', event => {
    if (!event.persisted) unmount();
  });
  mount();
}

/**
 * A query change belongs to the current interactive view. Keep the router's
 * position and index in every history entry so Back from another page can
 * return to this URL. Only traverse entries from this same view in place.
 */
export function queryHistory(signal: AbortSignal, restore: () => void) {
  const path = location.pathname;
  let group: string | undefined = history.state?.queryGroup;
  function revealFragment() {
    if (!signal.aborted && location.pathname === path && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
    }
  }
  document.addEventListener('portfolio:traverse', event => {
    if (location.pathname !== path || !group || (event as CustomEvent).detail.queryGroup !== group) return;
    // A local traversal must not trigger a second network request and DOM swap.
    event.preventDefault();
    restore();
    if(location.hash)revealFragment();
    else if(document.body.dataset.page==='home')window.scrollTo({top:0,behavior:'instant'});
  }, { signal, capture: true });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  }, { signal });
  function write(url: URL, replace = false) {
    if (url.href === location.href || signal.aborted || location.pathname !== path) return;
    group = history.state?.queryGroup ?? `${performance.timeOrigin}-${performance.now()}`;
    const state = { ...history.state, queryGroup: group, scrollX, scrollY };
    if (replace) {
      history.replaceState(state, '', url);
    } else {
      if (!history.state?.queryGroup) history.replaceState(state, '');
      history.pushState(state, '', url);
    }
  }
  // A global search result can point at a record hidden by the current query.
  // Restore its destination filters before the browser scrolls to the anchor.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const a = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href);
    if (url.origin !== location.origin || url.pathname !== path || !url.hash ||
        url.search === location.search) return;
    event.preventDefault();
    write(url);
    restore();
    queueMicrotask(revealFragment);
  }, { signal, capture: true });
  return write;
}
