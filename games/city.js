/* ===== BLOX CITY — open-world crime sandbox =====
   Plug-in game for BloxZ: registers through games/kit.js (TYC plug-in protocol + GAMES library).
   Walk the streets, jack any car (E), run delivery jobs, grab cash, and shake off the police. */
(function(){
'use strict';
if(typeof BZK==='undefined'||typeof THREE==='undefined')return;
const TXL={tex:BZK.tex},shake=BZK.shake;

const P=56,NR=3,RW=14,LO=3.4,E=NR*P+RW/2,LOOK=10;
const g=new THREE.Group();g.visible=false;scene.add(g);
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
const mat=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));

/* ---------- textures ---------- */
function winCanvas(wall,lit,dark){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 x.fillStyle=wall;x.fillRect(0,0,256,256);
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const on=Math.random()<.38;x.fillStyle=on?lit:dark;x.fillRect(i*32+6,j*32+7,20,17);
  if(on){x.fillStyle='rgba(255,255,255,.25)';x.fillRect(i*32+6,j*32+7,20,4)}
 }
 x.fillStyle=wall;x.fillRect(0,0,6,6);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
const BMATS=[['#3d4452','#ffd98a','#1a1f2a'],['#6b5a4e','#ffe9b8','#2a2320'],['#2b3a4a','#9fe8ff','#142030'],['#55606b','#fff3c4','#22282e'],['#4a2f3a','#ffb0c8','#221419']].map(a=>{const t=winCanvas(...a);return mat(0xffffff,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.42})});
function bldGeo(w,h,d){
 const geo=new THREE.BoxGeometry(w,h,d),uv=geo.attributes.uv,S=26;
 // faces: +x,-x,+y,-y,+z,-z (4 verts each)
 const dims=[[d,h],[d,h],[0,0],[0,0],[w,h],[w,h]];
 for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;const [a,b]=dims[f];
  if(a===0){uv.setXY(i,.005,.995)}else uv.setXY(i,uv.getX(i)*a/S,uv.getY(i)*b/S)}
 uv.needsUpdate=true;return geo;
}

/* ---------- ground, roads, blocks ---------- */
{const gr=new THREE.Mesh(new THREE.PlaneGeometry(900,900),mat(0x6f9a5a,{map:TXL.tex('grass',110)}));gr.rotation.x=-Math.PI/2;gr.position.y=-.06;gr.receiveShadow=true;g.add(gr);
 const as=new THREE.Mesh(new THREE.PlaneGeometry(E*2+8,E*2+8),mat(0x6d737c,{map:TXL.tex('asphalt',36)}));as.rotation.x=-Math.PI/2;as.position.y=.01;as.receiveShadow=true;g.add(as);}
const blds=[],walk=[];
function colBox(x,z,hx,hz,h){const o=new THREE.Object3D();const b={mesh:o,i:-1,hs:Math.max(hx,hz),hx,hz,th:h,cp:false,last:false,bx:x,by:h,bz:z,cx:x,cy:h-h/2,cz:z,dx:0,dy:0,dz:0,mv:null,dirx:1,dirz:0,minx:x-hx,maxx:x+hx,minz:z-hz,maxz:z+hz,top:h,bot:0};return b}
walk.push(colBox(0,0,460,460,4));walk[0].bot=-4;walk[0].top=0;walk[0].by=0;walk[0].th=4;
const DIST=['Westside','Old Town','Harbor','Midtown','Downtown','Uptown'];
const parks=new Set(['0,4','2,1','4,3','5,0','1,5']);
const treeSpots=[],lampSpots=[];
const swMat=mat(0xc3c7cd,{map:TXL.tex('sidewalk',10)}),plotMat=mat(0x9aa0a8,{map:TXL.tex('plate',5)}),parkMat=mat(0x7fbf5c,{map:TXL.tex('grass',6)});
for(let bi=0;bi<6;bi++)for(let bj=0;bj<6;bj++){
 const cx=(bi-2.5)*P,cz=(bj-2.5)*P,park=parks.has(bi+','+bj);
 const sw=new THREE.Mesh(boxGeo,swMat);sw.scale.set(42,.16,42);sw.position.set(cx,.0,cz);sw.receiveShadow=true;g.add(sw);
 const pl=new THREE.Mesh(boxGeo,park?parkMat:plotMat);pl.scale.set(36,.18,36);pl.position.set(cx,.01,cz);pl.receiveShadow=true;g.add(pl);
 for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])lampSpots.push([cx+sx*19.6,cz+sz*19.6]);
 if(park){for(let k=0;k<9;k++)treeSpots.push([cx+rnd(-15,15),cz+rnd(-15,15),rnd(.8,1.3)]);
  const f=new THREE.Mesh(new THREE.CylinderGeometry(4,4.4,.9,20),mat(0xd8d2c4));f.position.set(cx,.45,cz);g.add(f);
  const w=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,.2,20),mat(0x4fc3f7,{emissive:0x0b4f6c}));w.position.set(cx,.85,cz);g.add(w);
  walk.push(colBox(cx,cz,4,4,.9));continue}
 const core=Math.max(Math.abs(bi-2.5),Math.abs(bj-2.5));
 const hmin=core<1?38:core<2?18:8,hmax=core<1?95:core<2?46:24;
 const lay=pick(core<1?[1,1,2]:[1,2,4,4]);
 const parts=lay===1?[[0,0,34,34]]:lay===2?(Math.random()<.5?[[-9,0,16,34],[9,0,16,34]]:[[0,-9,34,16],[0,9,34,16]]):[[-9,-9,16,16],[9,-9,16,16],[-9,9,16,16],[9,9,16,16]];
 for(const [ox,oz,w,d] of parts){
  const h=Math.round(rnd(hmin,hmax)),x=cx+ox,z=cz+oz;
  const m=new THREE.Mesh(bldGeo(w,h,d),pick(BMATS));m.position.set(x,h/2,z);m.castShadow=m.receiveShadow=true;g.add(m);
  const cap=new THREE.Mesh(boxGeo,mat(0x2a2e35));cap.scale.set(w+.6,.6,d+.6);cap.position.set(x,h+.3,z);g.add(cap);
  if(Math.random()<.7){const ac=new THREE.Mesh(boxGeo,mat(0x9aa3ad));ac.scale.set(rnd(2,4),rnd(1.2,2.4),rnd(2,4));ac.position.set(x+rnd(-w/4,w/4),h+1.2,z+rnd(-d/4,d/4));g.add(ac)}
  if(h>70){const an=new THREE.Mesh(boxGeo,mat(0xdddddd));an.scale.set(.3,12,.3);an.position.set(x,h+6,z);g.add(an);const bl=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:0xff2a2a}));bl.scale.set(.7,.7,.7);bl.position.set(x,h+12.2,z);g.add(bl)}
  const b=colBox(x,z,w/2,d/2,h);blds.push(b);walk.push(b);
 }
}
/* lane dashes, crossings, lamps, trees (instanced) */
{const dm=new THREE.InstancedMesh(boxGeo,new THREE.MeshBasicMaterial({color:0xf4f1e6}),2000),M=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3();let n=0;
 for(let r=-NR;r<=NR;r++)for(let k=-NR;k<NR;k++){const a=k*P+RW/2+2,b=(k+1)*P-RW/2-2;
  for(let t=a;t<b;t+=5){
   s.set(2.2,.05,.25);p.set(t+1.1,.04,r*P);M.compose(p,q,s);dm.setMatrixAt(n++,M);
   s.set(.25,.05,2.2);p.set(r*P,.04,t+1.1);M.compose(p,q,s);dm.setMatrixAt(n++,M);
  }}
 for(let i=-NR;i<=NR;i++)for(let j=-NR;j<=NR;j++)for(const [ax,az] of [[1,0],[0,1]])for(const sd of [-1,1])for(let k=-2;k<=2;k++){
  if(ax)s.set(.7,.05,2.8),p.set(i*P+sd*(RW/2+1.6)*1,.04,j*P+k*2.4);else s.set(2.8,.05,.7),p.set(i*P+k*2.4,.04,j*P+sd*(RW/2+1.6));
  M.compose(p,q,s);if(n<2000)dm.setMatrixAt(n++,M)}
 dm.count=n;g.add(dm);
 const pole=new THREE.InstancedMesh(boxGeo,mat(0x30343b),lampSpots.length),head=new THREE.InstancedMesh(boxGeo,new THREE.MeshBasicMaterial({color:0xfff1b5}),lampSpots.length);
 lampSpots.forEach(([x,z],i)=>{s.set(.3,7,.3);p.set(x,3.5,z);M.compose(p,q,s);pole.setMatrixAt(i,M);s.set(1.1,.35,1.1);p.set(x,7.1,z);M.compose(p,q,s);head.setMatrixAt(i,M)});g.add(pole,head);
 const tr=new THREE.InstancedMesh(boxGeo,mat(0x7a5236),treeSpots.length),lf=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),mat(0x3f9b4a),treeSpots.length);
 treeSpots.forEach(([x,z,k],i)=>{s.set(.7*k,4*k,.7*k);p.set(x,2*k,z);M.compose(p,q,s);tr.setMatrixAt(i,M);s.set(3*k,3.2*k,3*k);p.set(x,5.2*k,z);M.compose(p,q,s);lf.setMatrixAt(i,M)});lf.castShadow=true;g.add(tr,lf);
 // city edge: low walls so cars stay in town
 const wm=mat(0x8a8f96,{map:TXL.tex('stone',20,1)});
 for(const [x,z,w,d] of [[0,-E-2,E*2+8,2],[0,E+2,E*2+8,2],[-E-2,0,2,E*2+8],[E+2,0,2,E*2+8]]){const m=new THREE.Mesh(boxGeo,wm);m.scale.set(w,3,d);m.position.set(x,1.5,z);g.add(m);const b=colBox(x,z,w/2,d/2,3);blds.push(b);walk.push(b)}
}
/* hospital + police station markers (respawn points) */
const HOSP={x:-2.5*P+21+3,z:-.5*P},COPS={x:2.5*P-21-3,z:.5*P},SHOP={x:.5*P,z:-2*P};
/* landmarks: big floating signs + a drive-in repair shop */
function sign(txt,col,x,y,z){if(!(window.TYH&&TYH.mkLabel))return null;const s=TYH.mkLabel(txt,14,3.2,120,'#fff',col);s.position.set(x,y,z);g.add(s);return s}
sign('🏥 HOSPITAL','rgba(200,40,60,.9)',HOSP.x-6,26,HOSP.z);
sign('🚓 POLICE HQ','rgba(30,70,200,.9)',COPS.x+6,26,COPS.z);
sign('🔧 REPAIR · $75','rgba(255,150,0,.92)',SHOP.x,9.2,SHOP.z);
{const pad=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:0xff9800,transparent:true,opacity:.55}));pad.scale.set(9,.05,9);pad.position.set(SHOP.x,.06,SHOP.z);g.add(pad);
 const fr=mat(0x37474f);for(const sz of [-1,1]){const p=new THREE.Mesh(boxGeo,fr);p.scale.set(.6,6.5,.6);p.position.set(SHOP.x,3.25,SHOP.z+sz*7.6);g.add(p)}const top=new THREE.Mesh(boxGeo,fr);top.scale.set(1.2,.8,15.8);top.position.set(SHOP.x,6.6,SHOP.z);g.add(top)}

