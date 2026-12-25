import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mechanisms,clamp,sceneTime} from './mechanics.js';
import {modelFactories} from './models.js';
import './style.css';
import {showStaticFallback} from './fallback.js';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const renderMode=params.get('render')==='1';
if(renderMode)document.body.classList.add('render');
let selected = Object.hasOwn(mechanisms,params.get('mechanism')) ? params.get('mechanism') : 'gears';
let speed=1,explosion=0,view='iso',time=0,playing=!renderMode,lastTime=null;
const stage=$('stage'), vp=$('viewport');
let renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false});
}catch(e){
  showStaticFallback(mechanisms,selected,renderMode);
}
if(renderer){
renderer.setClearColor(0x122334);
renderer.setPixelRatio(renderMode?1:Math.min(window.devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.24;
vp.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,100);
const orbit=new OrbitControls(camera,renderer.domElement);
orbit.enableDamping=false;orbit.enablePan=true;orbit.enableZoom=true;orbit.minZoom=.4;orbit.maxZoom=3.5;
orbit.enabled=!renderMode;
const lighting=[
  new THREE.HemisphereLight(0xeafaff,0x243346,2.3),
  new THREE.DirectionalLight(0xffffff,3.2),
  new THREE.DirectionalLight(0x7faaff,1.45),
  new THREE.DirectionalLight(0xf8d6a3,1.5)
];
lighting[1].position.set(-3,5,7);lighting[2].position.set(4,-3,5);lighting[3].position.set(0,4,-6);
scene.add(...lighting);
const grid=new THREE.GridHelper(16,64,0x345064,0x233b4e);
grid.rotation.x=Math.PI/2;grid.position.z=-.80;scene.add(grid);
let model=null;

function setCamera(resetZoom=true){
  const p={iso:[3,2.2,8],front:[0,0,9],side:[6,1.8,6.5]}[view];
  camera.position.set(...p);camera.up.set(0,1,0);orbit.target.set(0,0,0);camera.lookAt(0,0,0);
  if(resetZoom)camera.zoom=1;orbit.update();resize();
}
function resize(){
  const w=Math.max(1,vp.clientWidth),h=Math.max(1,vp.clientHeight),a=w/h;
  const span=model?.bounds||5.1;
  // Horizontal extent protects every mechanism in portrait previews.
  const vw=Math.max(span*1.27,span*.86*a);
  camera.left=-vw/2;camera.right=vw/2;camera.top=vw/a/2;camera.bottom=-vw/a/2;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
  draw();
}
function disposeModel(group){
  const geos=new Set();
  group.traverse(o=>{if(o.isMesh)geos.add(o.geometry);});
  geos.forEach(g=>g.dispose());
}
function choose(id,reset=true){
  if(!Object.hasOwn(modelFactories,id))throw new Error('Unknown mechanism: '+id);
  if(model){scene.remove(model.group);disposeModel(model.group);}
  selected=id;model=modelFactories[id]();scene.add(model.group);
  if(reset)time=0;
  const def=mechanisms[id];
  $('title').textContent=def.title;$('short').textContent=def.short;
  $('formula').textContent=def.formula;$('terms').textContent=def.terms;$('description').textContent=def.description;$('renderFormula').textContent=def.formula;$('renderTerms').textContent=def.terms;
  $('time').max=def.duration;
  [...$('mechanisms').children].forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.id===id)));
  setCamera();draw();
}
function draw(){
  if(!model)return;
  model.update(time,speed,explosion);
  renderer.render(scene,camera);
  $('timeLabel').textContent=time.toFixed(2)+' s';
  $('time').value=time;
  // Update text nodes in place, not rebuilding DOM each frame.
  const values=mechanisms[selected].metrics(time,speed);
  const metrics=$('metrics');
  if(metrics.children.length!==values.length){
    metrics.replaceChildren(...values.map(()=>{const d=document.createElement('div');d.className='metric';d.append(document.createElement('span'),document.createElement('strong'));return d;}));
  }
  values.forEach((value,i)=>{metrics.children[i].children[0].textContent=value.label;metrics.children[i].children[1].textContent=value.value;});
  if(renderMode)$('renderMetrics').textContent=values.map(v=>v.label+': '+v.value).join('  ·  ');
}
function setPlaying(value){
  playing=value;lastTime=null;$('play').textContent=playing?'❚❚':'▶';
  $('play').setAttribute('aria-label',playing?'Pause animation':'Play animation');
}
function setSpeed(v){speed=clamp(Number(v),.25,2);$('speed').value=speed;$('speedLabel').textContent=speed.toFixed(2)+'×';draw();}
function setExplosion(v){explosion=clamp(Number(v),0,1);$('explode').value=explosion;$('explodeLabel').textContent=Math.round(explosion*100)+'%';draw();}
function setView(v){if(!['iso','front','side'].includes(v))throw new Error('Unknown view');view=v;$('view').value=v;setCamera();}
function setAspect(v){if(!['free','16:9','9:16'].includes(v))throw new Error('Unknown aspect');$('aspect').value=v;stage.classList.toggle('landscape',v==='16:9');stage.classList.toggle('portrait',v==='9:16');resize();}

