(() => {
  const root = document.documentElement;
  const views = [...document.querySelectorAll('[data-view]')];
  const nav = document.querySelector('[data-section-nav]');
  const links = [...nav.querySelectorAll('a')];
  const indicator = nav.querySelector('.nav-indicator');
  const readerToggle = document.querySelector('[data-reader-toggle]');
  const readerKey = 'savitra-roy-reader';
  let reader = false;
  let activeView = views[0];

  try {
    reader = window.localStorage.getItem(readerKey) === 'true';
  } catch {
    // Reader view is still available when storage is disabled.
  }

  function positionIndicator() {
    const currentLink = nav.querySelector('[aria-current="location"]');
    indicator.style.setProperty('--indicator-x', `${currentLink.offsetLeft}px`);
    indicator.style.setProperty('--indicator-y', `${currentLink.offsetTop}px`);
    indicator.style.setProperty('--indicator-width', `${currentLink.offsetWidth}px`);
    indicator.style.setProperty('--indicator-height', `${currentLink.offsetHeight}px`);
  }

  function showLocation({ scroll = true } = {}) {
    const fragment = window.location.hash.slice(1);
    const target = document.getElementById(fragment);
    const nextView = target?.closest('[data-view]');
    if (nextView || fragment !== 'main') activeView = nextView || views[0];

    root.classList.toggle('reader-view', reader);
    readerToggle.setAttribute('aria-pressed', String(reader));
    readerToggle.textContent = reader ? 'Exit reader view' : 'Reader view';
    views.forEach(view => { view.hidden = !reader && view !== activeView; });
    links.forEach(link => {
      if (link.hash === '#' + activeView.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    positionIndicator();

    if (!scroll || fragment === 'main') return;
    if (reader) (nextView ? target : activeView).scrollIntoView();
    else window.scrollTo(0, 0);
  }

  const viewer = document.querySelector('.viewer');
  if (viewer?.showModal) {
    document.querySelectorAll('.project-photo > a, .paper-figure > a').forEach(link=>{
      link.addEventListener('click',event=>{
        if(event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        const img=viewer.querySelector('img');
        viewer.querySelector('a').href=link.href;
        img.src=link.href;
        img.alt=link.querySelector('img').alt;
        viewer.showModal();
      });
    });
    viewer.addEventListener('click',event=>{if(event.target===viewer) viewer.close()});
  }
  readerToggle.hidden = false;
  showLocation({ scroll: !!window.location.hash });
  indicator.hidden = false;
  new ResizeObserver(positionIndicator).observe(nav);
  root.classList.add('portfolio-ready');
  const appearance = document.querySelector('.appearance');
  document.addEventListener('click', event => {
    if (!appearance.contains(event.target)) appearance.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && appearance.open) {
      appearance.open = false;
      appearance.querySelector('summary').focus();
    }
  });
  window.addEventListener('hashchange', () => showLocation());
  readerToggle.addEventListener('click', () => {
    reader = !reader;
    try {
      window.localStorage.setItem(readerKey, String(reader));
    } catch {
      // Selection is retained for the current page.
    }
    showLocation();
  });
})();