/* ---------- cars ---------- */
function mkCar(kind){
 const col=kind==='police'?0xf4f6f8:kind==='taxi'?0xffc400:pick([0xe53935,0x1e88e5,0x43a047,0x8e24aa,0xfb8c00,0x263238,0xeceff1,0x00acc1,0x6d4c41,0xc0ca33]);
 const m=ncCarMesh(col,kind==='police'?0x1e2a78:0x222222);g.add(m.g);m.g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 const c={m,kind,mode:'ai',x:0,z:0,h:0,v:0,vx:0,vz:0,kx:0,kz:0,hp:100,ni:0,nj:0,d:0,stuck:0,rev:0,siren:null,smokeT:0};
 if(kind==='police'){const lb=new THREE.Group();const r=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:0xff1a1a})),b=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:0x1a5cff}));r.scale.set(.7,.3,.4);b.scale.set(.7,.3,.4);r.position.x=-.4;b.position.x=.4;lb.add(r,b);lb.position.set(0,1.75,-.2);m.g.add(lb);c.siren=[r,b];
  const dr=new THREE.Mesh(boxGeo,mat(0x1e2a78));dr.scale.set(2.14,.3,1.6);dr.position.set(0,.85,0);m.g.add(dr)}
 if(kind==='taxi'){const s=new THREE.Mesh(boxGeo,mat(0x111111,{emissive:0xffe08a,emissiveIntensity:.6}));s.scale.set(.9,.35,.4);s.position.set(0,1.75,-.2);m.g.add(s)}
 return c;
}
const cars=[];
function placeOnLane(c,ni,nj,d,s){c.ni=ni;c.nj=nj;c.d=d;const [dx,dz]=DIRS[d];c.h=Math.atan2(dx,dz);const rx=Math.cos(c.h),rz=-Math.sin(c.h);c.x=ni*P+dx*s+rx*LO;c.z=nj*P+dz*s+rz*LO;c.v=0;c.vx=c.vz=0}
function validDirs(ni,nj){return [0,1,2,3].filter(d=>Math.abs(ni+DIRS[d][0])<=NR&&Math.abs(nj+DIRS[d][1])<=NR)}
function randLane(c){for(let t=0;t<50;t++){const ni=Math.floor(rnd(-NR,NR+1)),nj=Math.floor(rnd(-NR,NR+1)),ds=validDirs(ni,nj);const d=pick(ds);placeOnLane(c,ni,nj,d,rnd(12,P-14));if(Math.hypot(c.x-px,c.z-pz)>30)return}}
for(let i=0;i<20;i++){const c=mkCar(i%6===0?'taxi':'car');cars.push(c)}
const police=[0,1,2,3].map(()=>{const c=mkCar('police');c.mode='off';c.m.g.visible=false;cars.push(c);return c});

/* ---------- pedestrians ---------- */
const peds=[],PQ=19.3,SKIN=[0xf1c27d,0xe0ac69,0xc68642,0x8d5524,0xffdbac];
function mkPed(){const gr=new THREE.Group(),sk=mat(pick(SKIN)),sh=mat(pick([0xe53935,0x3949ab,0x00897b,0xfdd835,0x6d4c41,0xec407a,0x546e7a,0xffffff])),pa=mat(pick([0x263238,0x1565c0,0x4e342e,0x37474f]));
 const t=new THREE.Mesh(boxGeo,sh);t.scale.set(.9,.9,.5);t.position.y=1.35;const hd=new THREE.Mesh(boxGeo,sk);hd.scale.set(.55,.55,.55);hd.position.y=2.1;
 const l1=new THREE.Mesh(boxGeo,pa),l2=new THREE.Mesh(boxGeo,pa);l1.scale.set(.38,.9,.4);l2.scale.set(.38,.9,.4);l1.position.set(-.22,.45,0);l2.position.set(.22,.45,0);
 const a1=new THREE.Mesh(boxGeo,sk),a2=new THREE.Mesh(boxGeo,sk);a1.scale.set(.25,.8,.3);a2.scale.set(.25,.8,.3);a1.position.set(-.6,1.35,0);a2.position.set(.6,1.35,0);
 gr.add(t,hd,l1,l2,a1,a2);gr.traverse(o=>{if(o.isMesh)o.castShadow=true});g.add(gr);return {g:gr,l1,l2,a1,a2}}
