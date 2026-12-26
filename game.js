import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

// Sunset City is a self-contained, asset-free Three.js sandbox.
const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc1c0);
scene.fog = new THREE.Fog(0x9fc1c0, 100, 440);
const app=$('app');
const camera = new THREE.PerspectiveCamera(62, app.clientWidth / app.clientHeight, .1, 700);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(app.clientWidth,app.clientHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
$('game').appendChild(renderer.domElement);

const clock = new THREE.Clock();
const world = new THREE.Group(); scene.add(world);
const solid = [], cars = [], pedestrians = [], lamps = [], tracers = [], cops = [];
const roadXs=[-144,-96,-48,0,48,96,144], roadZs=[-132,-84,-36,12,60,108];
const mat = (color, roughness=.85, extra={}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const M = {
  grass:mat(0x718a68), sidewalk:mat(0xb7b4a1), asphalt:mat(0x343b3c), line:mat(0xe4ddbb), curb:mat(0xddd4bd),
  white:mat(0xe5e7db), black:mat(0x20292b), glass:mat(0x5f898c,.25,{metalness:.18}), palm:mat(0x5a4a36), leaf:mat(0x54775a),
  skin:mat(0xc98d68), police:mat(0x202f43), tire:mat(0x1b2021), gold:mat(0xe4bf69,.42,{metalness:.45})
};
scene.add(new THREE.HemisphereLight(0xd5e8e7,0x59604c,2.1));
const sun = new THREE.DirectionalLight(0xffe4bb,3.2); sun.position.set(-90,140,-65); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-190;sun.shadow.camera.right=190;sun.shadow.camera.top=190;sun.shadow.camera.bottom=-190;scene.add(sun);

function box(parent, size, material, pos, cast=true) { const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material);m.position.set(...pos);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m; }
function cylinder(parent,r1,r2,h,material,pos,segments=8){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(...pos);m.castShadow=true;parent.add(m);return m;}
function flat(size,material,pos){return box(world,[...size],material,pos,false)}

function makeCity(){
  flat([390,.5,390],M.grass,[0,-.5,0]);
  // Pacific, seawall and beach at the north edge of the playable grid.
  const seaMat=new THREE.MeshStandardMaterial({color:0x317c88,roughness:.3,metalness:.12});
  flat([390,.32,92],seaMat,[0,-.16,-203]); flat([390,.55,8],mat(0xd0b99a),[0,.05,-154]);
  for(let i=0;i<6;i++) flat([390,.22,1.3],mat(i%2?0x4f8582:0xbeb99e),[0,.18+i*.06,-148+i*1.2]);
  // Rectangular street grid with crisp center lines and raised pavements.
  roadXs.forEach(x=>{
    flat([14,.18,330],M.asphalt,[x,.04,0]);flat([2.4,.15,330],M.sidewalk,[x-8.3,.12,0]);flat([2.4,.15,330],M.sidewalk,[x+8.3,.12,0]);
    for(let z=-155;z<155;z+=12) flat([.18,.025,5.5],M.line,[x,.145,z]);
    flat([.22,.04,328],M.curb,[x-7.15,.22,0]);flat([.22,.04,328],M.curb,[x+7.15,.22,0]);
  });
  roadZs.forEach(z=>{
    flat([330,.18,14],M.asphalt,[0,.04,z]);flat([330,.15,2.4],M.sidewalk,[0,.12,z-8.3]);flat([330,.15,2.4],M.sidewalk,[0,.12,z+8.3]);
    for(let x=-155;x<155;x+=12) flat([5.5,.025,.18],M.line,[x,.145,z]);
    flat([328,.04,.22],M.curb,[0,.22,z-7.15]);flat([328,.04,.22],M.curb,[0,.22,z+7.15]);
  });
  // Crosswalks, painted junction bars.
  for(const x of roadXs)for(const z of roadZs){
    for(let i=-3;i<=3;i++) {flat([.75,.035,5.5],M.line,[x+i*1.1,.17,z-10]);flat([.75,.035,5.5],M.line,[x+i*1.1,.17,z+10]);}
  }
  // Varied art-deco blocks tucked inside the street grid.
  const facades=[0xb8a38b,0xd0c2a8,0x8caaa2,0xd19a75,0x929e9a,0xc3b7a1,0x818b8a,0xb67e69].map(c=>mat(c));
  const windowMats=[mat(0x34535a,.25,{metalness:.3}),mat(0xe3bd78,.3,{emissive:0x352718,emissiveIntensity:.3})];
  let seed=873;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let gx=-3;gx<3;gx++)for(let gz=-3;gz<3;gz++){
    const cx=gx*48+24, cz=gz*48+24;
    if(Math.abs(cx)>155||Math.abs(cz)>150)continue;
    // Leave the central plaza open and build a taller downtown spine.
    if(Math.abs(cx)<30&&Math.abs(cz)<30)continue;
    const count=1+(rand()>.68?1:0);
    for(let n=0;n<count;n++){
      const x=cx+(rand()-.5)*17,z=cz+(rand()-.5)*17,w=10+rand()*12,d=10+rand()*12;
      const downtown=Math.max(0,1-Math.hypot(x,z)/165),h=10+rand()*24+downtown*(14+rand()*38);
      const b=box(world,[w,h,d],facades[Math.floor(rand()*facades.length)],[x,h/2,z]);solid.push({x,z,rx:w/2+1,rz:d/2+1});
      // Roof caps and recessed glass windows as lightweight facade bands.
      if(h>35)box(world,[w+.5,.8,d+.5],mat(0x5d6863),[x,h+.35,z]);
      const floors=Math.floor(h/3.3), cols=Math.max(2,Math.floor(w/2.5));
      for(let f=1;f<floors;f++)for(let c=0;c<cols;c++){
        const wx=x-w/2+(c+.5)*w/cols;
        box(world,[Math.min(1.25,w/cols*.62),1.25,.09],windowMats[(f+c+Math.floor(rand()*2))%2],[wx,f*3.3,z-d/2-.055],false);
        if(d>12)box(world,[.09,1.25,Math.min(1.25,d/3)],windowMats[(f+c)%2],[x+w/2+.055,f*3.3,z-d/2+(c+.5)*d/cols],false);
      }
      if(rand()>.36)solid.push({x,z,rx:w/2+1,rz:d/2+1});
    }
  }
  makePalm(0,0,68); makePalm(-19,0,-12); makePalm(19,0,-12);
  for(let z=-130;z<130;z+=30){makePalm(-18,0,z);makePalm(18,0,z);}
  for(let x=-130;x<=130;x+=33){makePalm(x,0,-146);makePalm(x,0,116);}
  // Coastal promenade lights and street lamps: some can be knocked over.
  for(let x=-150;x<=150;x+=30){makeLamp(x,-140);makeLamp(x,-160);}
  for(const x of roadXs)for(const z of roadZs)if(Math.abs(x)>25||Math.abs(z)>25){makeLamp(x+9,z+8);}
  makePlaza();
}
function makePalm(x,y,z){
  const g=new THREE.Group();g.position.set(x,y,z);world.add(g);cylinder(g,.38,.55,7,M.palm,[0,3.5,0],7).rotation.z=-.09;
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7,leaf=new THREE.Mesh(new THREE.ConeGeometry(.65,5,5),M.leaf);leaf.position.set(Math.sin(a)*1.6,7.1,Math.cos(a)*1.6);leaf.rotation.z=Math.cos(a)*.95;leaf.rotation.x=Math.sin(a)*.95;leaf.castShadow=true;g.add(leaf);}
}
function makeLamp(x,z){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);cylinder(g,.11,.14,4.4,mat(0x354143),[0,2.2,0],7);box(g,[1.15,.12,.17],mat(0x354143),[.47,4.35,0]);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),mat(0xffdc91,.2,{emissive:0xffb74c,emissiveIntensity:.4}));bulb.position.set(.9,4.22,0);g.add(bulb);lamps.push({group:g,x,z,broken:false});}
function makePlaza(){
  flat([30,.22,24],mat(0x9b9b87),[0,.22,0]);
  for(let i=0;i<4;i++){const f=box(world,[2.8,1.5+i*.55,2.8],i===3?mat(0xd5b772):mat(0x6a8e8a),[0,1+i*.7,0]);f.rotation.y=i*.4;}
  for(let a=0;a<8;a++){const ang=a*Math.PI/4;const fountain=cylinder(world,.26,.42,.55,mat(0x87a9a0),[Math.cos(ang)*9,.5,Math.sin(ang)*9],8);fountain.rotation.x=0;}
}
makeCity();

