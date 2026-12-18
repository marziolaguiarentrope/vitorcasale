(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  const closeMenu = () => {
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Abrir menu');
    nav?.classList.remove('is-open');
  };
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('is-open', open);
  });
  nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      toggle.focus();
    }
  });
  document.addEventListener('click', event => { if (!event.target.closest('.header-inner')) closeMenu(); });
  const header = document.querySelector('.site-header');
  const syncHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();
  const instagram = document.querySelector('#instagram-posts');
  if (instagram) {
    const previous = document.querySelector('#instagram-prev');
    const next = document.querySelector('#instagram-next');
    const syncInstagramControls = () => {
      previous.disabled = instagram.scrollLeft <= 2;
      next.disabled = instagram.scrollLeft + instagram.clientWidth >= instagram.scrollWidth - 2;
    };
    const moveInstagram = direction => {
      const post = instagram.querySelector('.instagram-post');
      const gap = parseFloat(getComputedStyle(instagram).columnGap) || 24;
      instagram.scrollBy({
        left: direction * (post.getBoundingClientRect().width + gap),
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
    };
    previous.addEventListener('click', () => moveInstagram(-1));
    next.addEventListener('click', () => moveInstagram(1));
    instagram.addEventListener('scroll', syncInstagramControls, { passive: true });
    window.addEventListener('resize', syncInstagramControls);
    syncInstagramControls();

    // Instagram's own renderer provides the post frame and carousel interactions.
    // The original cover and direct post link remain if it cannot load.
    const loadInstagram = () => {
      if (document.querySelector('script[data-instagram-embed]')) return;
      const script = document.createElement('script');
      script.src = 'https://www.instagram.com/embed.js';
      script.async = true;
      script.dataset.instagramEmbed = 'true';
      script.addEventListener('load', () => window.instgrm?.Embeds.process());
      document.head.append(script);
    };
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          loadInstagram();
          observer.disconnect();
        }
      }, { rootMargin: '600px 0px' });
      observer.observe(instagram);
    } else {
      loadInstagram();
    }
  }
  const search = document.querySelector('#article-search');
  const filters = document.querySelectorAll('[data-filter]');
  const cards = [...document.querySelectorAll('[data-article]')];
  if (search && cards.length) {
    let category = 'Todos';
    const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const apply = () => {
      const term = normalize(search.value.trim());
      let count = 0;
      cards.forEach(card => {
        const visible = (category === 'Todos' || card.dataset.category === category) && normalize(card.dataset.search).includes(term);
        card.hidden = !visible;
        if (visible) count++;
      });
      document.querySelector('#result-count').textContent = `${count} ${count === 1 ? 'artigo para explorar' : 'artigos para explorar'}`;
      document.querySelector('#no-results').hidden = count !== 0;
    };
    search.addEventListener('input', apply);
    filters.forEach(button => button.addEventListener('click', () => {
      category = button.dataset.filter;
      filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
      apply();
    }));
    document.querySelector('#reset-search')?.addEventListener('click', () => {
      search.value = '';
      category = 'Todos';
      filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter.dataset.filter === 'Todos')));
      apply();
      search.focus();
    });
  }
  const copy = document.querySelector('#copy-link');
  copy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      document.querySelector('#copy-status').textContent = 'Link copiado!';
    } catch {
      document.querySelector('#copy-status').textContent = 'Copie o endereço na barra do navegador para compartilhar.';
    }
  });
})();