function pedHome(p){let bi,bj;do{bi=Math.floor(rnd(0,6));bj=Math.floor(rnd(0,6))}while(false);p.cx=(bi-2.5)*P;p.cz=(bj-2.5)*P;p.t=rnd(0,8*PQ);p.sp=rnd(1.6,2.8)*(Math.random()<.5?-1:1);p.state='walk';p.ko=0;p.y=0;p.vy=0;p.g.rotation.set(0,0,0)}
function pedPos(p){let t=((p.t%(8*PQ))+8*PQ)%(8*PQ),Q=PQ;if(t<2*Q)return [p.cx-Q+t,p.cz-Q,0];t-=2*Q;if(t<2*Q)return [p.cx+Q,p.cz-Q+t,1];t-=2*Q;if(t<2*Q)return [p.cx+Q-t,p.cz+Q,2];t-=2*Q;return [p.cx-Q,p.cz+Q-t,3]}
for(let i=0;i<30;i++){const p=mkPed();pedHome(p);peds.push(p)}

/* ---------- pickups, markers, fx ---------- */
const cashGeo=new THREE.BoxGeometry(1.1,.6,1.1),cashMat=mat(0x2ecc71,{emissive:0x0f6b36});
const cash=[];
function addCash(x,z,val,temp){let c=cash.find(k=>!k.on&&k.temp===!!temp);if(!c){const m=new THREE.Mesh(cashGeo,cashMat);g.add(m);c={m,temp:!!temp};cash.push(c)}c.x=x;c.z=z;c.val=val;c.on=true;c.t=0;c.m.visible=true;c.m.position.set(x,1,z);return c}
const cashSpots=[];for(let i=-NR;i<NR;i++)for(let j=-NR;j<NR;j++)if((i+j)%2===0)cashSpots.push([(i+.5)*P+(Math.random()<.5?-1:1)*19.6,(j+.5)*P+rnd(-15,15)]);
function beam(col){const gr=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,60,20,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}));b.position.y=30;const r=new THREE.Mesh(new THREE.TorusGeometry(3.2,.25,8,28),new THREE.MeshBasicMaterial({color:col}));r.rotation.x=Math.PI/2;r.position.y=.3;gr.add(b,r);gr.visible=false;g.add(gr);return gr}
const mkPick=beam(0xffd400),mkDrop=beam(0x39ff88);
const arrow=new THREE.Mesh(new THREE.ConeGeometry(.45,1.3,12),new THREE.MeshBasicMaterial({color:0xffd400}));arrow.rotation.x=Math.PI/2;const arrowG=new THREE.Group();arrowG.add(arrow);arrowG.visible=false;g.add(arrowG);
const fx=[];const fxGeo=new THREE.BoxGeometry(1,1,1);
function puff(x,y,z,col,n,sp,life,size){for(let i=0;i<n;i++){let f=fx.find(k=>!k.on);if(!f){if(fx.length>160)return;const m=new THREE.Mesh(fxGeo,new THREE.MeshBasicMaterial({color:col,transparent:true}));g.add(m);f={m};fx.push(f)}
 f.on=true;f.m.visible=true;f.m.material.color.set(col);f.m.material.opacity=1;f.m.position.set(x,y,z);f.vx=rnd(-sp,sp);f.vy=rnd(sp*.3,sp*1.2);f.vz=rnd(-sp,sp);f.life=f.max=life*rnd(.7,1.2);f.s=size*rnd(.6,1.3);f.m.scale.setScalar(f.s)}}