const cast = [
  {name:'MARCUS REED',role:'THE RETIRED PROFESSIONAL',weapon:'COMBAT KNIFE',coat:0x263e43,pants:0x242b2c,skin:0xb97855,hair:0x26211f},
  {name:'JAX CARTER',role:'THE STREET HUSTLER',weapon:'9MM PISTOL',coat:0xc39b43,pants:0x323d49,skin:0x8e573d,hair:0x181b1b},
  {name:'DUKE MERCER',role:'THE CHAOTIC WILDCARD',weapon:'AK-47',coat:0x7c3830,pants:0x3c3934,skin:0xd19a73,hair:0xa98d66}
];
function makePerson(character, cop=false){
  const g=new THREE.Group(), outfit=mat(cop?0x233d58:character.coat), trousers=mat(cop?0x1d2b3d:character.pants), skin=mat(character.skin||0xc98d68), hair=mat(cop?0x25272a:character.hair||0x222222);
  box(g,[.62,.76,.34],outfit,[0,1.35,0]);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.25,10,8),skin);head.position.set(0,2.02,0);head.castShadow=true;g.add(head);
  const haircap=new THREE.Mesh(new THREE.SphereGeometry(.255,10,7,0,Math.PI*2,0,Math.PI*.52),hair);haircap.position.copy(head.position);haircap.castShadow=true;g.add(haircap);
  for(const s of [-1,1]){
    const leg=box(g,[.23,.7,.25],trousers,[s*.18,.56,0]);leg.name='leg'+s;
    const arm=box(g,[.2,.68,.23],outfit,[s*.42,1.39,0]);arm.name='arm'+s;
    box(g,[.22,.13,.4],mat(0x282625),[s*.18,.15,-.035]);
  }
  if(character.weapon&&!cop){
    const steel=mat(0x87918d,.28,{metalness:.72}), dark=mat(0x262b2a,.48);
    if(character.weapon==='COMBAT KNIFE'){const blade=box(g,[.09,.055,.62],steel,[.48,1.13,-.48]);blade.rotation.x=-.08;box(g,[.2,.12,.1],dark,[.48,1.13,-.13]);}
    if(character.weapon==='9MM PISTOL'){box(g,[.15,.18,.4],dark,[.48,1.19,-.32]);box(g,[.11,.12,.23],steel,[.48,1.29,-.57]);box(g,[.12,.22,.13],dark,[.48,1.03,-.2]);}
    if(character.weapon==='AK-47'){box(g,[.2,.2,.83],dark,[.48,1.21,-.55]);box(g,[.12,.12,.53],steel,[.48,1.29,-1.18]);box(g,[.16,.28,.2],dark,[.48,1.02,-.45]);box(g,[.16,.12,.35],mat(0x654d31),[.48,1.2,-.12]);}
  }
  if(cop){box(g,[.36,.1,.36],mat(0x233d58),[0,2.22,0]);box(g,[.2,.08,.13],mat(0xd8d9d4),[0,2.28,0]);}
  g.userData={legs:g.children.filter(o=>o.name.startsWith('leg')),arms:g.children.filter(o=>o.name.startsWith('arm'))};return g;
}
const protagonists=cast.map((c,i)=>({data:c,group:makePerson(c),pos:new THREE.Vector3(i===0?0:i===1?10:-10,0,i===0?8:0),heading:0,health:100,alive:true}));
protagonists.forEach((p,i)=>{world.add(p.group);p.group.visible=i===0;});
let active=0, player=protagonists[active], inCar=null, gameStarted=false, paused=false, switchTransition=0, jumpVelocity=0, jumping=false;

