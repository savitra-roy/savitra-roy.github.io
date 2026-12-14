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

  // Animated ridgelines echo the terrain on the landing page.
  function animateOpeningMap() {
    const canvas = document.querySelector('.loader-canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const start = performance.now();
    let frame;
    function draw(now) {
      const t = Math.min(1, (now-start)/1450);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = w*2;
      canvas.height = h*2;
      ctx.scale(2,2);
      for (let j=0;j<58;j++) {
        const v=j/58;
        ctx.beginPath();
        for(let i=0;i<=300;i++) {
          const u=i/300;
          const phase=Math.max(0,Math.min(1,t*2-u*.65-v*.35));
          const crest=Math.exp(-12*(u-.56+.17*v)**2);
          const ridge=.32+.09*Math.sin(23*u+4*v)+.045*Math.sin(55*u-8*v+t)+.024*Math.sin(139*u+5*v);
          ctx.lineTo(u*w,h*(.54+v*.48-crest*ridge*(1-(1-phase)**3)));
        }
        ctx.strokeStyle=j===16?'#ff784b':'rgba(146,195,255,'+(.8-.6*v)+')';
        ctx.stroke();
      }
      if(t<1) frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(frame);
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