/* ---------- HUD ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
#bzCity{position:fixed;inset:0;pointer-events:none;z-index:5;display:none;font-family:system-ui,Segoe UI,sans-serif}
#bzCity #bzcMap{position:absolute;left:14px;right:auto;top:58px;width:170px;height:170px;border-radius:14px;border:3px solid rgba(255,255,255,.85);box-shadow:0 6px 24px rgba(0,0,0,.45);background:#1b222c}
#bzcSide{position:absolute;left:14px;top:238px;width:176px;text-align:left;background:rgba(10,12,18,.55);padding:8px 10px;border-radius:12px;box-sizing:border-box}
#bzcCash{font:900 30px/1 system-ui,sans-serif;color:#5dff9b;text-shadow:0 2px 0 #0a3a1e,0 0 12px rgba(0,0,0,.6)}
#bzcStars{font-size:22px;letter-spacing:2px;color:rgba(255,255,255,.28);text-shadow:0 2px 4px rgba(0,0,0,.7);margin-top:2px}#bzcStars b{color:#ffd400}
#bzcStars.flash b{animation:bzcBlink .5s steps(2) infinite}@keyframes bzcBlink{50%{opacity:.25}}
.bzcBar{height:9px;background:rgba(0,0,0,.5);border-radius:6px;overflow:hidden;margin-top:6px}.bzcBar i{display:block;height:100%;background:linear-gradient(90deg,#ff5252,#ff8a80);transition:width .2s}
#bzcCarBar i{background:linear-gradient(90deg,#4fc3f7,#b3e5fc)}
#bzcMis{position:absolute;left:50%;top:104px;transform:translateX(-50%);background:rgba(10,12,18,.72);color:#fff;padding:8px 16px;border-radius:12px;font-weight:800;font-size:15px;text-align:center;max-width:70vw;border:1px solid rgba(255,255,255,.12)}
#bzcMis small{display:block;font-weight:600;opacity:.75;font-size:12px}
#bzcBig{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 64px/1 Impact,system-ui,sans-serif;letter-spacing:3px;opacity:0;transition:opacity .3s;text-shadow:0 4px 0 rgba(0,0,0,.55),0 0 30px rgba(0,0,0,.5)}
#bzcBig small{display:block;font:800 18px system-ui,sans-serif;letter-spacing:1px;margin-top:10px;color:#fff}
#bzcSpd{position:absolute;right:22px;bottom:70px;width:118px;height:118px;border-radius:50%;background:radial-gradient(circle at 50% 40%,rgba(30,34,48,.9),rgba(8,10,16,.88));border:3px solid rgba(255,255,255,.18);box-shadow:0 8px 26px rgba(0,0,0,.5);display:none;text-align:center;color:#fff}
#bzcSpd b{display:block;font:900 38px/1 system-ui,sans-serif;margin-top:30px}#bzcSpd small{font-weight:700;font-size:12px;opacity:.7}
#bzcSpd i{position:absolute;left:18px;right:18px;bottom:20px;height:6px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden}#bzcSpd u{display:block;height:100%;width:0;background:linear-gradient(90deg,#4fc3f7,#00e5ff)}
#bzcPrompt{position:absolute;left:50%;bottom:120px;transform:translateX(-50%);background:rgba(10,12,18,.82);color:#fff;padding:9px 18px;border-radius:12px;font-weight:800;font-size:15px;display:none;white-space:nowrap}#bzcPrompt kbd{background:#ffd400;color:#111;border-radius:5px;padding:1px 7px;margin-right:6px;font-weight:900}
body.menu #bzCity{display:none!important}
</style>`);
document.body.insertAdjacentHTML('beforeend',`<div id="bzCity"><canvas id="bzcMap" width="170" height="170"></canvas><div id="bzcSide"><div id="bzcCash">$0</div><div id="bzcStars"></div><div class="bzcBar" title="Health"><i id="bzcHp"></i></div><div class="bzcBar" id="bzcCarBar" title="Car"><i id="bzcCarHp"></i></div></div><div id="bzcMis"></div><div id="bzcBig"></div><div id="bzcSpd"><b>0</b><small>km/h</small><i><u></u></i></div><div id="bzcPrompt"></div></div>`);
const H={root:$('bzCity'),map:$('bzcMap'),cash:$('bzcCash'),stars:$('bzcStars'),hp:$('bzcHp'),carHp:$('bzcCarHp'),carBar:$('bzcCarBar'),mis:$('bzcMis'),big:$('bzcBig'),spd:$('bzcSpd'),prompt:$('bzcPrompt')};
let tapE=false,tapF=false;
addEventListener('keydown',e=>{if(game==='city'&&state==='play'&&e.code==='KeyF'&&!e.repeat)tapF=true});
// static minimap base
const mapBase=document.createElement('canvas');mapBase.width=mapBase.height=170;
{const x=mapBase.getContext('2d'),k=170/(E*2+8);x.fillStyle='#2e5a36';x.fillRect(0,0,170,170);
 const tm=(v)=>(v+E+4)*k;x.fillStyle='#59616d';x.fillRect(tm(-E),tm(-E),(E*2)*k,(E*2)*k);
 for(let bi=0;bi<6;bi++)for(let bj=0;bj<6;bj++){const cx=(bi-2.5)*P,cz=(bj-2.5)*P;x.fillStyle=parks.has(bi+','+bj)?'#4f9a4a':'#b9bec7';x.fillRect(tm(cx-21),tm(cz-21),42*k,42*k)}
 x.fillStyle='#3a4250';blds.forEach(b=>{if(b.hx<100&&b.hz<100)x.fillRect(tm(b.minx),tm(b.minz),(b.hx*2)*k,(b.hz*2)*k)});}

/* ---------- state ---------- */
let C=null;
const JOBS=['Deliver a stack of hot pizzas','Rush a client to their meeting','Drop off a mystery briefcase','Get the band to their gig','Deliver fresh flowers','Return a borrowed sports car','Pick up the boss’s dry cleaning','Drive a tourist across town'];
function saveCash(){try{localStorage.setItem('blox-city-cash',String(Math.floor(C.cash)))}catch(e){}}
function bigText(t,sub,col){H.big.innerHTML=t+(sub?'<small>'+sub+'</small>':'');H.big.style.color=col||'#fff';H.big.style.opacity=1;clearTimeout(bigText.t);bigText.t=setTimeout(()=>H.big.style.opacity=0,2600)}
function district(x,z){const bi=clamp(Math.floor(x/P+3),0,5),bj=clamp(Math.floor(z/P+3),0,5),core=Math.max(Math.abs(bi-2.5),Math.abs(bj-2.5));return core<1?'Downtown':core<2?(bj<3?'Midtown':'Old Town'):(bi<3?(bj<3?'Westside':'Harbor'):(bj<3?'Uptown':'Eastgate'))}
function sideSpot(minD){for(let t=0;t<80;t++){const bi=Math.floor(rnd(0,6)),bj=Math.floor(rnd(0,6)),cx=(bi-2.5)*P,cz=(bj-2.5)*P,side=Math.floor(rnd(0,4)),u=rnd(-14,14);const [x,z]=side===0?[cx-24,cz+u]:side===1?[cx+24,cz+u]:side===2?[cx+u,cz-24]:[cx+u,cz+24];if(Math.hypot(x-px,z-pz)>=minD)return {x,z}}return {x:0,z:24}}

function reset(){
 let saved=0;try{saved=+localStorage.getItem('blox-city-cash')||0}catch(e){}
 C={cash:saved,stars:0,heat:0,lost:0,hp:100,car:null,near:null,mission:null,mT:0,pickAt:sideSpot(40),bust:0,ko:0,t:0,cool:0,sirenT:0,lastPedHit:0,punch:0,msgT:0};
 vgWalk(true,walk);cpIdx=0;
 BZK.spawn(HOSP.x+4,.05,HOSP.z,-Math.PI/2,13);pitch=.28;
 cars.forEach(c=>{if(c.kind==='police'){c.mode='off';c.m.g.visible=false;return}c.mode='ai';c.hp=100;c.m.g.visible=true;c.kx=c.kz=0;tint(c,false);randLane(c)});
 // a couple of parked rides right next to the spawn
 [cars[0],cars[1]].forEach((c,i)=>{c.mode='parked';c.x=HOSP.x+7;c.z=HOSP.z-3+i*9;c.h=0;c.v=0});
 peds.forEach(pedHome);
 cash.forEach(c=>{c.on=false;c.m.visible=false});cashSpots.forEach(([x,z])=>addCash(x,z,50,false));
 fx.forEach(f=>{f.on=false;f.m.visible=false});
 mkPick.position.set(C.pickAt.x,0,C.pickAt.z);mkPick.visible=true;mkDrop.visible=false;
 H.big.style.opacity=0;H.root.style.display='block';
 toast('🏙️ Welcome to BLOX CITY — find the yellow marker for work');
 hud();
}
function tint(c,burnt){c.m.g.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){if(burnt){if(o.userData.c0===undefined)o.userData.c0=o.material.color.getHex();o.material=o.material.clone();o.material.color.set(0x1c1c1c)}else if(o.userData.c0!==undefined){o.material=o.material.clone();o.material.color.set(o.userData.c0)}}})}

/* ---------- wanted / police ---------- */
function addHeat(n,why){
 const before=C.stars;C.heat=Math.min(5,C.heat+n);C.stars=Math.max(C.stars,Math.ceil(C.heat));C.lost=0;
 if(C.stars>before){toast('🚨 Wanted level '+C.stars+(why?' — '+why:''),'rgba(200,40,40,.92)');beep(900,500,.25,'sawtooth',.05)}
}
function spawnPolice(){
 const want=Math.min(4,C.stars);let active=police.filter(c=>c.mode==='police').length;
 for(const c of police){if(active>=want)break;if(c.mode!=='off')continue;
  for(let t=0;t<40;t++){const ni=Math.floor(rnd(-NR,NR+1)),nj=Math.floor(rnd(-NR,NR+1));const d0=Math.hypot(ni*P-px,nj*P-pz);if(d0<70||d0>150)continue;placeOnLane(c,ni,nj,pick(validDirs(ni,nj)),2);c.mode='police';c.hp=100;c.m.g.visible=true;c.stuck=0;c.rev=0;tint(c,false);active++;break}}
}
function dropPolice(){police.forEach(c=>{if(c.mode==='police'&&Math.hypot(c.x-px,c.z-pz)>60){c.mode='off';c.m.g.visible=false}})}

/* ---------- collisions ---------- */
function bldPush(o,r){let hit=null;
 for(const b of blds){if(o.x<b.minx-r||o.x>b.maxx+r||o.z<b.minz-r||o.z>b.maxz+r)continue;
  const l=o.x-(b.minx-r),rr=(b.maxx+r)-o.x,f=o.z-(b.minz-r),bk=(b.maxz+r)-o.z,m=Math.min(l,rr,f,bk);
  if(m===l){o.x-=l;hit=[-1,0]}else if(m===rr){o.x+=rr;hit=[1,0]}else if(m===f){o.z-=f;hit=[0,-1]}else{o.z+=bk;hit=[0,1]}}
 // park fountains
 return hit;
}
function carVel(c){if(c===C.car)return [c.vx,c.vz];if(c.mode==='parked'||c.mode==='wreck')return [c.kx,c.kz];return [Math.sin(c.h)*c.v,Math.cos(c.h)*c.v]}

