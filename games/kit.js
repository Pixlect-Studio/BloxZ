/* ===== BloxZ game kit =====
   Shared helpers for the plug-in games in /games:
   - BZK.tex(name,rx,ry): small procedural canvas textures (grass, asphalt, sidewalk, metal, lava, plate)
   - BZK.reg(id,meta,G): registers a game in the TYC plug-in protocol + GAMES library + "New Games" row
   - BZK.shake(a): camera shake, BZK.engine(on,speed): engine hum
   Games keep using the shared walking engine (step / plats); rectangular colliders get b.hx / b.hz. */
(function(){
'use strict';
if(typeof THREE==='undefined'||typeof GAMES==='undefined')return;
window.TYC=window.TYC||{};

/* ---------- procedural textures ---------- */
const cache={},src={};
const rnd=(a,b)=>a+Math.random()*(b-a);
function canvas(n,fn){const c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n);return c}
function noise(x,n,base,amt,count,size){x.fillStyle=base;x.fillRect(0,0,n,n);for(let i=0;i<count;i++){const v=Math.floor(rnd(-amt,amt));x.fillStyle=v>0?'rgba(255,255,255,'+(v/255)+')':'rgba(0,0,0,'+(-v/255)+')';const s=rnd(size*.5,size*1.5);x.fillRect(rnd(0,n),rnd(0,n),s,s)}}
const BUILD={
 grass:()=>canvas(128,(x,n)=>{noise(x,n,'#ffffff',38,1400,2);for(let i=0;i<260;i++){x.strokeStyle='rgba(40,90,30,'+rnd(.08,.22)+')';const a=rnd(0,n),b=rnd(0,n);x.beginPath();x.moveTo(a,b);x.lineTo(a+rnd(-2,2),b-rnd(3,6));x.stroke()}}),
 asphalt:()=>canvas(128,(x,n)=>{noise(x,n,'#ffffff',34,2600,1.6);for(let i=0;i<6;i++){x.strokeStyle='rgba(0,0,0,.12)';x.lineWidth=rnd(.5,1.4);x.beginPath();let a=rnd(0,n),b=rnd(0,n);x.moveTo(a,b);for(let k=0;k<5;k++){a+=rnd(-14,14);b+=rnd(-14,14);x.lineTo(a,b)}x.stroke()}}),
 sidewalk:()=>canvas(128,(x,n)=>{noise(x,n,'#ffffff',18,900,2);x.strokeStyle='rgba(0,0,0,.22)';x.lineWidth=2;for(let i=0;i<=n;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i,n);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(n,i);x.stroke()}}),
 metal:()=>canvas(128,(x,n)=>{noise(x,n,'#ffffff',16,700,3);x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=2;x.strokeRect(1,1,n-2,n-2);x.fillStyle='rgba(0,0,0,.3)';for(const [a,b] of [[8,8],[n-8,8],[8,n-8],[n-8,n-8]]){x.beginPath();x.arc(a,b,3,0,7);x.fill()}}),
 plate:()=>canvas(128,(x,n)=>{noise(x,n,'#ffffff',14,600,3);x.strokeStyle='rgba(0,0,0,.16)';x.lineWidth=3;x.strokeRect(2,2,n-4,n-4)}),
 stone:()=>canvas(128,(x,n)=>{noise(x,n,'#ffffff',30,1600,3);x.strokeStyle='rgba(0,0,0,.2)';x.lineWidth=2;for(let r=0;r<4;r++){const y=r*32;x.beginPath();x.moveTo(0,y);x.lineTo(n,y);x.stroke();for(let c=0;c<3;c++){const xx=c*48+(r%2)*24;x.beginPath();x.moveTo(xx,y);x.lineTo(xx,y+32);x.stroke()}}}),
 lava:()=>canvas(128,(x,n)=>{x.fillStyle='#ff6a00';x.fillRect(0,0,n,n);for(let i=0;i<70;i++){const g=x.createRadialGradient(0,0,0,0,0,1);const a=rnd(0,n),b=rnd(0,n),r=rnd(5,18);const gr=x.createRadialGradient(a,b,0,a,b,r);gr.addColorStop(0,'rgba(255,240,120,.9)');gr.addColorStop(1,'rgba(255,240,120,0)');x.fillStyle=gr;x.fillRect(a-r,b-r,r*2,r*2)}for(let i=0;i<40;i++){x.fillStyle='rgba(90,20,0,'+rnd(.2,.5)+')';x.beginPath();x.arc(rnd(0,n),rnd(0,n),rnd(3,10),0,7);x.fill()}})
};
function tex(name,rx,ry){rx=rx||1;ry=ry==null?rx:ry;const k=name+'|'+rx+'|'+ry;if(cache[k])return cache[k];
 const c=src[name]||(src[name]=(BUILD[name]||BUILD.plate)());const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return cache[k]=t}

/* ---------- camera shake ---------- */
const SH={a:0};
function shake(a){SH.a=Math.max(SH.a,a)}
function applyShake(dt){if(SH.a>.002){camera.position.x+=(Math.random()-.5)*SH.a;camera.position.y+=(Math.random()-.5)*SH.a;camera.position.z+=(Math.random()-.5)*SH.a;SH.a*=Math.exp(-(dt||.016)*9)}else SH.a=0}

