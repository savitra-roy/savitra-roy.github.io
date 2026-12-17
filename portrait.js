(() => {
  const box = document.querySelector('.portrait');
  const photo = box.querySelector('img');
  const canvas = box.querySelector('canvas');
  const mountains = document.querySelector('.mountains');
  const toggle = document.querySelector('#landscape');
  const still = document.querySelector('#still');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = canvas.getContext('2d');
  let paused=reduce.matches, visible=false, frame, last=0, time=5000;
  const dots=[];
  const cursor={x:0,y:0};
  let dx=0,dy=0;
  const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const tau=2*Math.PI;

  function sample(){
    const source=document.createElement('canvas');
    const n=source.width=source.height=360;
    const c=source.getContext('2d');
    // Sample only the head and suit from the supplied photograph.
    c.save();
    c.scale(n/536,n/536);
    c.translate(-73,12);
    c.clip(new Path2D('M218 175 Q203 82 257 46 Q276 19 319 8 Q369 -10 397 28 Q473 65 458 193 Q479 212 450 266 L425 308 L584 368 Q618 389 623 530 H39 L46 384 Q93 340 248 315 L230 283 Q202 242 218 203 Z'));
    c.drawImage(photo,0,0,670,702);
    c.restore();
    const data=c.getImageData(0,0,n,n).data;
    // Sample only opaque portrait pixels, feathering the lower shoulders.
    const cells=Array.from({length:137*137},(_,i)=>i);
    while(cells.length && dots.length<6500){
      const j=Math.floor(Math.random()*cells.length);
      const cell=cells[j];
      cells[j]=cells[cells.length-1];
      cells.pop();
      const x=(cell%137+Math.random())/137,y=(Math.floor(cell/137)+Math.random())/137;
      const k=4*(Math.floor(y*n)*n+Math.floor(x*n));
      const lum=(.3*data[k]+.59*data[k+1]+.11*data[k+2])/255;
      if(Math.random()>=data[k+3]/255*smooth((1-y)*4))continue;
      const color=[0,1,2].map(j=>Math.min(255,Math.round(mix(lum*255,data[k+j],.82)+10)));
      const angle=tau*Math.random(), z=Math.random()*2-1;
      const radius=Math.sqrt(1-z*z)*Math.cbrt(Math.random());
      dots.push({x:x-.5,y:y-.5,lum,color,phase:Math.random()*tau,
        u:radius*Math.cos(angle),v:radius*Math.sin(angle),z});
    }
  }

  function paint(now){
    frame=0;
    if(!visible || box.hidden || !dots.length)return;
    if(!paused)frame=requestAnimationFrame(paint);
    if(!paused && (!document.documentElement.classList.contains('portfolio-ready') || now-last<40))return;
    const w=box.clientWidth;
    if(!w)return;
    if(!paused && last)time+=Math.min(100,now-last);
    last=now;
    const pixels=Math.round(w*Math.min(2,devicePixelRatio));
    if(canvas.width!==pixels)canvas.width=canvas.height=pixels;
    ctx.setTransform(pixels/w,0,0,pixels/w,0,0);
    ctx.clearRect(0,0,w,w);
    const t=time%15600;
    const form=paused?1:smooth((t-1600)/3400)*smooth((15600-t)/2400);
    const dark=document.documentElement.dataset.theme==='dark';
    const dust=dark?[236,231,223]:[65,84,114];
    const accent=dark?[198,242,78]:[39,86,204];
    dx+=.12*(cursor.x-dx);dy+=.12*(cursor.y-dy);
    const rotation=time*.00016+dx*.8;
    const cos=Math.cos(rotation),sin=Math.sin(rotation);
    const breath=.91+.02*Math.cos(time*.0009);
    const scale=w/405;
    for(const [i,p] of dots.entries()){
      const depth=p.z*cos+p.u*sin;
      const spread=.42/(1+.34*depth);
      const cloudX=(p.u*cos-p.z*sin)*spread;
      const cloudY=(p.v-dy*depth*.35)*spread;
      const shimmer=p.phase+time*.0015;
      const faceX=p.x*breath+dx*.048*(p.lum-.5)+.002*Math.cos(shimmer);
      const faceY=p.y*breath+dy*.048*(p.lum-.5)+.002*Math.sin(shimmer);
      const x=w*(.5+mix(cloudX,faceX,form));
      const y=w*(.5+mix(cloudY,faceY,form));
      const from=i%14===0?accent:dust;
      const rgb=from.map((v,j)=>Math.round(mix(v,p.color[j]+(dark?22*(1-p.lum):0),form)));
      ctx.fillStyle='rgb('+rgb.join(',')+')';
      ctx.globalAlpha=mix(.36+.24*depth,.5+.45*p.lum,form);
      const radius=mix(1.24+.73*depth,.75+1.2*(dark?p.lum:1-p.lum),form);
      ctx.beginPath();
      ctx.arc(x,y,radius*scale,0,tau);
      ctx.fill();
    }
    canvas.hidden=false;
    photo.style.opacity='0';
  }
  function refresh(){
    cancelAnimationFrame(frame);
    last=0;
    still.textContent=paused?'Animate portrait':'Pause motion';
    if(visible)frame=requestAnimationFrame(paint);
  }
  toggle.hidden=mountains.querySelector('.relief').hidden;
  toggle.onclick=()=>{
    box.hidden=!box.hidden;
    mountains.hidden=!box.hidden;
    still.hidden=box.hidden || !dots.length;
    toggle.textContent=box.hidden?'View portrait':'View terrain';
    refresh();
  };
  if(!ctx || !window.IntersectionObserver)return;
  photo.decode().then(()=>{
    sample();
    still.hidden=box.hidden;
    still.onclick=()=>{paused=!paused;refresh()};
    reduce.addEventListener('change',()=>{paused=reduce.matches;refresh()});
    box.onpointermove=e=>{
      const b=box.getBoundingClientRect();
      cursor.x=(e.clientX-b.left)/b.width-.5;
      cursor.y=(e.clientY-b.top)/b.height-.5;
    };
    box.onpointerleave=()=>{cursor.x=cursor.y=0};
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(box);
    new ResizeObserver(refresh).observe(box);
    new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  }).catch(()=>{still.hidden=true});
})();