/* ---------- AI driving ---------- */
function laneTarget(c){const [dx,dz]=DIRS[c.d],h=Math.atan2(dx,dz),rx=Math.cos(h),rz=-Math.sin(h);
 const s=(c.x-c.ni*P)*dx+(c.z-c.nj*P)*dz;
 if(s>P-9){const ni=c.ni+dx,nj=c.nj+dz;let opts=validDirs(ni,nj).filter(d=>d!==(c.d+2)%4);if(!opts.length)opts=[(c.d+2)%4];
  let d2;if(c.mode==='police'){let best=1e9;for(const d of opts){const q=Math.hypot((ni+DIRS[d][0])*P-px,(nj+DIRS[d][1])*P-pz);if(q<best){best=q;d2=d}}}
  else d2=opts.includes(c.d)&&Math.random()<.5?c.d:pick(opts);
  c.ni=ni;c.nj=nj;c.d=d2;return laneTarget(c)}
 const t=s+LOOK;return [c.ni*P+dx*t+rx*LO,c.nj*P+dz*t+rz*LO];
}
// After a direct chase: treat the nearest intersection as the start of a lane segment pointing roughly where the car faces.
function snapLane(c){const ni=clamp(Math.round(c.x/P),-NR,NR),nj=clamp(Math.round(c.z/P),-NR,NR);const ds=validDirs(ni,nj);let best=-9,bd=ds[0];for(const d of ds){const dot=Math.sin(c.h)*DIRS[d][0]+Math.cos(c.h)*DIRS[d][1];if(dot>best){best=dot;bd=d}}c.ni=ni;c.nj=nj;c.d=bd}
function aiStep(c,dt){
 const pol=c.mode==='police'&&C.stars>0,tgtP=pol?(C.car?[C.car.x,C.car.z]:[px,pz]):null;
 const dP=pol?Math.hypot(tgtP[0]-c.x,tgtP[1]-c.z):1e9;
 let tx,tz,want;
 if(pol&&dP<42){c.chase=true;[tx,tz]=tgtP;want=dP<6?Math.max(4,(C.car?Math.hypot(C.car.vx,C.car.vz):0)):26+C.stars*3}
 else{if(c.chase){c.chase=false;snapLane(c)}[tx,tz]=laneTarget(c);want=pol?32:15}
 const ht=Math.atan2(tx-c.x,tz-c.z),df=wrap(ht-c.h);
 if(Math.abs(df)>.45)want=Math.min(want,pol?16:8);
 // yield to whatever is ahead
 if(!pol||!c.chase){const fx2=Math.sin(c.h),fz2=Math.cos(c.h);let block=false;
  const chk=(x,z)=>{const rx=x-c.x,rz=z-c.z,f=rx*fx2+rz*fz2,l=Math.abs(rx*fz2-rz*fx2);if(f>0&&f<11&&l<2.6)block=true};
  for(const o of cars)if(o!==c&&o.mode!=='off')chk(o.x,o.z);
  if(!C.car)chk(px,pz);
  if(block&&c.stuck<4){want=0;c.stuck+=dt}else if(!block)c.stuck=Math.max(0,c.stuck-dt);else if(c.stuck>=4){c.stuck+=dt;if(c.stuck>6)c.stuck=0}}
 if(c.rev>0){c.rev-=dt;c.v=lerp(c.v,-8,Math.min(1,dt*4));c.h-=Math.sign(df||1)*1.2*dt}
 else{c.v+=clamp(want-c.v,-24*dt,(pol?16:8)*dt);
  const tr=(pol?2.7:2.2)*clamp(Math.abs(c.v)/6,.25,1);c.h+=clamp(df,-tr*dt,tr*dt)}
 const ox=c.x,oz=c.z;c.x+=Math.sin(c.h)*c.v*dt;c.z+=Math.cos(c.h)*c.v*dt;
 if(bldPush(c,1.7)){c.v*=.5;if(pol&&c.chase){c.stuck+=dt*3;if(c.stuck>2){c.rev=1;c.stuck=0}}}
 if(pol&&c.chase&&Math.hypot(c.x-ox,c.z-oz)<dt*1.5&&want>5){c.stuck+=dt;if(c.stuck>1.5){c.rev=1.1;c.stuck=0}}
}
function looseStep(c,dt){c.x+=c.kx*dt;c.z+=c.kz*dt;const k=Math.exp(-2.4*dt);c.kx*=k;c.kz*=k;if(bldPush(c,1.7)){c.kx*=-.3;c.kz*=-.3}}

/* ---------- player driving ---------- */
function enterCar(c){
 if(c.mode==='police')addHeat(2,'stole a police car');
 c.mode='player';C.car=c;vgWalk(false);c.vx=Math.sin(c.h)*Math.max(0,c.v||0);c.vz=Math.cos(c.h)*Math.max(0,c.v||0);c.v=0;c.boost=100;
 beep(300,600,.12,'triangle',.05);toast(c.kind==='police'?'🚓 Police cruiser — try not to get caught':c.kind==='taxi'?'🚕 Taxi acquired':'🚗 Car jacked! E to get out');
}
function exitCar(){const c=C.car;if(!c)return;C.cam=null;BZK.engine(false);c.mode=c.hp<=0?'wreck':'parked';c.kx=c.vx*.6;c.kz=c.vz*.6;C.car=null;vgWalk(true,walk);
 const lx=-Math.cos(c.h),lz=Math.sin(c.h);px=c.x+lx*2.8;pz=c.z+lz*2.8;py=.05;vx=vz=vy=0;standing=null;ground_=false;
 const o={x:px,z:pz};bldPush(o,.6);px=o.x;pz=o.z;av.position.set(px,py,pz);av.visible=true;yaw=c.h+Math.PI;
}
function driveStep(c,dt){
 const th=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),st=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
 const fx2=Math.sin(c.h),fz2=Math.cos(c.h),rx=Math.cos(c.h),rz=-Math.sin(c.h);
 let vF=c.vx*fx2+c.vz*fz2,vR=c.vx*rx+c.vz*rz;
 const boost=!!(keys.ShiftLeft||keys.ShiftRight)&&c.boost>3&&vF>5;c.boost=clamp(c.boost+(boost?-38:9)*dt,0,100);
 const broke=c.hp<35?.75:1,top=(boost?54:(c.kind==='police'?44:38))*broke;
 if(th>0)vF+=(boost?44:28)*(1-Math.max(0,vF)/top)*dt;else if(th<0)vF-=(vF>0?50:16)*dt;
 if(vF<-14)vF=-14;
 vF-=.35*vF*dt;if(!th)vF-=Math.sign(vF)*Math.min(Math.abs(vF),4*dt);
 vR*=Math.exp(-(keys.Space?1.4:8)*dt);if(keys.Space)vF*=Math.exp(-.8*dt);
 c.h-=st*2.3*clamp(vF/9,-1,1)*(keys.Space?1.35:1)*dt;
 c.vx=fx2*vF+rx*vR;c.vz=fz2*vF+rz*vR;
 c.x+=c.vx*dt;c.z+=c.vz*dt;
 const n=bldPush(c,1.8);
 if(n){const vn=c.vx*n[0]+c.vz*n[1];if(vn<0){c.vx-=1.35*vn*n[0];c.vz-=1.35*vn*n[1];const imp=-vn;if(imp>9){shake(Math.min(.6,imp/50));beep(140,60,.18,'sawtooth',.06);damage(c,(imp-7)*2.2);puff(c.x-n[0]*2,1,c.z-n[1]*2,0xd7ccc8,6,3,.5,.5)}}}
 c.v=vF;
 if(boost&&Math.random()<.5)puff(c.x-fx2*2.4,.6,c.z-fz2*2.4,0x80deea,1,1,.35,.4);
 return vF;
}
function damage(c,n){if(c.hp<=0)return;c.hp-=n;if(c.hp<=0)explode(c)}
function explode(c){c.hp=0;tint(c,true);puff(c.x,1.5,c.z,0xff6d00,22,9,.8,1.4);puff(c.x,2,c.z,0x424242,14,5,1.4,1.6);flash('#ff9100');shake(.9);beep(120,40,.6,'sawtooth',.09);
 if(C.car===c){exitCar();hurt(40,'Your car blew up')}else c.mode='wreck';
 if(Math.hypot(c.x-px,c.z-pz)<7&&C.car!==c)hurt(25);
 if(c.kind==='police')addHeat(1,'destroyed a cruiser');}
