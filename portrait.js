(() => {
  const box = document.querySelector('.portrait');
  const photo = box.querySelector('img');
  const canvas = box.querySelector('canvas');
  const mountains = document.querySelector('.mountains');
  const toggle = document.querySelector('#landscape');
  const still = document.querySelector('#still');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let dirty=true;
  let paused = reduce.matches, visible = false, start, frame, last = 0;
  const pointer = {x:0,y:0};
  const ctx = canvas.getContext('2d');
  const colors = new Map();
  const size = innerWidth < 620 ? 160 : 224;
  const smooth = v => {
    v = Math.max(0,Math.min(1,v));
    return v*v*(3-2*v);
  };
  function sample() {
    const off = document.createElement('canvas');
    off.width = off.height = size;
    const c = off.getContext('2d');
    c.drawImage(photo,0,0,size,size);
    const data = c.getImageData(0,0,size,size).data;
    // Bucket samples by color to keep paint state changes inexpensive.
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      const k = 4*(y*size+x);
      const fade = smooth((1-y/size)*4);
      if(Math.random()>=data[k+3]/255*fade) continue;
      const color = 'rgb('+[0,1,2].map(i=>Math.round(data[k+i]/16)*16).join(',')+')';
      if(!colors.has(color)) colors.set(color,[]);
      const a = Math.random()*Math.PI*2;
      const r = Math.sqrt(Math.random())*.5;
      colors.get(color).push({
        x:(x+Math.random()*.8)/size-.5, y:(y+Math.random()*.8)/size-.5,
        u:r*Math.cos(a), v:r*Math.sin(a), depth:Math.random()-.5,
        width:(.62+Math.random()*.62)/size
      });
    }
  }
  function draw(now){
    frame=0;
    if(!visible || paused || box.hidden || !colors.size) return;
    if(!document.documentElement.classList.contains('portfolio-ready')){
      frame=requestAnimationFrame(draw);
      return;
    }
    const w = Math.min(1152,Math.round(box.clientWidth*Math.min(devicePixelRatio,2)));
    if(!w) return;
    if(canvas.width!==w) { canvas.width=canvas.height=w; dirty=true; }
    start ??= now;
    const t = ((now-start)/1000)%16;
    const phase = smooth(t/2.4)*smooth((16-t)/1.9);
    const moving=phase<1;
    if(now-last < (moving?32:65)){
      frame=requestAnimationFrame(draw);
      return;
    }
    if(!moving && !dirty){
      frame=requestAnimationFrame(draw);
      return;
    }
    dirty=moving;
    last=now;
    canvas.hidden=false;
    photo.style.opacity=String(.56*smooth((phase-.9)*10));
    ctx.clearRect(0,0,w,w);
    const swirl = (1-phase)*2.8;
    const sin = Math.sin(swirl), cos = Math.cos(swirl);
    const px=pointer.x*.023, py=pointer.y*.022;
    const dark=document.documentElement.dataset.theme==='dark';
    ctx.globalAlpha=.42+phase*.5;
    for(const [color,group] of colors){
      ctx.fillStyle=phase<.33?(dark?'#9fbfff':'#4162ba'):color;
      for(const p of group){
        const blend = smooth(phase*1.25-.25*(p.depth+.5));
        const dust = 1-blend;
        const x = blend*(p.x+px*p.depth)+dust*(cos*p.u-sin*p.v);
        const y = blend*(p.y+py*p.depth)+dust*(sin*p.u+cos*p.v);
        const d = w*p.width*(.55+.45*blend);
        ctx.fillRect((x+.5)*w,(y+.5)*w,d,d);
      }
    }
    frame=requestAnimationFrame(draw);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    dirty=true;
    start=undefined;
    photo.style.opacity=paused?'1':'0';
    canvas.hidden=true;
    still.textContent=paused?'Animate portrait':'Still photo';
    if(!paused && visible)frame=requestAnimationFrame(draw);
  }
  toggle.hidden=mountains.querySelector('.relief').hidden;
  toggle.onclick=()=>{
    box.hidden=!box.hidden;
    mountains.hidden=!box.hidden;
    still.hidden=box.hidden || !colors.size;
    toggle.textContent=box.hidden?'View portrait':'View terrain';
    if(colors.size)refresh();
  };
  if(!ctx || location.protocol==='file:' || !window.IntersectionObserver) return;
  photo.decode().then(()=>{
    sample();
    still.hidden=box.hidden;
    still.onclick=()=>{paused=!paused;refresh()};
    reduce.addEventListener('change',()=>{paused=reduce.matches;refresh()});
    box.onpointermove=e=>{
      dirty=true;
      const b=box.getBoundingClientRect();
      pointer.x=(e.clientX-b.left)/b.width-.5;
      pointer.y=(e.clientY-b.top)/b.height-.5;
    };
    box.onpointerleave=()=>{dirty=true;pointer.x=pointer.y=0};
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      refresh();
    }).observe(box);
    refresh();
  }).catch(()=>{photo.style.opacity='1'});
})();

