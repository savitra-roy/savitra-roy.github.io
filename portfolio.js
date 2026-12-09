(() => {
  const root = document.documentElement;
  const views = [...document.querySelectorAll('[data-view]')];
  const nav = document.querySelector('[data-section-nav]');
  const links = [...nav.querySelectorAll('a')];
  const indicator = nav.querySelector('.nav-indicator');
  const readerToggle = document.querySelector('[data-reader-toggle]');
  const sensorImage = document.querySelector('[data-sensor-image]');
  const sensorControl = document.querySelector('.sensor-control');
  const sensorRange = sensorControl.querySelector('input');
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

  function updateComparison() {
    const radar = sensorRange.valueAsNumber;
    sensorImage.style.setProperty('--radar-share', `${radar}%`);
    sensorRange.setAttribute('aria-valuetext', `${100 - radar}% optical, ${radar}% radar`);
  }

  function startEntrance() {
    if (!root.classList.contains('opening')) {
      root.classList.add('portfolio-ready');
      return;
    }

    const started = performance.now();
    let readyTimer;
    const deadline = window.setTimeout(finishOpening, 1400);

    function finishOpening() {
      window.clearTimeout(deadline);
      window.clearTimeout(readyTimer);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('focusin', finishOpening);
      root.classList.remove('opening');
      root.classList.add('portfolio-ready');
    }

    function onLoad() {
      const remaining = Math.max(0, 520 - (performance.now() - started));
      readyTimer = window.setTimeout(finishOpening, remaining);
    }

    window.addEventListener('focusin', finishOpening, { once: true });
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });
  }

  updateComparison();
  sensorImage.querySelector('.sensor-layers').hidden = false;
  sensorControl.hidden = false;
  sensorRange.addEventListener('input', updateComparison);
  readerToggle.hidden = false;
  showLocation({ scroll: !!window.location.hash });
  indicator.hidden = false;
  new ResizeObserver(positionIndicator).observe(nav);
  startEntrance();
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