function hurt(n,why){C.hp-=n;flash('#ff3b3b');if(why)toast(why,'rgba(200,60,60,.9)');if(C.hp<=0)knockOut()}
function knockOut(){const lose=Math.floor(C.cash*.1);C.cash-=lose;saveCash();bigText('KNOCKED OUT','Hospital bill: $'+lose,'#ff5252');respawnAt(HOSP)}
function arrested(){const lose=Math.floor(C.cash*.15);C.cash-=lose;saveCash();bigText('ARRESTED','Bail: $'+lose,'#64b5ff');respawnAt(COPS)}
function respawnAt(s){if(C.car){const c=C.car;exitCar();c.vx=c.vz=0}
 C.hp=100;C.stars=0;C.heat=0;C.bust=0;police.forEach(c=>{c.mode='off';c.m.g.visible=false});
 if(C.mission){C.mission=null;mkDrop.visible=false;C.pickAt=sideSpot(40);mkPick.position.set(C.pickAt.x,0,C.pickAt.z);mkPick.visible=true}
 px=s.x;pz=s.z;py=.05;vx=vy=vz=0;standing=null;av.position.set(px,py,pz);}

/* ---------- missions ---------- */
function startJob(){const d=sideSpot(130);const dd=Math.hypot(d.x-px,d.z-pz);C.mission={x:d.x,z:d.z,t:Math.round(dd/14+16),name:pick(JOBS),pay:Math.round(120+dd*1.2)};mkPick.visible=false;mkDrop.position.set(d.x,0,d.z);mkDrop.visible=true;bigText('NEW JOB',C.mission.name,'#ffd400');beep(500,900,.2,'triangle',.06)}
function endJob(ok){const m=C.mission;C.mission=null;mkDrop.visible=false;
 if(ok){const bonus=Math.round(m.t*6),pay=m.pay+bonus;C.cash+=pay;saveCash();bigText('JOB COMPLETE','+$'+pay+(bonus?' (speed bonus $'+bonus+')':''),'#5dff9b');beep(600,1200,.3,'triangle',.07);
  if(typeof earn==='function'&&!(typeof guestMode!=='undefined'&&guestMode)){try{earn(15);toast('+15 BuxZ')}catch(e){}}}
 else bigText('JOB FAILED','Out of time','#ff8a65');
 C.pickAt=sideSpot(50);mkPick.position.set(C.pickAt.x,0,C.pickAt.z);mkPick.visible=true}