function makeCar(color=0xb8583e,police=false){
  const g=new THREE.Group();
  const bodymat=mat(police?0xe4e7e1:color,.45,{metalness:.18}), trim=mat(police?0x1c3450:0x292f30,.45), windowmat=mat(0x5b8589,.23,{metalness:.2}), lights=mat(0xffe6a1,.25,{emissive:0xffcf6c,emissiveIntensity:.75});
  box(g,[2.12,.62,4.1],bodymat,[0,.78,0]);box(g,[1.55,.65,1.9],windowmat,[0,1.38,-.1]);
  box(g,[1.62,.12,1.82],bodymat,[0,1.74,-.08]);
  box(g,[2.08,.14,.12],trim,[0,.58,-1.7]);box(g,[2.08,.14,.12],trim,[0,.58,1.7]);
  for(const side of [-1,1])for(const z of [-1.25,1.25]){
    const tire=cylinder(g,.43,.43,.25,M.tire,[side*1.04,.47,z],12);tire.rotation.z=Math.PI/2;
    const hub=cylinder(g,.2,.2,.27,mat(0x9ca5a0,.35,{metalness:.7}),[side*1.04,.47,z],10);hub.rotation.z=Math.PI/2;
    const lamp=box(g,[.32,.19,.08],lights,[side*.67,.9,-2.07],false);
  }
  if(police){box(g,[1.03,.12,.3],mat(0x242b36),[0,1.82,.12]);box(g,[.31,.15,.24],mat(0x4c9dff,.2,{emissive:0x166dff,emissiveIntensity:2}),[-.32,1.92,.12],false);box(g,[.31,.15,.24],mat(0xff4343,.2,{emissive:0xff1515,emissiveIntensity:2}),[.32,1.92,.12],false);}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return g;
}
const colors=[0xc76849,0x467c79,0xd1ad59,0x455b71,0xb7b7a9,0x956e9a,0xd1d2c8,0x7eaa71];
function addCar(x,z,heading,color,traffic=false){const group=makeCar(color);group.position.set(x,.12,z);group.rotation.y=heading;world.add(group);const car={group,pos:group.position,heading,speed:0,traffic,health:100,color,route:Math.floor(Math.random()*4),stopped:false};cars.push(car);return car;}
// Parked cars close to the central boulevard, plus a small, looping city traffic flow.
const parked=[[-7,7,0],[7,10,Math.PI],[ -13,-4,0],[13,28,Math.PI],[27,13,Math.PI/2],[-29,36,-Math.PI/2],[65,-28,Math.PI],[108,82,0]];
parked.forEach((v,i)=>addCar(v[0],v[1],v[2],colors[i%colors.length],false));
for(let i=0;i<9;i++)addCar(-144+(i%3)*48,-110+Math.floor(i/3)*40,0,colors[(i+2)%colors.length],true);

