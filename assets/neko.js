(() => {
  const hero = document.querySelector('.nk-hero');
  const announcement = document.querySelector('.nk-announcement');
  const header = document.querySelector('.site-header');
  const approach = document.querySelector('.nk-approach');
  const process = document.querySelector('.nk-process');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px)');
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
    const distance = section.offsetHeight - innerHeight;
    if (distance <= 0 || reduced.matches) return;
    window.scrollTo({
      top: window.scrollY + section.getBoundingClientRect().top + distance * ((index + .25) / 3),
      behavior: 'smooth'
    });
  };
  approachTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      selectApproach(index);
      if (!mobile.matches) scrollToStage(approach, index);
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
  let previousWord = -2;
  const render = () => {
    frame = 0;
    document.documentElement.style.setProperty('--nk-header-top', Math.max(24, (announcement ? 80 : 24) - window.scrollY) + 'px');
    if (hero) {
      const rect = hero.getBoundingClientRect();
      if (header) header.classList.toggle('is-over-hero', rect.bottom > 100);
      const progress = reduced.matches ? 0 : clamp(-rect.top / Math.max(1, hero.offsetHeight - innerHeight));
      const inset = progress * (innerWidth <= 600 ? 18 : 40);
      hero.style.setProperty('--hero-inset', inset.toFixed(2) + 'px');
      hero.style.setProperty('--hero-radius', (progress * (innerWidth <= 600 ? 38 : 65)).toFixed(2) + 'px');
      hero.style.setProperty('--hero-blur', (progress * 8).toFixed(2) + 'px');
      hero.style.setProperty('--hero-shift', (-progress * Math.min(innerHeight * .75, 560)).toFixed(2) + 'px');
      hero.style.setProperty('--hero-copy-opacity', clamp(1 - progress * 4).toFixed(3));
      hero.style.setProperty('--stats-opacity', clamp((progress - .25) * 3).toFixed(3));
    }
    if (reveal) {
      const rect = reveal.getBoundingClientRect();
      const progress = reduced.matches ? 1 : clamp((innerHeight * .86 - rect.top) / (rect.height + innerHeight * .25));
      const index = Math.floor(progress * words.length);
      if (index !== previousWord) {
        words.forEach((word, i) => { word.style.opacity = i <= index ? '1' : '.22'; });
        previousWord = index;
      }
    }
    if (approach && !mobile.matches && !reduced.matches) {
      const rect = approach.getBoundingClientRect();
      if (rect.top <= 0 && rect.bottom >= innerHeight - 1) {
        const progress = clamp(-rect.top / Math.max(1, approach.offsetHeight - innerHeight));
        selectApproach(Math.min(2, Math.floor(progress * 3)));
      }
    }
    if (process && !reduced.matches) {
      const rect = process.getBoundingClientRect();
      const progress = clamp(-rect.top / Math.max(1, process.offsetHeight - innerHeight));
      process.style.setProperty('--orbit-angle', (progress * 360).toFixed(2) + 'deg');
      if (rect.top <= 0 && rect.bottom >= innerHeight - 1) {
        selectProcess(Math.min(2, Math.floor(progress * 3)));
      }
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduced.addEventListener('change', schedule);
  render();
})();