/* ---------- main step ---------- */
function step2(dt){
 C.t+=dt;const e=vgJustE()||tapE,fp=tapF;tapE=tapF=false;
 // nearest enterable car
 let near=null,nd=5.2;if(!C.car)for(const c of cars){if(c.mode==='off'||c.mode==='wreck')continue;const d=Math.hypot(c.x-px,c.z-pz);if(d<nd&&py<3){nd=d;near=c}}
 C.near=near;
 let spd=0;
 if(C.car){if(e){const c=C.car;exitCar();c.kx=c.vx*.5;c.kz=c.vz*.5}else spd=driveStep(C.car,dt)}
 else{
  if(e&&near)enterCar(near);
  else{step(dt);
   if(fp){C.punch=.25;armR.rotation.x=-1.6;let best=null,bd2=2.8;for(const p of peds){if(p.state!=='walk')continue;const [x,z]=pedPos(p);const d=Math.hypot(x-px,z-pz);if(d<bd2){bd2=d;best=p}}
    beep(220,120,.08,'square',.04);if(best){const [x,z]=pedPos(best);koPed(best,(x-px)*4,(z-pz)*4,6);addHeat(.6,'assault');for(const q of peds)if(q!==best&&Math.hypot(q.cx-best.cx,q.cz-best.cz)<1)q.panic=4}}
   if(C.punch>0){C.punch-=dt;armR.rotation.x=-1.6}
   if(C.stars===0)C.hp=Math.min(100,C.hp+dt*2)}
 }
 // traffic + police
 for(const c of cars){if(c.mode==='ai'||c.mode==='police')aiStep(c,dt);else if(c.mode==='parked'||c.mode==='wreck'){looseStep(c,dt);
   // recycle abandoned cars far away back into traffic (or the police pool)
   if(Math.hypot(c.x-px,c.z-pz)>110){c.hp=100;c.kx=c.kz=0;tint(c,false);if(c.kind==='police'){c.mode='off';c.m.g.visible=false}else{c.mode='ai';randLane(c)}}}}
 // car vs car
 for(let i=0;i<cars.length;i++){const a=cars[i];if(a.mode==='off')continue;for(let j=i+1;j<cars.length;j++){const b=cars[j];if(b.mode==='off')continue;
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>3.8||d<.001)continue;const nx=dx/d,nz=dz/d,pen=3.8-d;
  const pl=a===C.car?a:b===C.car?b:null;
  if(pl){const o=pl===a?b:a;
   // unit normal from the player's car to the other car
   const ux=(o.x-pl.x)/d,uz=(o.z-pl.z)/d;o.x+=ux*pen*.7;o.z+=uz*pen*.7;pl.x-=ux*pen*.3;pl.z-=uz*pen*.3;
   const [ovx,ovz]=carVel(o),close=(pl.vx-ovx)*ux+(pl.vz-ovz)*uz;
   if(close>1.5){pl.vx-=ux*close*.6;pl.vz-=uz*close*.6;
    if(o.mode==='ai'){o.mode='parked';o.kx=Math.sin(o.h)*o.v;o.kz=Math.cos(o.h)*o.v;o.v=0}
    if(o.mode==='parked'||o.mode==='wreck'){o.kx+=ux*close*.8;o.kz+=uz*close*.8}else o.v*=.3;
    if(close>8){shake(Math.min(.5,close/45));beep(160,70,.15,'sawtooth',.05);damage(pl,close*.9);damage(o,close*1.4);if(o.kind==='police')addHeat(1,'rammed the police')}}}
  else{a.x-=nx*pen/2;a.z-=nz*pen/2;b.x+=nx*pen/2;b.z+=nz*pen/2;if(a.mode==='ai')a.v*=.6;if(b.mode==='ai')b.v*=.6}}}
 // cars hitting the player on foot
 if(!C.car&&C.ko<=0)for(const c of cars){if(c.mode==='off')continue;const [cvx,cvz]=carVel(c),sp=Math.hypot(cvx,cvz);if(sp<7)continue;if(Math.hypot(c.x-px,c.z-pz)<2.3&&py<2){vy=11;vx=cvx*.8;vz=cvz*.8;ground_=false;standing=null;C.ko=.8;hurt(Math.round(sp*1.3),'Hit by a car!')}}
 if(C.ko>0)C.ko-=dt;
 // pedestrians
 for(const p of peds){
  if(p.state==='walk'){
   // pedestrians panic and run when a fast car comes close, or after a fight nearby
   if(C.car){const c=C.car,sp=Math.hypot(c.vx,c.vz);const [x0,z0]=pedPos(p);if(sp>12&&Math.hypot(c.x-x0,c.z-z0)<10)p.panic=2.5}
   if(p.panic>0)p.panic-=dt;
   p.t+=p.sp*dt*(p.panic>0?3.2:1);const [x,z,side]=pedPos(p);p.g.position.set(x,0,z);const dirs=[[1,0],[0,1],[-1,0],[0,-1]][side];const s=Math.sign(p.sp);p.g.rotation.y=Math.atan2(dirs[0]*s,dirs[1]*s);
   const sw=Math.sin(C.t*8+p.t)*.6;p.l1.rotation.x=sw;p.l2.rotation.x=-sw;p.a1.rotation.x=-sw;p.a2.rotation.x=sw;
   if(C.car){const c=C.car,sp=Math.hypot(c.vx,c.vz);if(sp>5&&Math.hypot(c.x-x,c.z-z)<2.2){koPed(p,c.vx*.9,c.vz*.9,sp*.5);if(C.t-C.lastPedHit>1.5){addHeat(1,'hit a pedestrian');C.lastPedHit=C.t}}}}
  else{p.ko-=dt;if(p.y>0||p.vy>0){p.vy-=30*dt;p.y=Math.max(0,p.y+p.vy*dt);const o={x:p.g.position.x+p.kx*dt,z:p.g.position.z+p.kz*dt};bldPush(o,.5);p.g.position.set(o.x,p.y+.3,o.z);p.g.rotation.x+=dt*9;p.kx*=Math.exp(-dt);p.kz*=Math.exp(-dt)}
   else{p.g.rotation.x=-Math.PI/2;p.g.position.y=.3}
   if(p.ko<=0){pedHome(p);if(Math.hypot(p.cx-px,p.cz-pz)<40)p.cx=-p.cx}}
 }
 // cash
 for(const c of cash){if(!c.on){if(!c.temp){c.t+=dt;if(c.t>30){c.on=true;c.m.visible=true}}continue}
  c.m.rotation.y+=dt*2.5;c.m.position.y=1+Math.sin(C.t*3+c.x)*.25;
  const tx=C.car?C.car.x:px,tz=C.car?C.car.z:pz;if(Math.hypot(c.x-tx,c.z-tz)<(C.car?3:1.8)){c.on=false;c.m.visible=false;c.t=0;C.cash+=c.val;saveCash();toast('💵 +$'+c.val);beep(880,1320,.12,'triangle',.05)}}
 // missions
 const ox=C.car?C.car.x:px,oz=C.car?C.car.z:pz;
 if(!C.mission){if(Math.hypot(ox-C.pickAt.x,oz-C.pickAt.z)<4.5){if(C.car)startJob();else if(C.msgT<=0){toast('🚗 Get a car first — then drive into the marker');C.msgT=3}}}
 else{C.mission.t-=dt;if(Math.hypot(ox-C.mission.x,oz-C.mission.z)<5)endJob(true);else if(C.mission.t<=0)endJob(false)}
 if(C.msgT>0)C.msgT-=dt;
 mkPick.rotation.y+=dt;mkDrop.rotation.y+=dt;
 // repair shop
 if(C.car&&Math.hypot(C.car.x-SHOP.x,C.car.z-SHOP.z)<5){const c=C.car;if(c.hp<100&&!C.inShop){C.inShop=true;
   if(C.cash>=75){C.cash-=75;saveCash();c.hp=100;tint(c,false);bigText('REPAIRED','-$75 · good as new','#ffb74d');beep(500,1000,.25,'triangle',.05)}else toast('🔧 Repairs cost $75 — go earn some cash','rgba(200,120,0,.92)')}}
 else C.inShop=false;
 // engine hum
 if(C.car)BZK.engine(state==='play',spd,!!(keys.ShiftLeft||keys.ShiftRight));else BZK.engine(false);
 // wanted system
 if(C.stars>0){spawnPolice();const pd=Math.min(...police.filter(c=>c.mode==='police').map(c=>Math.hypot(c.x-ox,c.z-oz)),1e9);
  if(pd>60){C.lost+=dt;if(C.lost>8+C.stars*3){C.stars--;C.heat=C.stars;C.lost=0;toast(C.stars?'Wanted level down to '+C.stars:'😎 You lost the cops','rgba(0,120,200,.9)')}}else C.lost=0;
  const mySp=C.car?Math.hypot(C.car.vx,C.car.vz):Math.hypot(vx,vz);
  if(pd<5.5&&mySp<4){C.bust+=dt;if(C.bust>2.2)arrested()}else C.bust=Math.max(0,C.bust-dt*2);
  C.sirenT-=dt;if(C.sirenT<=0&&pd<70){C.sirenT=.45;beep(C.t%0.9<.45?760:980,C.t%0.9<.45?760:980,.3,'triangle',.012)}}
 if(C.stars===0)dropPolice();
 police.forEach(c=>{if(c.siren&&c.mode!=='off'){const on=Math.floor(C.t*6)%2;c.siren[0].visible=!!on;c.siren[1].visible=!on}});
 // visuals for cars + smoke
 for(const c of cars){if(c.mode==='off')continue;c.m.g.position.set(c.x,0,c.z);c.m.g.rotation.y=c.h;const sp=c===C.car?Math.hypot(c.vx,c.vz)*Math.sign(c.v||1):carVel(c)[0]*Math.sin(c.h)+carVel(c)[1]*Math.cos(c.h);c.m.wheels.forEach(w=>w.rotation.x+=sp*dt*1.4);
  if(c.hp<35){c.smokeT-=dt;if(c.smokeT<=0){c.smokeT=c.hp<=0?.12:.25;puff(c.x+Math.sin(c.h)*1.6,1.4,c.z+Math.cos(c.h)*1.6,c.hp<=0?0x212121:0x9e9e9e,1,.8,1.2,.8)}}}
 for(const f of fx){if(!f.on)continue;f.life-=dt;if(f.life<=0){f.on=false;f.m.visible=false;continue}f.vy-=2*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;const k=f.life/f.max;f.m.material.opacity=k;f.m.scale.setScalar(f.s*(1.6-k*.6))}
 // objective arrow
 const tgt=C.mission?C.mission:C.pickAt;arrowG.visible=true;arrowG.position.set(ox,(C.car?2.9:3.4)+Math.sin(C.t*4)*.15,oz);arrowG.rotation.y=Math.atan2(tgt.x-ox,tgt.z-oz);arrow.material.color.set(C.mission?0x39ff88:0xffd400);
 hud(spd);
}
function koPed(p,kx,kz,up){p.state='ko';p.ko=9;p.kx=kx;p.kz=kz;p.vy=up;p.y=.01;puff(p.g.position.x,1.4,p.g.position.z,0xffffff,4,2,.4,.35);beep(200,90,.12,'square',.05);if(Math.random()<.8)addCash(p.g.position.x+rnd(-1,1),p.g.position.z+rnd(-1,1),Math.round(rnd(10,40)),true)}

