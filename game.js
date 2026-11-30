(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const ui = { intro: $('intro'), result: $('result'), start: $('startBtn'), again: $('againBtn'), distance: $('distance'), progress: $('progress'), score: $('score'), hearts: $('hearts'), gust: $('gustText'), gustMeter: $('gustMeter'), toast: $('toast'), mobile: $('mobileControls'), bottom: $('bottomHint'), shell: document.querySelector('.game-shell'), sound: $('soundBtn') };
  const TOTAL = 1600;
  let W = 0, H = 0, dpr = 1, last = 0, game, audioCtx, soundOn = true, toastTimer;
  const keys = new Set();
  const rand = (a,b) => a + Math.random() * (b-a);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const palette = { mint:'#9df2d2', foam:'#d9fff0', coral:'#ff927e', gold:'#ffda8b', dark:'#082231' };

  function resize(){
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  window.addEventListener('resize', resize); resize();

  function freshGame(){
    return { mode:'ready', distance:0, speed:24, lane:1, laneVisual:1, jump:0, jumpV:0, lives:3, score:0, elapsed:0, objects:[], spawn:1.1, windReady:true, gust:0, windCooldown:0, shield:0, invuln:0, streak:0, lastHit:-5, shake:0, pulse:0, tick:0, stormFlash:0, pause:false, lastGustText:'READY' };
  }
  game = freshGame();

  function sound(freq=420,duration=.08,type='sine',volume=.035){
    if(!soundOn) return;
    try { audioCtx ||= new (window.AudioContext||window.webkitAudioContext)(); const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type=type; o.frequency.setValueAtTime(freq,audioCtx.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(80,freq*.62),audioCtx.currentTime+duration); g.gain.setValueAtTime(volume,audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration); o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+duration); } catch(_){ }
  }
  function showToast(text){ ui.toast.textContent=text; ui.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>ui.toast.classList.remove('show'),1050); }
  function start(){ game=freshGame(); game.mode='playing'; ui.intro.classList.add('hidden'); ui.result.classList.add('hidden'); ui.shell.classList.add('is-playing'); ui.mobile.style.display=''; last=performance.now(); sound(540,.1,'triangle'); }
  function finish(win){
    if(game.mode==='result') return; game.mode='result';
    $('resultTitle').innerHTML=win?'BEACON<br><em>REACHED.</em>':'THE SQUALL<br><em>WON.</em>';
    $('resultEyebrow').textContent=win?'THE COAST IS YOURS':'WIPEOUT · TRY THE LINE AGAIN';
    $('resultCopy').textContent=win?'Mira rode the storm clean through. The north coast is lit.':'The beacon is still out there. Read the wind, then ride again.';
    $('resultIcon').textContent=win?'✦':'〰'; $('finalScore').textContent=String(game.score).padStart(3,'0'); $('finalTime').textContent=formatTime(game.elapsed);
    ui.result.classList.remove('hidden'); sound(win?760:180,.35,win?'triangle':'sawtooth',.045);
  }
  function formatTime(s){ const n=Math.floor(s); return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`; }
  function move(dir){ if(game.mode!=='playing'||game.pause) return; game.lane=clamp(game.lane+dir,0,2); sound(250,.035,'triangle',.015); }
  function jump(){ if(game.mode!=='playing'||game.pause||game.jump>0) return; game.jumpV=5.5; game.jump=0.01; sound(320,.07,'triangle',.025); }
  function gustCatch(){
    if(game.mode!=='playing'||game.pause||!game.windReady) return;
    const ring=game.objects.find(o=>o.type==='ring'&&o.lane===game.lane&&o.dist>1&&o.dist<27);
    if(!ring){ showToast('WAIT FOR THE WIND RING'); sound(160,.05,'sine',.018); return; }
    ring.hit=true; ring.dist=-20; game.windReady=false; game.windCooldown=4.2; game.gust=2.7; game.shield=1.5; game.speed=Math.min(36,game.speed+8); game.score+=15; game.streak++;
    showToast('GUST CAUGHT  +15'); sound(660,.17,'sawtooth',.035); setTimeout(()=>sound(880,.2,'triangle',.025),80);
  }
  function handleKey(e){
    const k=e.key.toLowerCase(); if(['arrowleft','arrowright',' ','shift','a','d','escape'].includes(k)) e.preventDefault();
    if(k==='arrowleft'||k==='a') move(-1); if(k==='arrowright'||k==='d') move(1); if(k===' ') jump(); if(k==='shift') gustCatch();
    if(k==='escape'&&game.mode==='playing'){ game.pause=!game.pause; showToast(game.pause?'PAUSED — ESC TO RESUME':'RIDE ON'); }
  }
  window.addEventListener('keydown',handleKey); window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  $('leftBtn').addEventListener('pointerdown',e=>{e.preventDefault();move(-1)}); $('rightBtn').addEventListener('pointerdown',e=>{e.preventDefault();move(1)}); $('jumpBtn').addEventListener('pointerdown',e=>{e.preventDefault();jump()}); $('windBtn').addEventListener('pointerdown',e=>{e.preventDefault();gustCatch()});
  ui.start.addEventListener('click',start); ui.again.addEventListener('click',start);
  ui.sound.addEventListener('click',()=>{soundOn=!soundOn; ui.sound.innerHTML=soundOn?'♫ <span>SOUND ON</span>':'♫ <span>SOUND OFF</span>'; if(soundOn)sound(500,.08)});
  let touchX=null; canvas.addEventListener('touchstart',e=>{if(game.mode!=='playing')return;touchX=e.changedTouches[0].clientX},{passive:true}); canvas.addEventListener('touchend',e=>{if(touchX===null)return;const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>28)move(dx<0?-1:1);touchX=null},{passive:true});

  function spawnObject(type,lane,dist=94){ game.objects.push({type,lane,dist,phase:rand(0,6.28),hit:false}); }
  function spawnPattern(){
    const d=game.distance, final=d>TOTAL-440, roll=Math.random();
    if(roll<.22){ spawnObject('ring',Math.floor(rand(0,3)),rand(88,100)); return; }
    if(roll<.39){ const lane=Math.floor(rand(0,3)); spawnObject('pearl',lane,rand(90,99)); spawnObject('pearl',lane,rand(75,84)); spawnObject('pearl',lane,rand(60,69)); return; }
    let lane=Math.floor(rand(0,3));
    if(final&&roll<.68){ const gap=Math.floor(rand(0,3)); for(let i=0;i<3;i++) if(i!==gap) spawnObject(Math.random()<.58?'rock':'reef',i,rand(88,96)); }
    else spawnObject(Math.random()<(final?.58:.42)?'reef':'rock',lane,rand(88,98));
    if(roll>.79&&!final){ let other=(lane+1+Math.floor(rand(0,2)))%3; spawnObject('pearl',other,rand(63,73)); }
    if(game.distance>260&&Math.random()<.13) spawnObject('ring',Math.floor(rand(0,3)),rand(99,105));
  }
  function update(dt){
    game.tick+=dt; game.pulse+=dt; game.shake=Math.max(0,game.shake-dt*18); game.stormFlash=Math.max(0,game.stormFlash-dt*1.6);
    if(game.mode!=='playing'||game.pause)return;
    game.elapsed+=dt; game.distance+=game.speed*dt;
    const late=game.distance>TOTAL-440; game.speed=Math.min(late?30:28,24+game.distance/250+(game.gust>0?8:0));
    game.laneVisual+=(game.lane-game.laneVisual)*Math.min(1,dt*11);
    if(game.jump>0){game.jump+=game.jumpV*dt;game.jumpV-=15*dt;if(game.jump<0){game.jump=0;game.jumpV=0}}
    game.gust=Math.max(0,game.gust-dt); game.shield=Math.max(0,game.shield-dt); game.invuln=Math.max(0,game.invuln-dt); if(!game.windReady){game.windCooldown=Math.max(0,game.windCooldown-dt);if(game.windCooldown===0)game.windReady=true;}
    game.spawn-=dt;
    if(game.spawn<=0){spawnPattern(); game.spawn=Math.max(late?.68:1.02,(late?1.18:1.48)-game.distance/3500)+rand(0,.35)}
    for(const o of game.objects){ o.dist-=game.speed*dt; o.phase+=dt*3.3; if(o.dist<5.5&&o.dist>-2&&o.lane===game.lane&&!o.hit){
      if(o.type==='pearl'){o.hit=true;game.score+=5;game.streak++;sound(780+Math.min(game.streak,8)*35,.075,'sine',.025);if(game.streak===4)showToast('PEARL RUN  ×4');}
      else if(o.type==='ring'){ /* rings are timed, not collisions */ }
      else if(o.type==='reef'&&game.jump>.5){o.hit=true;game.score+=10;game.streak++;showToast('CLEAN POP  +10');sound(590,.09,'triangle',.03);}
      else if(game.shield>0){o.hit=true;game.score+=3;sound(300,.09,'sawtooth',.02);}
      else if(game.invuln<=0){o.hit=true;game.lives--;game.streak=0;game.lastHit=game.elapsed;game.invuln=1.35;game.shake=11;game.stormFlash=.6;showToast('WIPEOUT — FIND YOUR LINE');sound(125,.27,'sawtooth',.06);if(game.lives<=0)finish(false);}
    }}
    game.objects=game.objects.filter(o=>o.dist>-8&&!o.hit);
    if(game.distance>=TOTAL)finish(true);
    updateHud();
  }
  function updateHud(){
    const remain=Math.max(0,Math.ceil(TOTAL-game.distance)); ui.distance.innerHTML=`${remain.toLocaleString()}<span>m</span>`; ui.progress.style.width=`${clamp(game.distance/TOTAL*100,0,100)}%`; ui.score.textContent=String(game.score).padStart(3,'0');
    [...ui.hearts.children].forEach((el,i)=>el.classList.toggle('empty',i>=game.lives));
    ui.gust.textContent=game.gust>0?'BOOST!':game.windReady?'READY':'SPENT'; ui.gustMeter.style.setProperty('--charge',game.windReady?'100%':'0%'); ui.gustMeter.querySelector('.gust-ring').style.width=game.gust>0?'100%':game.windReady?'100%':'0%';
  }

  function path(points,fill,stroke=null,width=1){ ctx.beginPath(); points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()} }
  function ellipse(x,y,rx,ry,fill,stroke=null,lw=1){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
  function line(x1,y1,x2,y2,color,width=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  function drawBackground(dt){
    const horizon=H*.32, phase=game.distance*.001;
    const sky=ctx.createLinearGradient(0,0,0,horizon+40);sky.addColorStop(0,'#14283d');sky.addColorStop(.52,'#635065');sky.addColorStop(1,'#e28b73');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    // Low sun and layered storm cloud silhouettes.
    const sunX=W*(.72-Math.min(game.distance/TOTAL,.65)*.08), sunY=horizon*.72, sunR=Math.min(W,H)*.09;
    const glow=ctx.createRadialGradient(sunX,sunY,2,sunX,sunY,sunR*2.7);glow.addColorStop(0,'rgba(255,215,155,.53)');glow.addColorStop(1,'rgba(255,176,139,0)');ctx.fillStyle=glow;ctx.fillRect(sunX-sunR*3,sunY-sunR*3,sunR*6,sunR*6);
    ellipse(sunX,sunY,sunR,sunR,'rgba(255,208,156,.72)');
    for(let i=0;i<7;i++){
      const x=((i*193+phase*(i%2?14:-9))%(W+260))-130, y=H*(.07+(i%4)*.048), s=1+(i%3)*.33;
      ctx.fillStyle=`rgba(18,34,53,${.35+(i%3)*.09})`;ellipse(x,y,78*s,13*s,ctx.fillStyle);ellipse(x-35*s,y-9*s,34*s,14*s,ctx.fillStyle);ellipse(x+25*s,y-12*s,43*s,17*s,ctx.fillStyle);
      line(x-90*s,y+1,x+90*s,y+1,'rgba(209,193,194,.13)',1);
    }
    // distant coast silhouettes and lighthouse
    path([[0,horizon+3],[W*.12,horizon-11],[W*.2,horizon+1],[W*.32,horizon-17],[W*.45,horizon+4],[W*.59,horizon-10],[W*.7,horizon+3],[W*.83,horizon-13],[W,horizon+5],[W,H],[0,H]],'#243a4b');
    const lx=W*.86, ly=horizon-3, ls=clamp(W*.016,7,17);
    path([[lx-ls*.48,ly],[lx+ls*.48,ly],[lx+ls*.3,ly-28*ls/12],[lx-ls*.28,ly-28*ls/12]],'#e8d6bd','#453d4d',1);
    path([[lx-ls*.4,ly-28*ls/12],[lx+ls*.4,ly-28*ls/12],[lx+ls*.57,ly-33*ls/12],[lx-ls*.56,ly-33*ls/12]],'#ffac8c');
    line(lx,ly-30*ls/12,lx,ly-23*ls/12,'#ffecb6',2);ellipse(lx,ly-29*ls/12,ls*.22,ls*.22,'#fff0bb');
    const sea=ctx.createLinearGradient(0,horizon,0,H);sea.addColorStop(0,'#517b80');sea.addColorStop(.15,'#28606e');sea.addColorStop(.55,'#0e4558');sea.addColorStop(1,'#082b40');ctx.fillStyle=sea;ctx.fillRect(0,horizon,W,H-horizon);
    // sunset reflection
    for(let i=0;i<11;i++){let yy=horizon+(i*i+4)*2+((game.distance*.36)%17), ww=(20+i*9)*(W/1000);line(sunX-ww,yy,sunX+ww,yy,`rgba(255,210,165,${.17-i*.009})`,1+i*.12)}
    // wide animated wave strokes
    for(let i=0;i<18;i++){
      const yy=horizon+((i*37+game.distance*1.25)%(H-horizon)), t=(yy-horizon)/(H-horizon), x=((i*127+Math.sin(game.tick*.5+i)*80)%W);
      ctx.beginPath();ctx.ellipse(x,yy,12+t*34,1+t*2,.03,Math.PI,Math.PI*2);ctx.strokeStyle=`rgba(180,237,224,${.08+t*.13})`;ctx.lineWidth=1+t*1.4;ctx.stroke();
    }
  }
  function roadBounds(t){const center=W*.5+Math.sin(game.distance*.0015)*W*.018*t;const half=W*(.055+.42*t);return [center-half,center+half,center]}
  function drawTrack(){
    const hy=H*.32, py=H*.84; const [lt,rt]=roadBounds(0),[lb,rb]=roadBounds(1);
    // a luminous swell ribbon; the track itself is the safer central channel
    path([[lt,hy],[rt,hy],[rb,py],[lb,py]],'rgba(58,126,133,.25)');
    path([[lt+(rt-lt)*.08,hy],[rt-(rt-lt)*.08,hy],[rb-(rb-lb)*.08,py],[lb+(rb-lb)*.08,py]],'rgba(129,207,188,.07)','#82d8c6',1);
    for(let lane=1;lane<=2;lane++){
      const xt=lt+(rt-lt)*lane/3, xb=lb+(rb-lb)*lane/3;
      ctx.setLineDash([12,18]);line(xt,hy,xb,py,'rgba(191,242,220,.28)',1);ctx.setLineDash([]);
    }
    for(let side of [-1,1]){
      const xt=W*.5+side*(rt-lt)*.58, xb=W*.5+side*(rb-lb)*.53;
      line(xt,hy,xb,py,'rgba(245,179,157,.25)',2);
    }
  }
  function project(o){
    const t=clamp(1-o.dist/100,0,1.08), y=H*.32+t*t*(H*.84-H*.32), [l,r]=roadBounds(t), x=l+(r-l)*(o.lane+.5)/3, scale=.18+.88*t;
    return {x,y,t,scale};
  }
  function drawObjects(){
    const objects=[...game.objects].sort((a,b)=>b.dist-a.dist);
    for(const o of objects){
      const p=project(o), {x,y,scale:s}=p; if(y<H*.29||y>H*1.04)continue;
      if(o.type==='pearl'){
        const r=5*s+2;const halo=ctx.createRadialGradient(x,y,1,x,y,r*3);halo.addColorStop(0,'rgba(255,221,151,.56)');halo.addColorStop(1,'rgba(255,221,151,0)');ctx.fillStyle=halo;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);
        ellipse(x,y,r,r,'#ffe5ae','#fff6da',1);ellipse(x-r*.28,y-r*.28,r*.28,r*.28,'#fff');
      } else if(o.type==='ring'){
        const r=8+25*s, wobble=Math.sin(o.phase)*3*s;ctx.save();ctx.translate(x,y-12*s+wobble);ctx.rotate(Math.sin(o.phase*.5)*.11);
        ellipse(0,0,r,r*.75,null,'rgba(157,242,210,.26)',4*s);ellipse(0,0,r*.78,r*.58,null,'#9df2d2',Math.max(1,2.4*s));ellipse(0,0,r*.56,r*.4,null,'rgba(255,218,139,.8)',Math.max(1,1.2*s));
        for(let i=0;i<3;i++){const a=o.phase+i*2.1;ellipse(Math.cos(a)*r*.78,Math.sin(a)*r*.58,2*s,2*s,'#fff2c6')}
        ctx.restore();
      } else if(o.type==='rock'){
        const r=15*s+2;ellipse(x,y+5*s,r*1.35,r*.45,'rgba(3,18,28,.32)');
        path([[x-r,y+5*s],[x-r*.72,y-r*.32],[x-r*.2,y-r*.9],[x+r*.48,y-r*.67],[x+r,y+2*s],[x+r*.62,y+r*.42],[x-r*.76,y+r*.35]],'#304552','#78908d',Math.max(1,s));
        line(x-r*.48,y-r*.12,x-r*.12,y-r*.58,'rgba(211,210,187,.36)',1.2*s);line(x+r*.16,y-r*.55,x+r*.55,y-r*.35,'rgba(211,210,187,.24)',1*s);
        ellipse(x-r*.24,y+r*.25,r*.1,r*.07,'#ff987e');
      } else if(o.type==='reef'){
        const w=30*s+8,h=8*s+3;ellipse(x,y+7*s,w*.8,h*.5,'rgba(3,18,28,.3)');
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(o.phase)*.025);path([[-w,-h*.5],[-w*.78,-h],[w*.84,-h],[w,h*.3],[w*.8,h*.65],[-w*.82,h*.65]],'#d77d75','#ffb391',Math.max(1,1.2*s));
        for(let i=-1;i<=1;i++)line(i*w*.42,-h*.6,i*w*.42,h*.55,'rgba(255,231,185,.7)',Math.max(.7,s));ctx.restore();
      }
    }
  }
  function drawRider(){
    const [l,r]=roadBounds(1), x=l+(r-l)*(game.laneVisual+.5)/3, baseY=H*.82, bob=Math.sin(game.tick*10)*1.5, jumpPx=game.jump>0?Math.sin(Math.min(1,game.jump/1.1)*Math.PI)*H*.14:0;
    const size=clamp(Math.min(W,H)*.16,52,108), s=size/100, tilt=(game.lane-game.laneVisual)*.18+(game.gust>0?Math.sin(game.tick*20)*.07:0);
    ctx.save();ctx.translate(x,baseY-jumpPx+bob);ctx.rotate(tilt);
    if(game.shield>0){const glow=ctx.createRadialGradient(0,-32*s,5,0,-32*s,55*s);glow.addColorStop(0,'rgba(143,240,217,.32)');glow.addColorStop(1,'rgba(143,240,217,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.ellipse(0,-30*s,57*s,70*s,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(0,-30*s,42*s,57*s,0,0,Math.PI*2);ctx.strokeStyle='rgba(157,242,210,.75)';ctx.lineWidth=1.5*s;ctx.stroke();}
    if(game.invuln>0&&Math.floor(game.invuln*12)%2===0)ctx.globalAlpha=.42;
    // board and spray
    ctx.save();ctx.rotate(-.08);path([[-38*s,4*s],[-31*s,1*s],[31*s,1*s],[39*s,5*s],[31*s,9*s],[-30*s,8*s]],'#b2f3d9','#f4f3df',1.2*s);line(-23*s,5*s,24*s,5*s,'rgba(17,65,68,.65)',1*s);ctx.restore();
    for(let i=0;i<4;i++){const sway=Math.sin(game.tick*11+i*2)*9*s;ellipse((-18+i*11)*s+sway,10*s+i%2*4*s,2*s,1.5*s,'rgba(200,255,235,.67)')}
    // bent legs, stance and suit
    line(-5*s,-21*s,-17*s,-5*s,'#e9b18f',5*s);line(-17*s,-5*s,7*s,1*s,'#e9b18f',5*s);line(7*s,-21*s,17*s,-9*s,'#e9b18f',5*s);line(17*s,-9*s,-8*s,-1*s,'#e9b18f',5*s);
    path([[-10*s,-48*s],[10*s,-48*s],[13*s,-26*s],[4*s,-20*s],[-10*s,-25*s],[-14*s,-35*s]],'#173b4c','#5bd0b5',1*s);
    // jacket highlights and arms
    line(-9*s,-43*s,-24*s,-31*s,'#e5ad8b',5*s);line(-24*s,-31*s,-29*s,-37*s,'#e5ad8b',4*s);
    line(9*s,-43*s,24*s,-52*s,'#e5ad8b',5*s);line(24*s,-52*s,31*s,-49*s,'#e5ad8b',4*s);
    line(-4*s,-43*s,5*s,-42*s,'#a8f0d7',2*s);
    // head and flowing dark hair
    ellipse(0,-57*s,8*s,9*s,'#e9b38e');
    path([[-8*s,-61*s],[-6*s,-69*s],[1*s,-72*s],[9*s,-67*s],[9*s,-58*s],[4*s,-63*s],[-2*s,-63*s],[-8*s,-57*s]],'#27263a');
    path([[6*s,-63*s],[14*s,-55*s],[21*s,-42*s],[13*s,-46*s],[9*s,-55*s],[3*s,-60*s]],'#29263a');
    line(-2*s,-58*s,2*s,-58*s,'#472e35',.8*s);
    // facial highlight, shoulder light
    ellipse(-3*s,-60*s,1.3*s,1.3*s,'#fff0ce');ellipse(-8*s,-43*s,2*s,3*s,'#ffca91');
    ctx.restore();
  }
  function drawStorm(){
    if(game.distance>TOTAL-440){const intensity=.04+.035*Math.sin(game.tick*3);ctx.fillStyle=`rgba(103,64,96,${intensity})`;ctx.fillRect(0,0,W,H);if(Math.sin(game.tick*1.6)>0.985){game.stormFlash=.23}}
    if(game.stormFlash>0){ctx.fillStyle=`rgba(255,219,179,${game.stormFlash*.36})`;ctx.fillRect(0,0,W,H)}
    if(game.gust>0){for(let i=0;i<12;i++){const x=((i*103+game.tick*320)%W),y=(i*67+game.tick*490)%H;line(x,y,x-30,y+14,'rgba(191,255,229,.48)',1+Math.random())}}
  }
  function draw(){
    ctx.save(); if(game.shake>0)ctx.translate(rand(-game.shake,game.shake),rand(-game.shake,game.shake));
    drawBackground(); drawTrack(); drawObjects(); drawRider(); drawStorm(); ctx.restore();
  }
  function frame(now){const dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
})();