function addPed(x,z){const spec=cast[Math.floor(Math.random()*cast.length)],g=makePerson({...spec,coat:[0x78665b,0x456565,0x8a684e,0x4f5c46,0x795b77][Math.floor(Math.random()*5)]});g.scale.setScalar(.85);g.position.set(x,0,z);world.add(g);pedestrians.push({group:g,pos:g.position,dir:Math.random()*Math.PI*2,speed:.7+Math.random()*.55,turn:Math.random()*4,alive:true});}
for(let i=0;i<24;i++){let x,z;do{x=(Math.random()-.5)*270;z=(Math.random()-.5)*245;}while(roadXs.some(v=>Math.abs(x-v)<10)||roadZs.some(v=>Math.abs(z-v)<10));addPed(x,z);}

const keys=new Set();let touchX=0,touchY=0,mouseDown=false,cameraYaw=0,cameraPitch=.12,targetCamera=new THREE.Vector3(),cameraPos=new THREE.Vector3();
const aimRay=new THREE.Raycaster();
function nearestCar(){let best=null,dist=5.5;for(const c of cars)if(!c.traffic){const d=player.pos.distanceTo(c.pos);if(d<dist){dist=d;best=c;}}return best;}
function showToast(text){const t=$('toast');t.textContent=text;t.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove('show'),1900);}
function setActive(index){index=(index+3)%3;if(index===active)return;if(inCar){showToast('EXIT THE VEHICLE TO SWITCH');return;}active=index;player=protagonists[active];for(let i=0;i<protagonists.length;i++)protagonists[i].group.visible=i===active;$('characterNumber').textContent=`0${active+1}`;$('characterName').textContent=player.data.name;$('characterRole').textContent=player.data.role;$('weaponName').textContent=player.data.weapon;$('weaponIcon').textContent=['⌁','＋','✣'][active];$('ammo').textContent=active===0?'MELEE · CLOSE RANGE':active===1?'SEMI-AUTO · ∞ AMMO':'FULL AUTO · ∞ AMMO';document.querySelectorAll('.character-wheel button').forEach((b,i)=>b.classList.toggle('selected',i===active));switchTransition=.95;$('switchFlash').classList.remove('flash');void $('switchFlash').offsetWidth;$('switchFlash').classList.add('flash');showToast(`NOW PLAYING · ${player.data.name}`);}
function enterCar(){if(inCar){player.pos.copy(inCar.pos).add(new THREE.Vector3(2,0,0));player.group.visible=true;inCar.speed*=.65;inCar=null;$('vehicleHud').classList.add('hidden');showToast('ON FOOT');return;}const near=nearestCar();if(near){inCar=near;player.group.visible=false;near.speed=Math.max(near.speed,0);$('vehicleHud').classList.remove('hidden');$('vehicleName').textContent=near.traffic?'POLICE CRUISER · PATROL':'COUPE · STREET';showToast('VEHICLE ACQUIRED');}else showToast('NO VEHICLE NEARBY');}