Object.entries(mechanisms).forEach(([id,def],index)=>{
  const b=document.createElement('button');b.className='choice';b.dataset.id=id;b.setAttribute('aria-pressed','false');
  const number=document.createElement('b');number.textContent=String(index+1).padStart(2,'0');
  const label=document.createElement('span');label.textContent=def.title;b.append(number,label);
  b.addEventListener('click',()=>choose(id));$('mechanisms').appendChild(b);
});
$('play').onclick=()=>setPlaying(!playing);
$('reset').onclick=()=>{time=0;draw();};
$('time').oninput=()=>{setPlaying(false);time=Number($('time').value);draw();};
$('speed').oninput=()=>setSpeed($('speed').value);
$('explode').oninput=()=>setExplosion($('explode').value);
$('view').onchange=()=>setView($('view').value);
$('aspect').onchange=()=>setAspect($('aspect').value);
$('snapshot').onclick=()=>{
  draw();
  renderer.domElement.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=selected+'-'+time.toFixed(2)+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  },'image/png');
};
new ResizeObserver(resize).observe(vp);
orbit.addEventListener('change',()=>draw());
choose(selected);
setSpeed(1);setExplosion(0);setPlaying(playing);
if(params.has('view')){const v=params.get('view');if(['iso','front','side'].includes(v))setView(v);}

/** Stable public rendering contract. The render entry point has no wall-clock movement. */
window.cutawayLab={
  ready:true,
  choose,
  setFrame(seconds){
    if(!Number.isFinite(seconds)||seconds<0)throw new Error('Invalid seconds');
    setPlaying(false);time=seconds;draw();
  },
  setOptions(options={}){
    if(options.mechanism!==undefined)choose(options.mechanism);
    if(options.speed!==undefined){if(!Number.isFinite(options.speed))throw new Error('Invalid speed');setSpeed(options.speed);}
    if(options.explosion!==undefined){if(!Number.isFinite(options.explosion))throw new Error('Invalid explosion');setExplosion(options.explosion);}
    if(options.view!==undefined)setView(options.view);
    if(options.aspect!==undefined)setAspect(options.aspect);
  },
  getState(){return {mechanism:selected,time,speed,explosion,view,playing,width:vp.clientWidth,height:vp.clientHeight};}
};
if(!renderMode){
  function tick(now){
    requestAnimationFrame(tick);
    if(playing){if(lastTime!==null)time=sceneTime(time+Math.min((now-lastTime)/1000,.1),mechanisms[selected].duration);lastTime=now;draw();}
  }
  requestAnimationFrame(tick);
}

}
