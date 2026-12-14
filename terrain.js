// Orthographic point-cloud renderer. Build the height field once, then rotate on demand.
(() => {
  const panel = document.querySelector('.relief');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.IntersectionObserver || !window.ResizeObserver) return;
  const slider = panel.querySelector('input');
  const mode = document.querySelector('.mode');
  let contours = false;
  const lines = [];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, exp, PI, floor} = Math;
  const size = navigator.hardwareConcurrency <= 4 || innerWidth < 600 ? 146 : 204;
  const points = [];
  const tones = Array.from({length:32}, () => []);
  let seed = 98;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const noise = Float32Array.from({length:65536}, random);
  const sample = (x,y) => noise[(x & 255) + ((y & 255)<<8)];
  function field(x,y) {
    const a = floor(x), b = floor(y);
    const u = x-a, v = y-b;
    return (sample(a,b)*(1-u)+sample(a+1,b)*u)*(1-v)
      + (sample(a,b+1)*(1-u)+sample(a+1,b+1)*u)*v;
  }
  function height(x,y) {
    const peak = (a,b,s) => exp(-s*((x-a)**2+(y-b)**2));
    const range = peak(-.18,-.2,4)*.94 + peak(.4,-.35,9)*.64
      + peak(-.55,.42,11)*.58 + peak(.55,.35,14)*.51;
    let ridge = 0;
    for (let f=3; f<=96; f*=2) {
      ridge += Math.abs(field(x*f+45,y*f+98)-.5)*2.3/f;
    }
    return Math.max(.012,range*(1.18-ridge)-.045);
  }
  function build() {
    for(let i=0;i<size;i++) for(let j=0;j<size;j++) {
      const x=2*i/(size-1)-1, y=2*j/(size-1)-1;
      const z=height(x,y);
      const slope=(height(x+.012,y)-z)*11;
      const tone=Math.max(0,Math.min(31,floor(6+z*17+slope*19+random()*4)));
      const point={x,y,z};
      points.push(point);
      tones[tone].push(point);
    }
    // Interpolate each level crossing on the triangular terrain mesh.
    function slice(a,b,c) {
      const low=Math.min(a.z,b.z,c.z), high=Math.max(a.z,b.z,c.z);
      for(let n=Math.floor(low*27)+1;n<=high*27;n++) {
        const level=n/27;
        const edge=(p,q)=>{
          if((p.z<level)===(q.z<level)) return;
          const f=(level-p.z)/(q.z-p.z);
          lines.push([p.x+f*(q.x-p.x),p.y+f*(q.y-p.y),level]);
        };
        edge(a,b); edge(b,c); edge(c,a);
      }
    }
    for(let i=1;i<size;i++) for(let j=1;j<size;j++) {
      const k=i*size+j;
      slice(points[k],points[k-1],points[k-size]);
      slice(points[k-1],points[k-size-1],points[k-size]);
    }
    panel.querySelector('.point-count').textContent=points.length.toLocaleString('en-US')+' pts';
  }

  let angle=-32, tilt=.43, targetTilt=.43, frame, start, visible=false, dragging;
  const colors=[];
  function palette() {
    const dark=document.documentElement.dataset.theme==='dark';
    const hue={teal:172,violet:260,amber:32}[document.documentElement.dataset.accent] || 220;
    for(let t=0;t<32;t++) colors[t]='hsl('+(hue+9-t*.66)+' 88% '+(dark?34+t*2:79-t*1.9)+'%)';
    schedule();
  }
  function draw(now) {
    frame=0;
    if(document.documentElement.matches(".opening:not(.portfolio-ready)") || !visible || panel.hidden || !panel.clientWidth) return;
    if(!points.length) build();
    start ??= now;
    const phase=motion.matches?1:Math.min(1,(now-start)/1250);
    const easing=1-(1-phase)**4;
    const delta=slider.valueAsNumber-angle;
    angle+=motion.matches?delta:delta*.18;
    tilt+=(targetTilt-tilt)*(motion.matches?1:.15);
    const a=angle*PI/180+(1-easing)*.65;
    const c=cos(a), s=sin(a);
    const w=canvas.clientWidth, h=canvas.clientHeight;
    const scale=Math.min(2,devicePixelRatio||1);
    const pixels=Math.round(w*scale);
    if(canvas.width!==pixels || canvas.height!==Math.round(h*scale)) {
      canvas.width=pixels;
      canvas.height=Math.round(h*scale);
    }
    ctx.setTransform(scale,0,0,scale,w*.5*scale,h*.56*scale);
    ctx.clearRect(-w*.5,-h*.56,w,h);
    const k=w*.318;
    const project=(x,y,z)=>[(x*c-y*s)*k,((x*s+y*c)*tilt-z)*k];
    // Two registration planes below the relief.
    for(const depth of [-.29,-.16]) {
      ctx.strokeStyle=colors[14];
      ctx.lineWidth=.7;
      ctx.globalAlpha=depth<-.2?.22:.42;
      ctx.beginPath();
      for(let i=-10;i<=10;i++) {
        const u=i/10;
        ctx.moveTo(...project(u,-1,depth)); ctx.lineTo(...project(u,1,depth));
        ctx.moveTo(...project(-1,u,depth)); ctx.lineTo(...project(1,u,depth));
      }
      ctx.stroke();
    }
    const dot=Math.max(1.15,w/size*.56);
    ctx.globalAlpha=.88;
    if(contours) {
      ctx.beginPath();
      ctx.strokeStyle=colors[19];
      ctx.lineWidth=.95;
      for(let i=0;i<lines.length;i++){
        const [x,y,z]=lines[i];
        const [u,v]=project(x,y,z*.94*easing);
        if(i%2) ctx.lineTo(u,v);
        else ctx.moveTo(u,v);
      }
      ctx.stroke();
    } else tones.forEach((group,t)=>{
      ctx.fillStyle=colors[t];
      for(const p of group) {
        const x=(p.x*c-p.y*s)*k;
        const y=((p.x*s+p.y*c)*tilt-p.z*.94*easing)*k;
        ctx.fillRect(x,y,dot,dot);
      }
    });
    ctx.globalAlpha=1;
    ctx.strokeStyle='#ff613c';
    ctx.lineWidth=1.8;
    ctx.beginPath();
    const row=Math.round((.5+.32*sin(a*2+1)+(phase-1)*.32)*(size-1));
    for(let i=0;i<size;i++) {
      const p=points[i*size+row];
      ctx.lineTo(...project(p.x,p.y,p.z*.94*easing+.012));
    }
    ctx.stroke();
    if(phase<1 || Math.abs(delta)>.05 || Math.abs(targetTilt-tilt)>.001) schedule();
  }
  function schedule() {
    if(visible && !frame) frame=requestAnimationFrame(draw);
  }
  slider.addEventListener('input',schedule);
  canvas.addEventListener('pointerdown',e=>{
    dragging={x:e.clientX,angle:slider.valueAsNumber};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('lostpointercapture',()=>dragging=null);
  canvas.addEventListener('pointermove',e=>{
    if(dragging) slider.value=dragging.angle+(e.clientX-dragging.x)*240/canvas.clientWidth;
    if(e.pointerType==='mouse' && !motion.matches) targetTilt=.36+.14*e.offsetY/canvas.clientHeight;
    schedule();
  });
  canvas.addEventListener('pointerleave',()=>{targetTilt=.43;schedule()});
  mode.onclick=()=>{
    contours=!contours;
    mode.textContent=contours?'Show points':'Show contours';
    canvas.setAttribute('aria-label',contours?'Terrain contours':'Terrain point cloud');
    panel.querySelector('.point-count').textContent=contours?'Contour map':points.length.toLocaleString('en-US')+' pts';
    schedule();
  };
  const ready = new MutationObserver(() => {
    if(document.documentElement.classList.contains('portfolio-ready')) {
      ready.disconnect();
      schedule();
    }
  });
  if(document.documentElement.classList.contains('opening')) ready.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(schedule).observe(canvas);
  new MutationObserver(palette).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-accent']});
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    schedule();
  }).observe(canvas);
  palette();
  panel.hidden=mode.hidden=false;
  document.querySelector('.terrain-fallback').hidden=true;
})();