let wanted=0,crimeHeat=0,health=100,armor=35,gameTime=8.7,lastShot=0;
function fire(){
  if(!gameStarted||paused||inCar)return;
  const now=performance.now(),weapon=player.data.weapon,delay=weapon==='COMBAT KNIFE'?510:weapon==='AK-47'?105:330;
  if(now-lastShot<delay)return;lastShot=now;
  if(weapon==='COMBAT KNIFE'){
    const forward=new THREE.Vector3(Math.sin(player.heading),0,-Math.cos(player.heading));let target=null,best=2.35;
    for(const ped of pedestrians){if(!ped.alive)continue;const delta=ped.pos.clone().sub(player.pos);delta.y=0;const d=delta.length();if(d<best&&d>0&&delta.normalize().dot(forward)>.15){best=d;target=ped;}}
    if(target){target.alive=false;target.group.visible=false;crimeHeat=Math.min(100,crimeHeat+24);wanted=Math.min(5,Math.max(wanted,Math.ceil(crimeHeat/20)));showToast('MELEE HIT · WITNESSES ALERTED');}
    const slash=new THREE.Mesh(new THREE.TorusGeometry(.72,.045,5,14,Math.PI),new THREE.MeshBasicMaterial({color:0xe9f5a1,transparent:true,opacity:.9}));slash.position.copy(player.pos).add(new THREE.Vector3(forward.x*.9,1.35,forward.z*.9));slash.rotation.y=player.heading;world.add(slash);tracers.push({line:slash,life:.14,mesh:true});
    player.group.userData.arms.forEach(a=>a.rotation.x=-1.1);return;
  }
  const dir=camera.getWorldDirection(new THREE.Vector3()).normalize();const origin=camera.position.clone();let end=origin.clone().addScaledVector(dir,90),target=null,best=90;
  for(const ped of pedestrians){if(!ped.alive)continue;const point=ped.pos.clone().add(new THREE.Vector3(0,1.15,0)),delta=point.clone().sub(origin),along=delta.dot(dir);if(along<=0||along>best)continue;const miss=delta.addScaledVector(dir,-along).length();if(miss<1.25){best=along;target=ped;end=point;}}
  if(target){target.alive=false;target.group.visible=false;crimeHeat=Math.min(100,crimeHeat+24);wanted=Math.min(5,Math.max(wanted,Math.ceil(crimeHeat/20)));showToast('TARGET DOWN · POLICE ALERT');}
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin.clone().addScaledVector(dir,1.1),end]),new THREE.LineBasicMaterial({color:weapon==='AK-47'?0xff9d4c:0xf9df92,transparent:true,opacity:.9}));scene.add(line);tracers.push({line,life:.075});
  const flash=new THREE.Mesh(new THREE.SphereGeometry(weapon==='AK-47'?.24:.17,6,5),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.95}));flash.position.copy(player.pos).add(new THREE.Vector3(Math.sin(player.heading)*.75,1.45,-Math.cos(player.heading)*.75));world.add(flash);tracers.push({line:flash,life:.055,mesh:true});
}
function spawnPolice(){const angle=Math.random()*Math.PI*2,dist=60+Math.random()*22,x=THREE.MathUtils.clamp(player.pos.x+Math.cos(angle)*dist,-165,165),z=THREE.MathUtils.clamp(player.pos.z+Math.sin(angle)*dist,-150,115);const group=makeCar(0xffffff,true);group.position.set(x,.12,z);world.add(group);const c={group,pos:group.position,heading:Math.atan2(player.pos.x-x,-(player.pos.z-z)),speed:0,traffic:false,police:true,health:100};cars.push(c);cops.push(c);}
function updatePolice(dt){if(wanted>0){const desired=Math.min(7,wanted+1);while(cops.length<desired)spawnPolice();for(const cop of cops){const dx=player.pos.x-cop.pos.x,dz=player.pos.z-cop.pos.z,d=Math.hypot(dx,dz);const target=Math.atan2(dx,-dz),diff=Math.atan2(Math.sin(target-cop.heading),Math.cos(target-cop.heading));cop.heading+=THREE.MathUtils.clamp(diff,-dt*1.35,dt*1.35);cop.speed=THREE.MathUtils.lerp(cop.speed,d>9?15+2*wanted:2,dt*.7);cop.pos.x+=Math.sin(cop.heading)*cop.speed*dt;cop.pos.z-=Math.cos(cop.heading)*cop.speed*dt;cop.group.rotation.y=cop.heading;if(d<4.2&&Math.random()<dt*.6){if(armor>0)armor=Math.max(0,armor-dt*13);else health=Math.max(0,health-dt*12);}}}else if(cops.length){for(const c of cops){world.remove(c.group);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);}cops.length=0;}}
function movementBlocked(x,z){if(Math.abs(x)>176||z>145||z< -168)return true;for(const b of solid)if(Math.abs(x-b.x)<b.rx&&Math.abs(z-b.z)<b.rz)return true;return false;}
function updatePlayer(dt,t){if(inCar){const car=inCar;const throttle=THREE.MathUtils.clamp((keys.has('w')?1:0)-(keys.has('s')?1:0)-touchY,-1,1),steer=THREE.MathUtils.clamp((keys.has('a')?1:0)-(keys.has('d')?1:0)-touchX,-1,1);const boost=keys.has('shift')?1.35:1;car.speed+=throttle*(throttle<0?14:10)*dt;car.speed*=Math.pow(.985,dt*60);car.speed=THREE.MathUtils.clamp(car.speed,-9,25*boost);car.heading+=steer*dt*(.6+Math.min(Math.abs(car.speed)/12,1.1))*Math.sign(car.speed||1);const nx=car.pos.x+Math.sin(car.heading)*car.speed*dt,nz=car.pos.z-Math.cos(car.heading)*car.speed*dt;if(!movementBlocked(nx,nz)){car.pos.x=nx;car.pos.z=nz;}else{car.speed*=-.28;crimeHeat=Math.min(100,crimeHeat+2);}car.group.rotation.y=car.heading;player.pos.copy(car.pos);player.heading=car.heading;$('speed').textContent=String(Math.round(Math.abs(car.speed)*2.3)).padStart(3,'0');
  }else{let x=(keys.has('d')?1:0)-(keys.has('a')?1:0)+touchX,z=(keys.has('s')?1:0)-(keys.has('w')?1:0)+touchY;const len=Math.hypot(x,z);if(len){x/=len;z/=len;const speed=keys.has('shift')?10.2:5.4;const wx=x*Math.cos(cameraYaw)+z*Math.sin(cameraYaw),wz=-x*Math.sin(cameraYaw)+z*Math.cos(cameraYaw),nx=player.pos.x+wx*speed*dt,nz=player.pos.z+wz*speed*dt;if(!movementBlocked(nx,player.pos.z))player.pos.x=nx;if(!movementBlocked(player.pos.x,nz))player.pos.z=nz;player.heading=Math.atan2(wx,-wz);player.group.rotation.y=player.heading;}
    player.group.position.copy(player.pos);if(keys.has(' ')&&!jumping){jumping=true;jumpVelocity=7.3;}if(jumping){player.group.position.y+=jumpVelocity*dt;jumpVelocity-=18*dt;if(player.group.position.y<=0){player.group.position.y=0;jumping=false;jumpVelocity=0;}}const moving=len>0;player.group.userData.legs.forEach((leg,i)=>leg.rotation.x=moving?Math.sin(t*10+i*Math.PI)*.52:0);player.group.userData.arms.forEach((arm,i)=>arm.rotation.x=moving?Math.sin(t*10+i*Math.PI+Math.PI)*.38:0);
  }
  crimeHeat=Math.max(0,crimeHeat-dt*(wanted?1.5:.7));if(crimeHeat<Math.max(0,(wanted-1)*20+5))wanted=Math.max(0,wanted-1);
  updatePolice(dt);
  if(mouseDown&&!inCar)fire();
  for(const p of pedestrians){if(!p.alive)continue;p.turn-=dt;if(p.turn<0){p.dir+=(Math.random()-.5)*1.3;p.turn=2+Math.random()*5;}const nx=p.pos.x+Math.sin(p.dir)*p.speed*dt,nz=p.pos.z+Math.cos(p.dir)*p.speed*dt;if(movementBlocked(nx,nz)){p.dir+=Math.PI*.7;}else{p.pos.x=nx;p.pos.z=nz;}p.group.rotation.y=p.dir;}
  // Loop traffic along a rectangular set of avenue lanes.
  const route=[[-145,-115],[145,-115],[145,105],[-145,105]];
  for(const c of cars){if(!c.traffic||c.police)continue;const a=route[c.route],b=route[(c.route+1)%route.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.01)continue;c.routeProgress=(c.routeProgress||Math.random())+dt*3.4/length;if(c.routeProgress>=1){c.route=(c.route+1)%4;c.routeProgress=0;}const u=c.routeProgress,tx=a[0]+dx*u,tz=a[1]+dz*u;c.pos.x=THREE.MathUtils.lerp(c.pos.x,tx,1-Math.exp(-dt*2.8));c.pos.z=THREE.MathUtils.lerp(c.pos.z,tz,1-Math.exp(-dt*2.8));c.heading=Math.atan2(dx,-dz);c.group.rotation.y=c.heading;}
  for(let i=tracers.length-1;i>=0;i--){tracers[i].life-=dt;if(tracers[i].life<=0){scene.remove(tracers[i].line);tracers.splice(i,1);}}
  $('healthBar').style.width=`${health}%`;$('armorBar').style.width=`${armor}%`;$('stars').querySelectorAll('span').forEach((s,i)=>s.classList.toggle('on',i<wanted));
  if(health<=0){health=100;armor=Math.max(0,armor-20);if(inCar){inCar.speed=0;inCar=null;$('vehicleHud').classList.add('hidden');}player.pos.set(0,0,9);player.group.visible=true;showToast('YOU GOT AWAY · HEALTH RESTORED');}
}

