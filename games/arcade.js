/* ===== BloxZ arcade pack: METEOR MAYHEM + COIN CRAZE =====
   Plug-in games: register through games/kit.js (TYC protocol + GAMES library). Both use the shared walking engine (step). */
(function(){
'use strict';
if(typeof BZK==='undefined'||typeof THREE==='undefined')return;
const TXL={tex:BZK.tex},shake=BZK.shake;
const rnd=(a,b)=>a+Math.random()*(b-a);
const mat=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
function plat(x,z,hx,hz,top,th,vis){const b={mesh:vis||new THREE.Object3D(),i:-1,hs:Math.max(hx,hz),hx,hz,th,cp:false,last:false,bx:x,by:top,bz:z,cx:x,cy:top-th/2,cz:z,dx:0,dy:0,dz:0,mv:null,dirx:1,dirz:0,minx:x-hx,maxx:x+hx,minz:z-hz,maxz:z+hz,top,bot:top-th};return b}
function best(k){try{return +localStorage.getItem(k)||0}catch(e){return 0}}
function finish(title,txt){document.querySelector('#win h2').textContent=title;$('winTxt').textContent=txt;setState('win')}
function walkerSpawn(x,y,z,yw){BZK.spawn(x,y,z,yw,14)}

/* =================== METEOR MAYHEM =================== */
{
const g=new THREE.Group();g.visible=false;scene.add(g);
const A=30,list=[];
{const lava=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshBasicMaterial({color:0xff5a1f,map:TXL.tex('lava',40)}));lava.rotation.x=-Math.PI/2;lava.position.y=-9;g.add(lava);
 const fl=new THREE.Group(),top=new THREE.Mesh(boxGeo,mat(0x9aa4b0,{map:TXL.tex('metal',10)}));top.scale.set(A*2,4,A*2);top.receiveShadow=true;fl.add(top);
 const rimM=mat(0xffb300,{emissive:0x553300});for(const [x,z,w,d] of [[0,-A,A*2+.6,.6],[0,A,A*2+.6,.6],[-A,0,.6,A*2+.6],[A,0,.6,A*2+.6]]){const rim=new THREE.Mesh(boxGeo,rimM);rim.scale.set(w,.3,d);rim.position.set(x,2.05,z);fl.add(rim)}
 const f=plat(0,0,A,A,0,4,fl);g.add(fl);list.push(f);
 for(const [x,z,h] of [[-16,-16,3],[16,-16,4.5],[-16,16,4.5],[16,16,3],[9,7,2],[0,-22,6],[0,22,6],[-22,0,7.5],[22,0,7.5]]){const m=new THREE.Mesh(boxGeo,mat(0x5d6b7a,{map:TXL.tex('metal',1,Math.max(1,Math.round(h/4)))}));m.scale.set(5,h,5);m.castShadow=m.receiveShadow=true;g.add(m);list.push(plat(x,z,2.5,2.5,h,h,m))}}
const rockGeo=new THREE.IcosahedronGeometry(1,0),rockMat=mat(0x4e342e,{emissive:0xff3d00,emissiveIntensity:.55}),trailMat=new THREE.MeshBasicMaterial({color:0xffa000,transparent:true,opacity:.55});
const ringGeo=new THREE.RingGeometry(.8,1,28);
const mets=[];
function getMet(){let m=mets.find(k=>!k.on);if(!m){const r=new THREE.Mesh(rockGeo,rockMat);r.castShadow=true;const tr=new THREE.Mesh(new THREE.ConeGeometry(.9,4,10),trailMat);tr.position.y=2.4;r.add(tr);const sh=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0xff1744,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));sh.rotation.x=-Math.PI/2;g.add(r,sh);m={r,sh};mets.push(m)}return m}
const bursts=[];
function boom(x,y,z,s){for(let i=0;i<10;i++){let b=bursts.find(k=>!k.on);if(!b){if(bursts.length>120)break;const m=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:0xff9100,transparent:true}));g.add(m);b={m};bursts.push(b)}
 b.on=true;b.m.visible=true;b.m.position.set(x,y+.5,z);b.vx=rnd(-8,8)*s;b.vy=rnd(4,12);b.vz=rnd(-8,8)*s;b.l=b.L=rnd(.4,.8);b.m.material.color.set(Math.random()<.5?0xff9100:0x6d4c41);b.m.scale.setScalar(rnd(.4,.9)*s)}}
