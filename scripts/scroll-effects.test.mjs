import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../assets/neko.js', import.meta.url), 'utf8');

function page({ width = 390, height = 800, coarse = true, reduced = false } = {}) {
  const state = { width, height, coarse, reduced, reads: 0 };
  const callbacks = new Map();
  const events = new Map();
  let nextFrame = 1;
  let resized;
  const view = { scrollY: 0, innerHeight: height };
  function element(top = 0, boxHeight = 100) {
    const writes = [];
    const handlers = new Map();
    const properties = {};
    const style = new Proxy({ setProperty(name, value) { properties[name] = value; writes.push([name, value]); } }, {
      set(target, name, value) { target[name] = value; writes.push([name, value]); return true; }
    });
    const classes = new Set();
    return { top, boxHeight, style, writes, properties, children: [], handlers, textContent: '',
      classList: { toggle(name, active) { if (active) classes.add(name); else classes.delete(name); }, contains(name) { return classes.has(name); } },
      getBoundingClientRect() { state.reads++; return { top: this.top - view.scrollY, height: this.boxHeight }; },
      setAttribute() {}, addEventListener(name, callback) { handlers.set(name, callback); },
      append(child) { this.children.push(child); }
    };
  }
  const elements = {
    '.nk-hero': element(0, 1800), '.nk-hero-frame': element(0, 800),
    '.nk-hero-visual': element(), '.nk-hero-visual img': element(),
    '.nk-hero-copy': element(), '.nk-hero-stats': element(),
    '.nk-announcement': element(), '.site-header': element(),
    '.nk-approach': element(3200, 3200), '.nk-approach-stage': element(3200, 800),
    '.nk-process': element(7200, 2400), '.nk-process-stage': element(7200, 800),
    '[data-word-reveal]': element(2500, 200)
  };
  elements['[data-word-reveal]'].textContent = 'Na terapia você pode conversar sobre sua vida';
  const lists = new Map(['[data-approach-tab]', '[data-approach-image]', '.nk-tab-panels [role="tabpanel"]', '[data-process-tab]', '[data-process-panel]'].map(selector => [selector, [element(), element(), element()]]));
  const root = element();
  Object.defineProperty(root, 'clientWidth', { get: () => state.width });
  const media = new Map();
  view.matchMedia = query => {
    if (!media.has(query)) media.set(query, {
      get matches() { return query.includes('reduced-motion') ? state.reduced : query.includes('max-width') ? state.width <= 760 : state.coarse; },
      addEventListener(name, callback) { this.change = callback; }
    });
    return media.get(query);
  };
  view.addEventListener = (name, callback) => events.set(name, callback);
  view.scrollTo = ({ top }) => { view.scrollY = top; events.get('scroll')?.(); };
  const requestAnimationFrame = callback => { const id = nextFrame++; callbacks.set(id, callback); return id; };
  const document = { documentElement: root, body: element(), querySelector: selector => elements[selector] ?? null, querySelectorAll: selector => lists.get(selector) ?? [], createElement: () => element(), createTextNode: text => ({ textContent: text }) };
  class ResizeObserver { constructor(callback) { resized = callback; } observe() {} }
  view.ResizeObserver = ResizeObserver;
  vm.runInNewContext(source, { window: view, document, requestAnimationFrame, ResizeObserver });
  const flush = () => { const queued = [...callbacks.values()]; callbacks.clear(); queued.forEach(callback => callback()); };
  const scroll = top => { view.scrollY = top; events.get('scroll')(); };
  return { state, view, elements, root, events, media, flush, scroll, queued: () => callbacks.size, resizeObserver: () => resized() };
}

test('mobile scrolling coalesces frames and does not remeasure layout or animate blur', () => {
  const fixture = page();
  const initialReads = fixture.state.reads;
  const orbitWrites = fixture.elements['.nk-process'].writes.length;
  fixture.scroll(100); fixture.scroll(300); fixture.scroll(500);
  assert.equal(fixture.queued(), 1);
  fixture.flush();
  assert.equal(fixture.state.reads, initialReads, 'ordinary scroll must not request layout measurements');
  assert.equal(fixture.elements['.nk-hero-visual'].style.clipPath, 'inset(9.00px round 19.00px)');
  assert.equal(fixture.elements['.nk-hero-visual img'].properties['--hero-blur'], undefined);
  assert.equal(fixture.elements['.nk-process'].writes.length, orbitWrites, 'off-screen orbit must not repaint while the hero scrolls');
  fixture.scroll(3000); fixture.flush();
  const finalHeroWrites = fixture.elements['.nk-hero-visual'].writes.length;
  assert.equal(fixture.elements['.nk-hero'].classList.contains('is-in-view'), false);
  fixture.scroll(3400); fixture.flush(); fixture.scroll(4000); fixture.flush();
  assert.equal(fixture.elements['.nk-hero-visual'].writes.length, finalHeroWrites, 'completed hero must not keep updating off-screen');
  assert.equal(fixture.state.reads, initialReads);
});

test('mobile browser-bar resizing keeps progress stable; real layout changes invalidate the cache', () => {
  const fixture = page();
  fixture.scroll(500); fixture.flush();
  const initialReads = fixture.state.reads;
  const clip = fixture.elements['.nk-hero-visual'].style.clipPath;
  fixture.view.innerHeight = 950;
  fixture.events.get('resize')(); fixture.flush();
  assert.equal(fixture.state.reads, initialReads);
  assert.equal(fixture.elements['.nk-hero-visual'].style.clipPath, clip);
  fixture.state.width = 430;
  fixture.events.get('resize')(); fixture.flush();
  assert.ok(fixture.state.reads > initialReads, 'a width change must remeasure the page');
  const widthReads = fixture.state.reads;
  fixture.elements['.nk-hero'].boxHeight = 2000;
  fixture.resizeObserver(); fixture.flush();
  assert.ok(fixture.state.reads > widthReads, 'changed section sizes must refresh cached positions');
  assert.equal(fixture.elements['.nk-hero-visual'].style.clipPath, 'inset(7.51px round 15.85px)');
});

test('desktop retains its blur while reduced motion disables the hero transition', () => {
  const desktop = page({ width: 1280, coarse: false });
  desktop.scroll(500); desktop.flush();
  assert.equal(desktop.elements['.nk-hero-visual'].style.clipPath, 'inset(20.00px round 32.50px)');
  assert.equal(desktop.elements['.nk-hero-visual img'].properties['--hero-blur'], '4.00px');
  desktop.state.reduced = true;
  desktop.media.get('(prefers-reduced-motion: reduce)').change(); desktop.flush();
  assert.equal(desktop.elements['.nk-hero-visual'].style.clipPath, 'inset(0.00px round 0.00px)');
  assert.equal(desktop.elements['.nk-hero'].classList.contains('is-in-view'), false);
});
