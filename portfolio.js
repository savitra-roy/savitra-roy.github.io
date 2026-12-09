(() => {
  const root = document.documentElement;
  const views = [...document.querySelectorAll('[data-view]')];
  const links = [...document.querySelectorAll('[data-section-nav] a')];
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

    if (!scroll || fragment === 'main') return;
    if (reader) (nextView ? target : activeView).scrollIntoView();
    else window.scrollTo(0, 0);
  }

  function updateComparison() {
    const radar = sensorRange.valueAsNumber;
    sensorImage.style.setProperty('--radar-share', `${radar}%`);
    sensorRange.setAttribute('aria-valuetext', `${100 - radar}% optical, ${radar}% radar`);
  }

  updateComparison();
  sensorImage.querySelector('.sensor-layers').hidden = false;
  sensorControl.hidden = false;
  sensorRange.addEventListener('input', updateComparison);
  readerToggle.hidden = false;
  showLocation({ scroll: !!window.location.hash });
  root.classList.add('portfolio-ready');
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
