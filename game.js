(() => {
  const get = id => document.getElementById(id);
  const labels = ['Water','Forest','Buildings'];
  const rounds = [
    ['Lake',1,60,[[0,1,0],[1,0,0],[0,0,1],[0,.5,.5]]],
    ['Wooded shore',2,60,[[1,0,0],[0,0,1],[.5,1,0],[0,1,1]]],
    ['Harbor',1,65,[[0,1,1],[.65,0,1],[0,0,1],[1,1,0]]],
    ['Forest lake',3,70,[[1,0,1],[0,1,0],[.4,.4,1],[1,.7,0]]]
  ];
  const sum = a => a.reduce((s,x)=>s+x,0);
  const dot = (a,b) => sum(a.map((v,i)=>v*b[i]));
  const softmax = a => {
    const exp = a.map(x=>Math.exp(x-Math.max(...a)));
    return exp.map(x=>x/sum(exp));
  };
  const hidden = x => x.map(v=>Math.max(0,1.5*v-.5*sum(x)));
  const best = x => x.indexOf(Math.max(...x));
  const percent = x => Math.round(x*100)+'%';
  const letter = i => 'ABCD'[i];
  let round, weights, taught, points, moves, won, attention, prediction, goal;
  const inputs = labels.map((label,i)=>{
    const row=document.createElement('label');
    row.innerHTML='<span>'+label+'</span><input type="range" min="-6" max="6" value="0"><output>0</output>';
    get('queries').append(row);
    const input=row.querySelector('input');
    input.oninput=()=>{get('feedback').textContent=''; render()};
    return input;
  });
  // Draw the same three features encoded in each key.
  function landscape([water,trees,city],i) {
    let art='<rect width="160" height="94" fill="#baca8e"/>';
    for(let j=0;j<16;j++) art+='<path d="M'+(j*14-60)+' 94l56 -94" stroke="#e5d99c" stroke-width="7" opacity=".42"/>';
    if(water) art+='<g transform="scale('+water+' 1)"><path d="M0 0H111Q135 22 86 50T102 94H0Z" fill="#157eac" stroke="#91e4eb" stroke-width="5"/><path d="M14 20h30M40 36h23M20 68h34M68 12h18" stroke="#92dfeb" stroke-width="2"/></g>';
    for(let j=0;j<trees*52;j++){
      const x=(water?65:0)+(j*47%101)*(water ? .92 : 1.56), y=(j*33%89);
      art+='<circle cx="'+x+'" cy="'+y+'" r="10" fill="#225344"/><circle cx="'+(x-2)+'" cy="'+(y-3)+'" r="8" fill="'+['#428456','#6ca657','#397452'][j%3]+'"/>';
    }
    if(city) {
      art+='<path d="M99 -10L127 104M74 62L165 39" stroke="#eee5cb" stroke-width="9"/>';
      for(let j=0;j<city*12;j++){
        const x=76+(j%4)*22,y=8+Math.floor(j/4)*30;
        art+='<g transform="rotate(-14 112 48)"><rect x="'+x+'" y="'+y+'" width="15" height="20" fill="#555767"/><rect x="'+(x-2)+'" y="'+(y-3)+'" width="14" height="18" fill="'+(j%2?'#f3d6a6':'#cf7659')+'"/></g>';
      }
    }
    return '<svg preserveAspectRatio="none" viewBox="0 0 160 94" aria-hidden="true">'+art+'</svg>';
  }
  function train(i) {
    const x=hidden(labels.map((_,j)=>Number(i===j)));
    const p=softmax(weights.map(w=>dot(w,x)));
    weights.forEach((row,j)=>row.forEach((_,k)=>row[k]+=2*(Number(i===j)-p[j])*x[k]));
    taught[i]++;
    moves++;
    render();
    get('feedback').textContent='Taught '+labels[i].toLowerCase()+'. '+moves+' training examples this round.';
  }
  const buttons=labels.map((name,i)=>{
    const b=document.createElement('button');
    b.className='control';
    b.onclick=()=>train(i);
    get('examples').append(b);
    return b;
  });
  function render(){
    const [,target,threshold,keys]=rounds[round];
    const q=inputs.map(input=>{
      input.nextElementSibling.value=input.value;
      return input.valueAsNumber;
    });
    const scores=keys.map(k=>dot(q,k)/Math.sqrt(3));
    attention=softmax(scores);
    const pooled=q.map((_,j)=>dot(attention,keys.map(k=>k[j])));
    const h=hidden(pooled);
    prediction=softmax(weights.map(w=>dot(w,h)));
    const a=Math.round(attention[target]*100), p=Math.round(prediction[goal]*100);
    keys.forEach((_,i)=>{
      const card=get('patches').children[i];
      card.querySelector('b').textContent=percent(attention[i]);
      card.style.setProperty('--share',percent(attention[i]));
    });
    get('focus').textContent='Tile '+letter(target)+' attention · '+a+'% / '+threshold+'%';
    get('guess').textContent=labels[goal]+' prediction · '+p+'% / 50%';
    get('calculation').textContent='Scaled scores A–D → '+scores.map(x=>x.toFixed(2)).join(', ')+'. Weighted input → '+pooled.map(x=>x.toFixed(2)).join(', ')+'.';
    buttons.forEach((b,i)=>b.textContent=labels[i]+' × '+taught[i]);
    let svg='';
    const y=i=>47+47*i;
    for(let layer=0;layer<2;layer++) for(let i=0;i<3;i++) for(let j=0;j<3;j++){
      const w=layer?weights[j][i]:i===j?1:-.5;
      svg+='<line x1="'+(72+layer*97)+'" x2="'+(169+layer*97)+'" y1="'+y(i)+'" y2="'+y(j)+'" stroke="'+(w<0?'#ee744c':'var(--accent)')+'" opacity="'+(w ? .65 : .13)+'" stroke-width="'+(1+Math.abs(w)*1.6)+'"/>';
    }
    ['Input','ReLU','Output'].forEach((name,k)=>{
      const x=72+97*k;
      svg+='<text x="'+x+'" y="15">'+name+'</text>';
      [pooled,h,prediction][k].forEach((v,i)=>{
        svg+='<circle cx="'+x+'" cy="'+y(i)+'" r="17" fill="var(--surface)" stroke="var(--accent)" stroke-width="'+(1+v*3)+'"/><text x="'+x+'" y="'+(y(i)+4)+'">'+(k===2?percent(v):v.toFixed(2))+'</text>';
        if(k!==1)svg+='<text x="'+(k?324:25)+'" y="'+(y(i)+4)+'">'+labels[i]+'</text>';
      });
    });
    get('network').innerHTML=svg;
    get('network').setAttribute('aria-label',labels.map((name,i)=>name+' input '+pooled[i].toFixed(2)+', activation '+h[i].toFixed(2)+', prediction '+percent(prediction[i])).join('. '));
  }
  function start(){
    const [name,target,threshold,keys]=rounds[round];
    goal=best(keys[target]);
    won=false; moves=0;
    inputs.forEach(input=>{input.disabled=false;input.value=0});
    buttons.forEach(b=>b.disabled=false);
    get('hint').hidden=false;
    get('progress').textContent='Round '+(round+1)+'/4 · '+points+' pts';
    get('mission').textContent=name+' · Get tile '+letter(target)+' to '+threshold+'% attention and the '+labels[goal]+' prediction to 50% or higher.';
    get('patches').innerHTML=keys.map((key,i)=>'<div class="patch '+(target===i?'target':'')+'">'+landscape(key,i)+'<span>'+letter(i)+(target===i?' · Target':'')+'</span><b></b><small title="Water / Forest / Buildings">'+key.join(' / ')+'</small></div>').join('');
    get('feedback').textContent='Tile numbers follow slider order. Solve in two training clicks or fewer for a bonus.';
    get('check').textContent='Check signal';
    render();
  }
  function reset(){
    round=points=0;
    weights=labels.map(()=>[0,0,0]);
    taught=[0,0,0];
    start();
  }
  get('restart').onclick=reset;
  get('hint').onclick=()=>{
    const key=rounds[round][3][rounds[round][1]];
    get('feedback').textContent='Try '+key.map((v,i)=>labels[i]+(v?' +6':' −6')).join(', ')+'. Teach '+labels[goal]+' if its prediction is low.';
  };
  get('check').onclick=()=>{
    if(won){
      if(++round===rounds.length)reset();else start();
      get('game').scrollIntoView();
      inputs[0].focus({preventScroll:true});
      return;
    }
    const [,target,threshold]=rounds[round];
    if(Math.round(attention[target]*100)<threshold) get('feedback').textContent='Focus on tile '+letter(target)+' first. Compare its feature scores with the other tiles.';
    else if(Math.round(prediction[goal]*100)<50) get('feedback').textContent='Attention is on target. Teach the network another '+labels[goal]+' example.';
    else {
      won=true;
      const reward=moves<=2?125:100;
      points+=reward;
      [...inputs,...buttons].forEach(el=>el.disabled=true);
      get('hint').hidden=true;
      get('progress').textContent='Round '+(round+1)+'/4 · '+points+' pts';
      const end=round===rounds.length-1;
      get('feedback').textContent='Signal found! +'+reward+' points. '+(end?'All four complete. Score '+points+'/500.':'The next round keeps your learned weights.');
      get('check').textContent=end?'Play again':'Next round';
    }
  };
  reset();
  get('game-link').hidden=false;

})();

