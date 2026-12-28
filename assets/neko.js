(() => {
  const hero = document.querySelector('.nk-hero');
  const heroFrame = document.querySelector('.nk-hero-frame');
  const heroVisual = document.querySelector('.nk-hero-visual');
  const heroImage = document.querySelector('.nk-hero-visual img');
  const heroCopy = document.querySelector('.nk-hero-copy');
  const heroStats = document.querySelector('.nk-hero-stats');
  const announcement = document.querySelector('.nk-announcement');
  const header = document.querySelector('.site-header');
  const approach = document.querySelector('.nk-approach');
  const process = document.querySelector('.nk-process');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px)');
  const coarsePointer = window.matchMedia('(pointer: coarse)');
  const geometry = new Map();
  let viewport = { width: 0, height: 0 };
  const clamp = value => Math.max(0, Math.min(1, value));
  const approachTabs = [...document.querySelectorAll('[data-approach-tab]')];
  const approachImages = [...document.querySelectorAll('[data-approach-image]')];
  const approachPanels = [...document.querySelectorAll('.nk-tab-panels [role="tabpanel"]')];
  const processTabs = [...document.querySelectorAll('[data-process-tab]')];
  const processPanels = [...document.querySelectorAll('[data-process-panel]')];
  let activeApproach = -1;
  let activeProcess = -1;
  const selectApproach = index => {
    if (index === activeApproach) return;
    activeApproach = index;
    approachTabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    approachPanels.forEach((panel, i) => { panel.hidden = i !== index; });
    approachImages.forEach((img, i) => img.classList.toggle('is-active', i === index));
  };
  const selectProcess = index => {
    if (index === activeProcess) return;
    activeProcess = index;
    processTabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    processPanels.forEach((panel, i) => { panel.hidden = i !== index; });
  };
  const scrollToStage = (section, index) => {
    const bounds = geometry.get(section);
    if (!bounds || bounds.range <= 0 || reduced.matches) return;
    window.scrollTo({
      top: bounds.top + bounds.range * ((index + .25) / 3),
      behavior: 'smooth'
    });
  };
  approachTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      selectApproach(index);
      if (mobile.matches || reduced.matches) invalidateLayout();
      else scrollToStage(approach, index);
    });
    tab.addEventListener('keydown', event => {
      let next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % approachTabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + approachTabs.length) % approachTabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = approachTabs.length - 1;
      else return;
      event.preventDefault();
      approachTabs[next].focus();
      approachTabs[next].click();
    });
  });
  processTabs.forEach((tab, index) => tab.addEventListener('click', () => {
    selectProcess(index);
    scrollToStage(process, index);
    if (reduced.matches) invalidateLayout();
  }));
  selectApproach(0);
  selectProcess(0);

  const reveal = document.querySelector('[data-word-reveal]');
  const words = [];
  if (reveal) {
    const content = reveal.textContent.trim().split(/\s+/);
    reveal.textContent = '';
    content.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'nk-word';
      span.textContent = word;
      reveal.append(span);
      if (i < content.length - 1) reveal.append(document.createTextNode(' '));
      words.push(span);
    });
  }
  let frame = 0;
  let layoutDirty = true;
  let previousWord = -1;
  let previousHero = -1;
  let previousProcess = -1;
  let previousHeaderTop = -1;
  let overHero;
  let heroInView;

  // All layout reads happen together, only when sizes or content change.
  // A normal scroll frame uses cached document coordinates and writes styles.
  const measure = () => {
    const scrollY = window.scrollY;
    viewport = { width: document.documentElement.clientWidth, height: window.innerHeight };
    for (const [section, stage] of [
      [hero, heroFrame],
      [approach, document.querySelector('.nk-approach-stage')],
      [process, document.querySelector('.nk-process-stage')],
      [reveal, null]
    ]) {
      if (!section) continue;
      const rect = section.getBoundingClientRect();
      const stageHeight = stage ? stage.getBoundingClientRect().height : viewport.height;
      geometry.set(section, { top: rect.top + scrollY, height: rect.height, stageHeight, range: Math.max(1, rect.height - stageHeight) });
    }
    previousHero = -1;
    previousProcess = -1;
    layoutDirty = false;
  };
  const render = () => {
    frame = 0;
    if (layoutDirty) measure();
    const scrollY = Math.max(0, window.scrollY);
    const headerTop = Math.max(24, (announcement ? 80 : 24) - scrollY);
    if (headerTop !== previousHeaderTop) {
      document.documentElement.style.setProperty('--nk-header-top', headerTop + 'px');
      previousHeaderTop = headerTop;
    }
    const heroBounds = geometry.get(hero);
    if (heroBounds) {
      const nextOverHero = heroBounds.top + heroBounds.height - scrollY > 100;
      if (nextOverHero !== overHero) {
        header?.classList.toggle('is-over-hero', nextOverHero);
        overHero = nextOverHero;
      }
      const visible = scrollY + viewport.height > heroBounds.top && scrollY < heroBounds.top + heroBounds.height;
      if (visible !== heroInView) {
        hero.classList.toggle('is-in-view', visible && !reduced.matches);
        heroInView = visible;
      }
      const progress = reduced.matches ? 0 : Math.round(clamp((scrollY - heroBounds.top) / heroBounds.range) * 1000) / 1000;
      if (progress !== previousHero) {
        const inset = progress * (viewport.width <= 600 ? 18 : 40);
        const radius = progress * (viewport.width <= 600 ? 38 : 65);
        // Clip a fixed-size image instead of resizing its object-fit box.
        heroVisual.style.clipPath = `inset(${inset.toFixed(2)}px round ${radius.toFixed(2)}px)`;
        if (!mobile.matches && !coarsePointer.matches) heroImage.style.setProperty('--hero-blur', (progress * 8).toFixed(2) + 'px');
        heroCopy.style.setProperty('--hero-shift', (-progress * Math.min(heroBounds.stageHeight * .75, 560)).toFixed(2) + 'px');
        heroCopy.style.setProperty('--hero-copy-opacity', clamp(1 - progress * 4).toFixed(3));
        heroStats.style.setProperty('--stats-opacity', clamp((progress - .25) * 3).toFixed(3));
        previousHero = progress;
      }
    }
    const revealBounds = geometry.get(reveal);
    if (revealBounds) {
      const progress = reduced.matches ? 1 : clamp((viewport.height * .86 - (revealBounds.top - scrollY)) / (revealBounds.height + viewport.height * .25));
      const index = Math.min(words.length - 1, Math.floor(progress * words.length));
      if (index !== previousWord) {
        for (let i = Math.min(index, previousWord) + 1; i <= Math.max(index, previousWord); i++) words[i].style.opacity = i <= index ? '1' : '.22';
        previousWord = index;
      }
    }
    const approachBounds = geometry.get(approach);
    if (approachBounds && !mobile.matches && !reduced.matches) {
      const offset = scrollY - approachBounds.top;
      if (offset >= 0 && offset <= approachBounds.range + 1) {
        selectApproach(Math.min(2, Math.floor(clamp(offset / approachBounds.range) * 3)));
      }
    }
    const processBounds = geometry.get(process);
    if (processBounds && !reduced.matches) {
      const offset = scrollY - processBounds.top;
      const progress = Math.round(clamp(offset / processBounds.range) * 1000) / 1000;
      if (progress !== previousProcess) {
        process.style.setProperty('--orbit-angle', (progress * 360).toFixed(2) + 'deg');
        previousProcess = progress;
      }
      if (offset >= 0 && offset <= processBounds.range + 1) {
        selectProcess(Math.min(2, Math.floor(progress * 3)));
      }
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
  function invalidateLayout() { layoutDirty = true; schedule(); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => {
    // Mobile address-bar height changes do not change our svh-sized stages.
    // Avoid moving the animation endpoints during an ordinary swipe.
    if (document.documentElement.clientWidth !== viewport.width || (!mobile.matches && !coarsePointer.matches)) invalidateLayout();
    else schedule();
  });
  window.addEventListener('pageshow', invalidateLayout);
  reduced.addEventListener('change', () => { heroInView = undefined; invalidateLayout(); });
  mobile.addEventListener('change', invalidateLayout);
  coarsePointer.addEventListener('change', invalidateLayout);
  document.fonts?.ready.then(invalidateLayout);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(invalidateLayout);
    [document.body, hero, heroFrame, approach, process, reveal].filter(Boolean).forEach(element => observer.observe(element));
  }
  render();
})();