const map=$('minimap'),ctx=map.getContext('2d');let mapTick=0;
function drawMap(dt){mapTick-=dt;if(mapTick>0)return;mapTick=.12;const w=map.width,h=map.height,cx=w/2,cy=h/2,scale=.48;ctx.clearRect(0,0,w,h);ctx.save();ctx.beginPath();ctx.arc(cx,cy,81,0,Math.PI*2);ctx.clip();ctx.fillStyle='#182a2b';ctx.fillRect(0,0,w,h);ctx.translate(cx,cy);ctx.rotate(-player.heading);ctx.scale(scale,scale);ctx.translate(-player.pos.x,-player.pos.z);
  ctx.fillStyle='#296b76';ctx.fillRect(-220,-251,440,92);ctx.fillStyle='#b8aa8e';ctx.fillRect(-220,-160,440,9);
  ctx.fillStyle='#4b5150';for(const x of roadXs)ctx.fillRect(x-7,-180,14,350);for(const z of roadZs)ctx.fillRect(-190,z-7,380,14);
  ctx.strokeStyle='#c9c4a4';ctx.lineWidth=.5;for(const x of roadXs){ctx.beginPath();ctx.moveTo(x,-180);ctx.lineTo(x,170);ctx.stroke();}for(const z of roadZs){ctx.beginPath();ctx.moveTo(-190,z);ctx.lineTo(190,z);ctx.stroke();}
  ctx.fillStyle='#b4a991';for(const s of solid)ctx.fillRect(s.x-s.rx,s.z-s.rz,s.rx*2,s.rz*2);
  ctx.fillStyle='#c78450';for(const p of pedestrians)if(p.alive)ctx.fillRect(p.pos.x-1,p.pos.z-1,2,2);
  ctx.fillStyle='#d9e1d7';for(const c of cars)if(!c.police)ctx.fillRect(c.pos.x-2,c.pos.z-3,4,6);ctx.fillStyle='#ef4950';for(const c of cops)ctx.fillRect(c.pos.x-3,c.pos.z-4,6,8);
  ctx.restore();ctx.beginPath();ctx.arc(cx,cy,81,0,Math.PI*2);ctx.strokeStyle='#e2e4d880';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#d9f36a';ctx.beginPath();ctx.moveTo(cx,cy-8);ctx.lineTo(cx-5,cy+5);ctx.lineTo(cx,cy+2);ctx.lineTo(cx+5,cy+5);ctx.closePath();ctx.fill();
  $('coords').textContent=`N ${Math.abs(player.pos.z).toFixed(1)}° · ${Math.abs(player.pos.x).toFixed(1)}°`;
}
function updateCamera(dt){const target=player.pos.clone().add(new THREE.Vector3(0,inCar?1.2:1.55,0));switchTransition=Math.max(0,switchTransition-dt);const zoom=switchTransition>0?Math.sin((1-switchTransition/.95)*Math.PI)*19:0;const distance=(inCar?10.5:7.8)+zoom;const desired=new THREE.Vector3(target.x+Math.sin(cameraYaw)*distance,target.y+2.7+Math.sin(cameraPitch)*5+zoom*.9,target.z+Math.cos(cameraYaw)*distance);cameraPos.lerp(desired,1-Math.exp(-dt*5.2));targetCamera.lerp(target,1-Math.exp(-dt*7));camera.position.copy(cameraPos);camera.lookAt(targetCamera);}
function updateDay(dt,t){gameTime=(gameTime+dt*.012)%24;const daylight=Math.max(.08,Math.sin((gameTime-6)/12*Math.PI));sun.intensity=.25+daylight*3.1;sun.position.set(Math.cos(gameTime/24*Math.PI*2)*130,30+daylight*120,-70);const sky=new THREE.Color().setHSL(.52,.28,.16+daylight*.43);scene.background.copy(sky);scene.fog.color.copy(sky);scene.fog.near=100;scene.fog.far=440;$('clock').textContent=`${String(Math.floor(gameTime)%24).padStart(2,'0')}:${String(Math.floor((gameTime%1)*60)).padStart(2,'0')}`;}

