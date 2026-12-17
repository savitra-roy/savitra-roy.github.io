// A dispersed field gathers into twisting streams around the viewport.
(() => {
  const canvas=document.getElementById('particles');
  const ctx=canvas.getContext('2d');
  const button=document.getElementById('motion');
  if(!ctx) { button.parentElement.hidden=true; return; }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const root=document.documentElement;
  let paused=motion.matches, w,h, frame,last=0,t=0, ink,accent;
  try { paused ||= localStorage.getItem('particles-paused')==='true'; } catch {}
  const pts=[];
  const tau=2*Math.PI;
  let mx=-999,my=-999;
  function draw(now){
    if(!paused && !document.hidden)frame=requestAnimationFrame(draw);
    if(last && now-last<33)return;
    if(last && !paused)t+=Math.min(80,now-last)*.001;
    last=now;
    ctx.clearRect(0,0,w,h);
    const gather=.5-.5*Math.cos(t*.46+1.9);
    const radius=Math.min(w,h)*.13;
    for(const p of pts){
      const a=p.angle+t*p.speed;
      const bend=a*3+t*.45+p.layer;
      const band=.49+.085*Math.sin(bend)+.045*Math.sin(a*5-t*.37);
      const r=band+p.offset*(.27-.22*gather);
      let x=w*(.5+Math.cos(a)*r*1.08), y=h*(.5+Math.sin(a)*r);
      const dx=x-mx,dy=y-my;
      const push=Math.max(0,1-(dx*dx+dy*dy)/(radius*radius));
      x+=dx*push*1.15; y+=dy*push*1.15;
      const edge=Math.min(1,Math.max(Math.abs(x/w-.5),Math.abs(y/h-.5))*2);
      ctx.fillStyle=p.spark?ink:accent;
      ctx.globalAlpha=(.06+.46*edge**5)*p.light;
      ctx.beginPath();
      ctx.arc(x,y,p.size,0,tau);
      ctx.fill();
    }
  }
  function refresh(){
    cancelAnimationFrame(frame);
    last=0;
    button.textContent=paused?'Resume motion':'Pause motion';
    const style=getComputedStyle(root);
    ink=style.getPropertyValue('--ink').trim();
    accent=style.getPropertyValue('--accent').trim();
    if(!document.hidden)frame=requestAnimationFrame(draw);
  }
  function resize(){
    w=canvas.clientWidth; h=canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio,1.5);
    canvas.width=w*ratio;canvas.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const count=Math.min(5000,Math.round(w*h/260));
    while(pts.length<count){
      pts.push({angle:Math.random()*tau,offset:Math.random()*2-1,
        layer:Math.floor(Math.random()*3)*2.1,speed:.055+Math.random()*.09,
        size:.5+Math.random()*1.15, light:.42+Math.random()*.58,spark:Math.random()<.16});
    }
    pts.length=count;
    refresh();
  }
  window.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
  document.addEventListener('pointerleave',()=>{mx=my=-999});
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('resize',resize);
  new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-theme','data-accent']});
  motion.addEventListener('change',()=>{paused=motion.matches;refresh()});
  button.onclick=()=>{
    paused=!paused;
    try {localStorage.setItem('particles-paused',String(paused))} catch {}
    refresh();
  };
  resize();
})();