function hud(spd){
 const ox=C.car?C.car.x:px,oz=C.car?C.car.z:pz;
 $('zone').textContent='BLOX CITY · '+district(ox,oz);
 $('h').textContent=C.car?Math.round(Math.abs(spd||0)*3.6)+' km/h':'On foot';
 $('cps').textContent=C.mission?'Job: '+Math.ceil(C.mission.t)+'s left':C.near?'🔑 Press E to take this car':'Find the yellow marker';
 $('tm').textContent='Time '+fmt(C.t);$('dc').textContent='Cash $'+Math.floor(C.cash).toLocaleString()+' · Wanted '+C.stars+'★';
 $('fill').style.width=(C.hp)+'%';
 H.cash.textContent='$'+Math.floor(C.cash).toLocaleString();
 H.stars.innerHTML='<b>'+'★'.repeat(C.stars)+'</b>'+'★'.repeat(5-C.stars);H.stars.classList.toggle('flash',C.stars>0&&C.lost>2);
 H.hp.style.width=clamp(C.hp,0,100)+'%';H.carBar.style.display=C.car?'block':'none';if(C.car)H.carHp.style.width=clamp(C.car.hp,0,100)+'%';
 H.mis.style.display='block';
 H.mis.innerHTML=C.mission?C.mission.name+' — <span style="color:'+(C.mission.t<10?'#ff6b6b':'#5dff9b')+'">'+Math.ceil(C.mission.t)+'s</span><small>Follow the green arrow · pays $'+C.mission.pay+'</small>':(C.bust>0?'<span style="color:#64b5ff">🚓 Police closing in — MOVE!</span>':'Drive into the <span style="color:#ffd400">yellow marker</span> to start a job<small>Grab 💵 cash around town · E steals any car · F punches</small>');
 H.spd.style.display=C.car?'block':'none';
 if(C.car){const kmh=Math.round(Math.abs(spd||0)*3.6);H.spd.firstChild.textContent=kmh;H.spd.querySelector('u').style.width=clamp(C.car.boost||0,0,100)+'%'}
 const pr=!C.car&&C.near?'<kbd>E</kbd>'+(C.near.kind==='police'?'Steal the police cruiser 🚨':C.near.mode==='ai'?'Carjack this ride':'Get in'):'';
 if(H.prompt._h!==pr){H.prompt._h=pr;H.prompt.innerHTML=pr;H.prompt.style.display=pr?'block':'none'}
 drawMap(ox,oz);
}
function drawMap(ox,oz){const x=H.map.getContext('2d'),k=170/(E*2+8),tm=v=>(v+E+4)*k;x.drawImage(mapBase,0,0);
 const dot=(X,Z,c,r)=>{x.fillStyle=c;x.beginPath();x.arc(tm(X),tm(Z),r,0,7);x.fill()};
 for(const c of cash)if(c.on)dot(c.x,c.z,'#2ecc71',1.8);
 dot(SHOP.x,SHOP.z,'#ff9800',3.5);dot(HOSP.x,HOSP.z,'#ff5a7a',3);dot(COPS.x,COPS.z,'#5c8dff',3);
 if(C.mission){dot(C.mission.x,C.mission.z,'#39ff88',5);x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke()}else{dot(C.pickAt.x,C.pickAt.z,'#ffd400',5);x.strokeStyle='#000';x.lineWidth=1.5;x.stroke()}
 for(const c of police)if(c.mode==='police')dot(c.x,c.z,Math.floor(C.t*6)%2?'#ff3b3b':'#3b7bff',3.5);
 const h=C.car?C.car.h:face;x.save();x.translate(tm(ox),tm(oz));x.rotate(-h);x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=1.5;x.beginPath();x.moveTo(0,6);x.lineTo(4.5,-4.5);x.lineTo(0,-2);x.lineTo(-4.5,-4.5);x.closePath();x.fill();x.stroke();x.restore();
}

const ICON=`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="30" width="18" height="52" fill="#3d4452"/><rect x="30" y="14" width="22" height="68" fill="#2b3a4a"/><rect x="56" y="38" width="16" height="44" fill="#4a2f3a"/><rect x="76" y="24" width="16" height="58" fill="#55606b"/>${[[12,36],[18,48],[34,20],[42,32],[34,46],[42,58],[60,44],[60,56],[80,30],[86,44]].map(([x,y])=>`<rect x="${x}" y="${y}" width="5" height="5" fill="#ffd98a"/>`).join('')}<rect x="20" y="70" width="56" height="16" rx="5" fill="#ffc400" stroke="rgba(15,18,35,.55)" stroke-width="2"/><rect x="30" y="62" width="32" height="12" rx="3" fill="#141c26"/><circle cx="32" cy="87" r="6" fill="#111"/><circle cx="66" cy="87" r="6" fill="#111"/><rect x="40" y="58" width="6" height="4" fill="#ff1a1a"/><rect x="47" y="58" width="6" height="4" fill="#1a5cff"/></svg>`;
BZK.reg('city',{name:'BLOX CITY',genre:'Open World',first:true,c:['#ff4fd8','#2d3466'],icon:ICON,
 sky:0x2d3466,stars:.55,sun:.62,fog:[70,340],
 hint:'<kbd>WASD</kbd> walk / drive · <kbd>E</kbd> enter / exit car · <kbd>F</kbd> punch · <kbd>Shift</kbd> sprint / boost · <kbd>Space</kbd> jump / handbrake · <kbd>Esc</kbd> pause',
 acts:[{k:'KeyE',lab:'🚗',sub:'CAR',w:1.5},{k:'KeyF',lab:'👊',sub:'PUNCH'},{k:'Space',lab:'🛑',sub:'BRAKE',hold:1}],
 desc:'An open-world crime sandbox. Roam a living city on foot, jack any car with E, run timed delivery jobs for cash and BuxZ, grab money off the streets, fix your ride at the repair shop, and shake off the cops when your wanted level climbs. F punches, Shift boosts, Space is the handbrake.'},
{g,reset,step:step2,state:()=>C,
 respawn(){if(C.car){C.car.vx=C.car.vz=0;C.car.h=Math.round(C.car.h/(Math.PI/2))*(Math.PI/2)}else{const o={x:px,z:pz};bldPush(o,.8);px=o.x;pz=o.z;py=.05;vx=vy=vz=0}},
 cam(dt){H.root.style.display=(state==='menu'||!C)?'none':'block';if(!C||!C.car)return;av.visible=false;const c=C.car,sp=Math.hypot(c.vx,c.vz),back=10+sp*.09,k=1-Math.exp(-7*(dt||.016));
  const tx=c.x-Math.sin(c.h)*back,tz=c.z-Math.cos(c.h)*back,ty=4.4+sp*.02;
  // own smoothed chase-cam state (the engine's orbit camera would otherwise pull against it)
  if(!C.cam||C.cam.car!==c)C.cam={car:c,x:tx,y:ty,z:tz};const Q=C.cam;Q.x+=(tx-Q.x)*k;Q.y+=(ty-Q.y)*k;Q.z+=(tz-Q.z)*k;
  const o={x:Q.x,z:Q.z};bldPush(o,.4);Q.x=o.x;Q.z=o.z;camera.position.set(Q.x,Q.y,Q.z);
  camera.lookAt(c.x+Math.sin(c.h)*6,1.6,c.z+Math.cos(c.h)*6);px=c.x;py=0;pz=c.z;},
 clear(){H.root.style.display='none';if(C&&C.car){C.car.mode='parked';C.car=null}}
});
})();