function startGame(){if(gameStarted)return;gameStarted=true;$('menu').classList.add('closed');$('hud').classList.remove('hidden');$('mobileControls').classList.remove('hidden');$('loading').classList.add('done');renderer.domElement.requestPointerLock?.();showToast('WELCOME TO SUNSET COUNTY');}
$('startButton').addEventListener('click',startGame);$('resumeButton').addEventListener('click',()=>{paused=false;$('pause').classList.add('hidden');renderer.domElement.requestPointerLock?.();});
document.addEventListener('keydown',e=>{const key=e.key.toLowerCase();keys.add(key);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(key))e.preventDefault();if(key==='e'&&!e.repeat&&gameStarted)enterCar();if(key>='1'&&key<='3'&&!e.repeat&&gameStarted)setActive(Number(key)-1);if(key==='q'&&!e.repeat)showToast('9MM · AMMO ∞');if(key==='escape'&&gameStarted){paused=!paused;$('pause').classList.toggle('hidden',!paused);if(paused&&document.pointerLockElement)document.exitPointerLock();else if(!paused)renderer.domElement.requestPointerLock?.();}});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0&&gameStarted){mouseDown=true;if(!document.pointerLockElement)renderer.domElement.requestPointerLock?.();}});document.addEventListener('mouseup',()=>mouseDown=false);
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&gameStarted){cameraYaw-=e.movementX*.0028;cameraPitch=THREE.MathUtils.clamp(cameraPitch-e.movementY*.0018,-.25,.62);}});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
const joystick=$('joystick'),joyStick=$('joyStick');let joyPointer=null;
function moveJoystick(e){const r=joystick.getBoundingClientRect(),max=r.width*.31,dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),scale=len>max?max/len:1;touchX=dx*scale/max;touchY=dy*scale/max;joyStick.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;}
function releaseJoystick(e){if(joyPointer!==null&&(!e||e.pointerId===joyPointer)){joyPointer=null;touchX=0;touchY=0;joyStick.style.transform='translate(0,0)';}}
joystick.addEventListener('pointerdown',e=>{e.preventDefault();joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoystick(e);});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveJoystick(e);});joystick.addEventListener('pointerup',releaseJoystick);joystick.addEventListener('pointercancel',releaseJoystick);
for(const button of document.querySelectorAll('.touch-actions button')){button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);const a=button.dataset.action;if(a==='enter')enterCar();if(a==='fire'){mouseDown=true;fire();}if(a==='jump'){keys.add(' ');keys.add('shift');}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(ev,()=>{if(button.dataset.action==='fire')mouseDown=false;if(button.dataset.action==='jump'){keys.delete(' ');keys.delete('shift');}});}
for(const button of document.querySelectorAll('.character-wheel button'))button.addEventListener('click',()=>setActive(Number(button.dataset.character)));
window.addEventListener('blur',()=>{keys.clear();mouseDown=false;});
window.addEventListener('resize',()=>{camera.aspect=app.clientWidth/app.clientHeight;camera.updateProjectionMatrix();renderer.setSize(app.clientWidth,app.clientHeight);});

// Start at a cinematic overlook, then blend into the active character on play.
camera.position.set(182,112,192);camera.lookAt(0,5,0);cameraPos.copy(camera.position);targetCamera.set(0,5,0);
let elapsed=0;
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;if(gameStarted&&!paused){updatePlayer(dt,elapsed);updateCamera(dt);drawMap(dt);updateDay(dt,elapsed);const near=inCar?null:nearestCar();$('prompt').classList.toggle('visible',!!near||!!inCar);$('promptText').textContent=inCar?'EXIT VEHICLE':near?'ENTER VEHICLE':'';}renderer.render(scene,camera);}
setTimeout(()=>$('loading').classList.add('done'),650);frame();
