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

  function animateOpeningMap() {
    const canvas = document.querySelector('.loader-canvas');
    const context = canvas.getContext('2d');
    if (!context) return () => {};

    const image = sensorImage.querySelector('img');
    const columns = 18;
    const rows = 11;
    const duration = 1390;
    let imageStart;
    let frame;

    function draw(now) {
      if (!image.complete || !image.naturalWidth) {
        if (!image.complete) frame = window.requestAnimationFrame(draw);
        return;
      }
      imageStart ??= now;
      const progress = Math.min(1, (now - imageStart) / duration);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);

      if (width && height) {
        drawTiles(width, height, progress);
        drawScan(width, height, progress);
      }
      if (progress < 1) frame = window.requestAnimationFrame(draw);
    }

    function drawTiles(width, height, progress) {
      const tileWidth = width / columns;
      const tileHeight = height / rows;
      const cover = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const sourceWidth = width / cover;
      const sourceHeight = height / cover;
      const sourceX = (image.naturalWidth - sourceWidth) / 2;
      const sourceY = (image.naturalHeight - sourceHeight) / 2;
      const sourceTileWidth = sourceWidth / columns;
      const sourceTileHeight = sourceHeight / rows;

      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const ripple = Math.sin((row + 1) * 2.1 + column * 1.7);
          const delay = (column / (columns - 1)) * .47 + Math.abs(row - 5) * .017 + (ripple + 1) * .044;
          const phase = Math.max(0, Math.min(1, (progress - delay) / .35));
          const settled = 1 - (1 - phase) ** 3;
          if (!settled) continue;

          const travel = 1 - settled;
          const x = column * tileWidth + tileWidth * travel * (.46 + ripple * .42);
          const y = row * tileHeight + tileHeight * travel * ((row - 5) / 5);
          const tileScale = 1 - travel * .31;
          context.globalAlpha = settled;
          context.drawImage(image,
            sourceX + column * sourceTileWidth, sourceY + row * sourceTileHeight,
            sourceTileWidth, sourceTileHeight,
            x, y, tileWidth * tileScale + settled * .4, tileHeight * tileScale + settled * .4);
          context.globalAlpha = Math.sin(phase * Math.PI) * .45;
          context.strokeStyle = '#afcbff';
          context.strokeRect(x, y, tileWidth * tileScale, tileHeight * tileScale);
        }
      }
      context.globalAlpha = 1;
    }

    function drawScan(width, height, progress) {
      const scanX = (-.12 + progress * 1.24) * width;
      const spread = Math.max(22, width * .15);
      const beam = context.createLinearGradient(scanX - spread, 0, scanX + 4, 0);
      beam.addColorStop(0, '#5993ff00');
      beam.addColorStop(.8, '#5993ff28');
      beam.addColorStop(.97, '#afcbffa8');
      beam.addColorStop(1, '#afcbff00');
      context.globalAlpha = Math.sin(Math.PI * progress);
      context.fillStyle = beam;
      context.fillRect(scanX - spread, 0, spread + 4, height);
      context.globalAlpha = 1;
    }

    frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }

  function startEntrance() {
    if (!root.classList.contains('opening')) {
      root.classList.add('portfolio-ready');
      return;
    }

    const started = performance.now();
    const stopMap = animateOpeningMap();
    let readyTimer;
    let exitTimer;
    const deadline = window.setTimeout(beginReveal, 2350);

    function finishOpening() {
      window.clearTimeout(deadline);
      window.clearTimeout(readyTimer);
      window.clearTimeout(exitTimer);
      stopMap();
      window.removeEventListener('load', onLoad);
      window.removeEventListener('focusin', finishOpening);
      root.classList.remove('opening', 'opening-exit');
      root.classList.add('portfolio-ready');
    }

    function beginReveal() {
      window.clearTimeout(deadline);
      window.clearTimeout(readyTimer);
      stopMap();
      window.removeEventListener('load', onLoad);
      root.classList.add('opening-exit', 'portfolio-ready');
      exitTimer = window.setTimeout(finishOpening, 570);
    }

    function onLoad() {
      const remaining = Math.max(0, 1650 - (performance.now() - started));
      readyTimer = window.setTimeout(beginReveal, remaining);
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
  if (reader) root.classList.remove('opening');
  startEntrance();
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