/* ---------- engine hum (WebAudio, follows the game's volume / mute) ---------- */
const EN={ctx:null,o:null,o2:null,g:null,f:null};
function engine(on,speed,boost){
 let v=1;try{v=(typeof muted!=='undefined'&&muted)?0:(typeof vol==='number'?vol:1)}catch(e){}
 if(!on||v<=0){if(EN.g)EN.g.gain.setTargetAtTime(0,EN.ctx.currentTime,.08);return}
 try{if(!EN.ctx){EN.ctx=new(window.AudioContext||window.webkitAudioContext)();EN.o=EN.ctx.createOscillator();EN.o2=EN.ctx.createOscillator();EN.f=EN.ctx.createBiquadFilter();EN.g=EN.ctx.createGain();
   EN.o.type='sawtooth';EN.o2.type='square';EN.f.type='lowpass';EN.f.frequency.value=700;EN.g.gain.value=0;EN.o.connect(EN.f);EN.o2.connect(EN.f);EN.f.connect(EN.g);EN.g.connect(EN.ctx.destination);EN.o.start();EN.o2.start()}
  if(EN.ctx.state==='suspended')EN.ctx.resume();
  const s=Math.min(1,Math.abs(speed)/50),t=EN.ctx.currentTime,f=48+s*120+(boost?25:0);
  EN.o.frequency.setTargetAtTime(f,t,.08);EN.o2.frequency.setTargetAtTime(f*.5,t,.08);EN.f.frequency.setTargetAtTime(500+s*1400,t,.1);EN.g.gain.setTargetAtTime((.018+s*.03)*v,t,.1)}catch(e){}
}

/* ---------- rectangular colliders for the shared walking engine ---------- */
function fixRects(){for(const b of plats)if(b.hx){const hx=b.hx,hz=b.hz||b.hx;b.minx=b.cx-hx;b.maxx=b.cx+hx;b.minz=b.cz-hz;b.maxz=b.cz+hz}}
function box(x,z,hx,hz,top,th,mesh){return {mesh:mesh||new THREE.Object3D(),i:-1,hs:Math.max(hx,hz),hx,hz,th,cp:false,last:false,bx:x,by:top,bz:z,cx:x,cy:top-th/2,cz:z,dx:0,dy:0,dz:0,mv:null,dirx:1,dirz:0,minx:x-hx,maxx:x+hx,minz:z-hz,maxz:z+hz,top,bot:top-th}}
function spawn(x,y,z,yw,d){px=x;py=y;pz=z;vx=vy=vz=0;standing=null;ground_=false;yaw=yw||0;pitch=.32;dist=d||14;zoomT=d||14;av.position.set(px,py,pz);av.visible=true}
function canEarn(){return typeof earn==='function'&&!(typeof guestMode!=='undefined'&&guestMode)}

/* ---------- registration ---------- */
const ICONS={},KIT=[];
function reg(id,meta,G){
 TYC[id]={
  lobby(){MPG.lobby(id,meta.name,{sky:meta.sky,stars:meta.stars||0,sun:meta.sun,hint:meta.hint},()=>{G.g.visible=true;SH.a=0;G.reset();if(meta.fog){scene.fog.near=meta.fog[0];scene.fog.far=meta.fog[1]}})},
  step(dt){fixRects();G.step(dt)},
  respawn(){(G.respawn||G.reset)()},
  cam(dt){if(G.cam)G.cam(dt);applyShake(dt)},
  hide(){engine(false);MPG.hide(G.g);if(G.clear)G.clear()},
  acts:meta.acts,dbg:G.state||(()=>null)
 };
 const entry={id,name:meta.name,genre:meta.genre,ok:1,c:meta.c,desc:meta.desc};
 if(meta.first)GAMES.unshift(entry);else GAMES.push(entry);
 // our games lead the "New Games" row, in registration order
 KIT.push(id);window.BZ_NEW=[...KIT,...(window.BZ_NEW||[]).filter(x=>!KIT.includes(x))];
 if(meta.icon)ICONS[id]=meta.icon;
 if(typeof refresh==='function')refresh();
}
/* custom card art for the plug-in games */
function paintIcons(){for(const id in ICONS)document.querySelectorAll(".gc[data-id='"+id+"'] .gi").forEach(e=>{if(e._bzk!==ICONS[id]){e.innerHTML=ICONS[id];e._bzk=ICONS[id]}})}
if(typeof refresh==='function'){const _r=refresh;refresh=function(){const v=_r.apply(this,arguments);try{paintIcons()}catch(e){}return v}}
if(typeof openGame==='function'){const _o=openGame;openGame=function(id){const v=_o.apply(this,arguments);try{if(ICONS[id]){const th=document.querySelector('#t-game .th');if(th&&!th.querySelector('.bzkIco')){th.insertAdjacentHTML('beforeend',"<b class='gi bzkIco' style='position:absolute;inset:18%;display:block'>"+ICONS[id]+'</b>')}}else document.querySelectorAll('#t-game .bzkIco').forEach(e=>e.remove())}catch(e){}return v}}

window.BZK={tex,reg,shake,engine,box,spawn,canEarn,fixRects};
})();