const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.8,0),mat(0x00e5ff,{emissive:0x00838f}));g.add(gem);
function groundAt(x,z){let y=null;for(const b of list){if(x>=b.minx&&x<=b.maxx&&z>=b.minz&&z<=b.maxz)y=Math.max(y===null?-1e9:y,b.top)}return y===null?-9:y}
let M=null;const DUR=90;
function placeGem(){const b=list[Math.floor(rnd(0,list.length))];M.gx=b.cx+(b===list[0]?rnd(-A+3,A-3):0);M.gz=b.cz+(b===list[0]?rnd(-A+3,A-3):0);M.gy=groundAt(M.gx,M.gz)+1.3;gem.position.set(M.gx,M.gy,M.gz)}
function reset(){M={t:0,lives:3,inv:0,spawn:1.5,gems:0,falls:falls};mets.forEach(m=>{m.on=false;m.r.visible=m.sh.visible=false});bursts.forEach(b=>{b.on=false;b.m.visible=false});
 vgWalk(true,list);cpIdx=0;walkerSpawn(0,.05,8,0);placeGem();
 $('hint').innerHTML='<span class="panel"><kbd>WASD</kbd> move · <kbd>Space</kbd> jump · <kbd>Shift</kbd> sprint · dodge the red rings · grab 💎 · survive 90s</span>';
 toast('☄️ Meteors incoming — watch the red rings!','rgba(200,60,30,.9)');hud()}
function lose(why){if(M.inv>0)return;M.lives--;M.inv=1.6;flash('#ff3b3b');shake(.5);beep(180,70,.3,'sawtooth',.06);toast(why+' · '+M.lives+' '+(M.lives===1?'life':'lives')+' left','rgba(200,60,60,.9)');
 if(M.lives<=0){const sc=Math.floor(M.t)+M.gems*5,bs=Math.max(best('blox-meteor-best'),sc);LS('blox-meteor-best',bs);finish('☄️ GAME OVER','You lasted '+M.t.toFixed(1)+'s and grabbed '+M.gems+' gems · Score '+sc+' · Best '+bs)}}
function stepM(dt){
 step(dt);M.t+=dt;if(M.inv>0){M.inv-=dt;av.visible=Math.floor(M.inv*12)%2===0}else av.visible=true;
 if(falls!==M.falls){M.falls=falls;M.inv=0;lose('Into the lava!');if(state!=='play')return}
 const wave=1+Math.floor(M.t/20);
 M.spawn-=dt;if(M.spawn<=0){M.spawn=Math.max(.22,1.25-M.t*.012);const n=M.t>45?2:1;
  for(let k=0;k<n;k++){const m=getMet(),aim=Math.random()<.45;m.x=aim?px+vx*.9+rnd(-2,2):rnd(-A+1,A-1);m.z=aim?pz+vz*.9+rnd(-2,2):rnd(-A+1,A-1);m.x=clamp(m.x,-A,A);m.z=clamp(m.z,-A,A);
   m.s=rnd(1.1,1.6)+Math.min(1.4,M.t/60);m.gy=groundAt(m.x,m.z);m.y=m.gy+55;m.vy=-rnd(26,32)-M.t*.1;m.on=true;m.r.visible=m.sh.visible=true;m.r.scale.setScalar(m.s);m.sh.scale.setScalar(m.s*2.2);m.sh.position.set(m.x,m.gy+.06,m.z)}}
 for(const m of mets){if(!m.on)continue;m.y+=m.vy*dt;m.r.position.set(m.x,m.y,m.z);m.r.rotation.x+=dt*4;m.r.rotation.z+=dt*3;
  const k=clamp(1-(m.y-m.gy)/55,0,1);m.sh.material.opacity=.25+k*.7;m.sh.scale.setScalar(m.s*(2.2+(1-k)*.8));
  if(m.y<=m.gy+m.s*.6){m.on=false;m.r.visible=m.sh.visible=false;boom(m.x,m.gy,m.z,m.s/1.3);const d=Math.hypot(px-m.x,pz-m.z);
   if(d<14)shake(Math.min(.5,(14-d)/22));if(d<22)beep(110,40,.25,'sawtooth',.03*(1-d/22));
   if(d<m.s*2.2&&Math.abs(py-m.gy)<3.5){vy=12;vx+=(px-m.x)/(d||1)*10;vz+=(pz-m.z)/(d||1)*10;ground_=false;standing=null;lose('Direct hit!')}}}
 for(const b of bursts){if(!b.on)continue;b.l-=dt;if(b.l<=0){b.on=false;b.m.visible=false;continue}b.vy-=30*dt;b.m.position.x+=b.vx*dt;b.m.position.y+=b.vy*dt;b.m.position.z+=b.vz*dt;b.m.material.opacity=b.l/b.L}
 gem.rotation.y+=dt*3;gem.position.y=M.gy+Math.sin(M.t*4)*.2;
 if(Math.hypot(px-M.gx,pz-M.gz)<1.8&&Math.abs(py+1-M.gy)<2.2){M.gems++;beep(900,1500,.12,'triangle',.05);if(M.gems%5===0&&M.lives<3){M.lives++;toast('❤ Extra life! ('+M.gems+' gems)','rgba(220,40,90,.9)')}else toast('💎 Gem '+M.gems+(M.lives<3?' · '+(5-M.gems%5)+' more for a life':''));placeGem()}
 if(state==='play'&&M.t>=DUR){const sc=DUR+M.gems*5,bs=Math.max(best('blox-meteor-best'),sc);LS('blox-meteor-best',bs);if(BZK.canEarn()){try{earn(20)}catch(e){}}finish('☄️ YOU SURVIVED!','90 seconds of meteors with '+M.lives+' '+(M.lives===1?'life':'lives')+' left · '+M.gems+' gems · Score '+sc+' · Best '+bs+' · +20 BuxZ');return}
 hud(wave);
}
function hud(w){$('zone').textContent='METEOR MAYHEM · Wave '+(w||1);$('h').textContent='Lives '+'❤'.repeat(Math.max(0,M.lives))+'♡'.repeat(Math.max(0,3-M.lives));$('cps').textContent='Gems 💎 '+M.gems;$('tm').textContent='Survive '+Math.max(0,Math.ceil(DUR-M.t))+'s';$('dc').textContent='Best score '+best('blox-meteor-best');$('fill').style.width=clamp(M.t/DUR*100,0,100)+'%'}
BZK.reg('meteor',{name:'METEOR MAYHEM',genre:'Survival',c:['#ff6d00','#3e0b0b'],sky:0x2a0f12,stars:.4,sun:.8,fog:[40,200],
 icon:`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M86 8 L44 50" stroke="#ffb300" stroke-width="12" stroke-linecap="round" opacity=".55"/><path d="M80 14 L48 46" stroke="#fff3c4" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="56" r="17" fill="#6d4c41" stroke="rgba(15,18,35,.5)" stroke-width="2"/><circle cx="34" cy="52" r="4" fill="#4e342e"/><circle cx="45" cy="62" r="3" fill="#4e342e"/><ellipse cx="44" cy="88" rx="30" ry="6" fill="none" stroke="#ff1744" stroke-width="4"/><rect x="10" y="84" width="80" height="8" fill="#ff6a00" opacity=".5"/></svg>`,
 hint:'<kbd>WASD</kbd> move · <kbd>Space</kbd> jump · <kbd>Shift</kbd> sprint · dodge the red rings · 5 💎 = extra life · survive 90s',
 desc:'Meteors rain onto a metal arena above a lava sea. Watch the red warning rings, dodge the impacts, hop onto the pillars and grab gems (every 5 gems wins back a life). Survive 90 seconds with your 3 lives — it gets faster every wave.'},
{g,reset,step:stepM,respawn(){walkerSpawn(0,.05,8,0)},clear(){mets.forEach(m=>{m.on=false;m.r.visible=m.sh.visible=false})}});
}

/* =================== COIN CRAZE =================== */
{
const g=new THREE.Group();g.visible=false;scene.add(g);
const list=[],coins=[],isl=[];
const coinGeo=new THREE.CylinderGeometry(.6,.6,.16,18),coinMat=mat(0xffd54a,{emissive:0x7a5200});
function island(x,z,s,top,opt){opt=opt||{};const th=2,gr=new THREE.Group();
 const grass=new THREE.Mesh(boxGeo,mat(opt.pad?0xff4081:opt.mv?0x7c4dff:0x6cc24a,{map:TXL.tex(opt.pad?'plate':'grass',2),emissive:opt.pad?0x5a0f2e:0}));grass.scale.set(s*2,.6,s*2);grass.position.y=th/2-.3;grass.receiveShadow=grass.castShadow=true;
 const dirt=new THREE.Mesh(boxGeo,mat(0x8d6e63,{map:TXL.tex('stone',1)}));dirt.scale.set(s*2-.2,th-.6,s*2-.2);dirt.position.y=-.3;
 const cone=new THREE.Mesh(new THREE.ConeGeometry(s*1.15,s*1.6,6),mat(0x6d4c41));cone.rotation.x=Math.PI;cone.position.y=-th/2-s*.8;
 gr.add(grass,dirt,cone);g.add(gr);const b=plat(x,z,s,s,top,th,gr);if(opt.pad)b.pad=1;if(opt.mv)b.mv=opt.mv;b.isl=true;list.push(b);isl.push(b);return b}
function coinAt(b,ox,oy,oz){const m=new THREE.Mesh(coinGeo,coinMat);m.rotation.x=Math.PI/2;m.castShadow=true;g.add(m);coins.push({m,b,ox,oy,oz,got:false})}
// course: a winding chain of floating islands with pads and movers
{let x=0,z=0,y=0,a=0,s=6;const st=island(0,0,6,0);coinAt(st,0,1.4,3);
 for(let i=1;i<30;i++){a+=rnd(-.9,.9);const ns=rnd(2.6,4.6),gap=rnd(2.6,4.6);const pad=i%7===3,mv=i%6===5;
  const dy=pad?rnd(-1,0):rnd(-1.4,1.5);x+=Math.cos(a)*(s+ns+gap);z+=Math.sin(a)*(s+ns+gap);
  const prevPad=isl[isl.length-1].pad;y=Math.max(0,y+(prevPad?rnd(2.4,3.2):dy));
  const b=island(x,z,ns,y,{pad,mv:mv?{t:i%2?'r':'y',amp:i%2?2.6:1.4,sp:1.1,ph:i}:null});if(mv&&i%2){b.dirx=-Math.sin(a);b.dirz=Math.cos(a)}
  coinAt(b,0,1.4,0);if(ns>3.4){coinAt(b,ns*.55,1.4,ns*.55);coinAt(b,-ns*.55,1.4,-ns*.55)}
  if(pad)coinAt(b,0,5.5,0);
  s=ns}
 const fin=island(x+Math.cos(a)*(s+7+3),z+Math.sin(a)*(s+7+3),7,y,{});for(let k=0;k<6;k++)coinAt(fin,Math.cos(k)*4,1.4,Math.sin(k)*4);
 const tro=new THREE.Mesh(new THREE.CylinderGeometry(.8,1.2,2.4,10),mat(0xffd700,{emissive:0x6a5200}));tro.position.y=2.2;fin.mesh.add(tro);
}
const TOTAL=coins.length;
let K=null;
function reset(){K={t:0,got:0,falls:falls,last:0};coins.forEach(c=>{c.got=false;c.m.visible=true});
 vgWalk(true,list);cpIdx=0;time=0;list.forEach(b=>updPlat(b,0));walkerSpawn(0,.05,0,-Math.PI/2);
 $('hint').innerHTML='<span class="panel"><kbd>WASD</kbd> move · <kbd>Space</kbd> jump · <kbd>Shift</kbd> sprint · pink pads launch you · grab every coin!</span>';
 toast('🪙 Grab all '+TOTAL+' coins as fast as you can!');hud()}
function stepK(dt){
 step(dt);K.t+=dt;
 if(standing&&standing.isl){const i=plats.indexOf(standing);if(i>=0&&!standing.mv&&!standing.pad)cpIdx=i}
 if(falls!==K.falls){K.falls=falls}
 for(const c of coins){if(c.got)continue;const b=c.b,x=b.cx+c.ox,y=b.top+c.oy,z=b.cz+c.oz;c.m.position.set(x,y+Math.sin(K.t*3+c.ox)*.15,z);c.m.rotation.z+=dt*3;
  if(Math.hypot(px-x,pz-z)<1.5&&Math.abs(py+1-y)<1.8){c.got=true;c.m.visible=false;K.got++;beep(1000+K.got*12,1500+K.got*12,.08,'triangle',.04);if(K.got%10===0)toast('🪙 '+K.got+'/'+TOTAL)}}
 if(K.got>=TOTAL&&state==='play'){const b0=best('blox-coin-best'),bs=b0?Math.min(b0,K.t):K.t;LS('blox-coin-best',bs.toFixed(2));if(BZK.canEarn()){try{earn(25)}catch(e){}}const medal=K.t<75?'🥇 Gold':K.t<110?'🥈 Silver':'🥉 Bronze';finish('🪙 COIN MASTER!',medal+' — all '+TOTAL+' coins in '+K.t.toFixed(2)+'s with '+(falls-K.base0||0)+' falls · Best '+bs.toFixed(2)+'s · +25 BuxZ');return}
 hud();
}
function hud(){$('zone').textContent='COIN CRAZE · Sky Islands';$('h').textContent='Coins 🪙 '+K.got+' / '+TOTAL;$('cps').textContent='Island checkpoint saved';$('tm').textContent='Time '+K.t.toFixed(1)+'s';const b=best('blox-coin-best');$('dc').textContent='Best '+(b?b.toFixed(2)+'s':'—');$('fill').style.width=(K.got/TOTAL*100)+'%'}
BZK.reg('coin',{name:'COIN CRAZE',genre:'Parkour',c:['#ffd54a','#4fc3f7'],sky:0x8fd3ff,stars:0,sun:.95,fog:[80,320],
 icon:`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M14 66 h34 l-8 20 h-18 z" fill="#6d4c41"/><rect x="12" y="58" width="38" height="10" rx="3" fill="#6cc24a" stroke="rgba(15,18,35,.5)" stroke-width="2"/><path d="M58 50 h30 l-7 16 h-16 z" fill="#6d4c41"/><rect x="56" y="43" width="34" height="9" rx="3" fill="#ff4081" stroke="rgba(15,18,35,.5)" stroke-width="2"/>${[[31,44],[73,28],[50,20]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="#ffd54a" stroke="#b8860b" stroke-width="3"/><rect x="${x-1.5}" y="${y-5}" width="3" height="10" fill="#b8860b"/>`).join('')}</svg>`,
 hint:'<kbd>WASD</kbd> move · <kbd>Space</kbd> jump · <kbd>Shift</kbd> sprint · pink pads launch you · grab every coin! (gold under 75s)',
 desc:'Hop across a winding chain of floating sky islands and collect every coin as fast as you can. Pink pads launch you high, purple islands move, and every island you land on becomes your checkpoint. Beat 75 seconds for gold.'},
{g,reset:()=>{reset();K.base0=falls},step:stepK,respawn(){spawnAt(plats[cpIdx]);py+=.05}});
}
})();
