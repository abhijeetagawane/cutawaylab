import * as THREE from 'three';
import {gearState, sliderState, rackState, TAU} from './mechanics.js';

const {Group, Mesh, MeshStandardMaterial, CylinderGeometry, BoxGeometry, Shape, Path, ExtrudeGeometry, Vector3, Quaternion} = THREE;
const Y = new Vector3(0,1,0);
const standard = (color, metalness=.45, roughness=.34) => new MeshStandardMaterial({color,metalness,roughness});
const steel = standard(0xbacbdd,.78,.32);
const graphite = standard(0x354b61,.58,.44);
const teal = standard(0x1bc9c0,.5,.31);
const orange = standard(0xe9a443,.45,.34);
const blue = standard(0x5d98c5,.5,.31);
const ghost = new MeshStandardMaterial({color:0xa1dbea,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide,roughness:.32});

function part(geometry, material, x=0,y=0,z=0) {
  const m=new Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;
}
function zCylinder(radius,height,mat,x=0,y=0,z=0) {
  const m=part(new CylinderGeometry(radius,radius,height,48),mat,x,y,z);m.rotation.x=Math.PI/2;return m;
}
function xCylinder(radius,height,mat,x=0,y=0,z=0,open=false,thetaStart=0,thetaLength=TAU) {
  const m=part(new CylinderGeometry(radius,radius,height,64,1,open,thetaStart,thetaLength),mat,x,y,z);
  m.rotation.z=-Math.PI/2;return m;
}
function ring(outer,inner,depth,mat) {
  const shape=new Shape();shape.absarc(0,0,outer,0,TAU,false);
  const hole=new Path();hole.absarc(0,0,inner,0,TAU,true);shape.holes.push(hole);
  const g=new ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:48});g.translate(0,0,-depth/2);
  return part(g,mat);
}
/** Deliberately schematic tooth profile; pitch radii and speed relation are exact. */
export function gearGeometry(teeth,pitch,thickness=.3) {
  const step=TAU/teeth, addendum=pitch/teeth*1.15, root=pitch-addendum*1.15, tip=pitch+addendum;
  const shape=new Shape();
  for(let k=0;k<teeth;k++) {
    const middle=k*step;
    for (const [fraction,radius] of [[-.5,root],[-.34,root],[-.21,tip],[.21,tip],[.34,root],[.5,root]]) {
      const a=middle+fraction*step,x=radius*Math.cos(a),y=radius*Math.sin(a);
      if(k===0 && fraction===-.5)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
  }
  shape.closePath();
  const hole=new Path();hole.absarc(0,0,pitch*.24,0,TAU,true);shape.holes.push(hole);
  const g=new ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,steps:1,curveSegments:32});
  g.translate(0,0,-thickness/2);return g;
}

function gear(teeth,pitch,mat) {
  const g=new Group();
  g.add(part(gearGeometry(teeth,pitch,.29),mat));
  g.add(ring(pitch*.42,pitch*.24,.36,steel));
  const inlay=ring(pitch*.75,pitch*.68,.025,graphite);inlay.position.z=.164;g.add(inlay);
  // Four flush decorative fasteners keep rotation easy to read.
  for(let i=0;i<4;i++) {
    const a=TAU*i/4;
    g.add(zCylinder(pitch*.048,.045,steel,pitch*.53*Math.cos(a),pitch*.53*Math.sin(a),.17));
  }
  return g;
}
function rodBetween(mesh,a,b) {
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  const d=b.clone().sub(a);mesh.scale.y=d.length();
  mesh.quaternion.setFromUnitVectors(Y,d.normalize());
}
function frameRail(x,y,w,h) {
  const mat=graphite;
  return part(new BoxGeometry(w,h,.15),mat,x,y,-.48);
}
function axle(radius,x,y) {return zCylinder(radius,1.05,steel,x,y,-.25);}

function makeGears() {
  const group=new Group(), ra=.78, rb=1.56;
  const xA=-1.35,xB=xA+ra+rb;
  const a=gear(16,ra,teal), b=gear(32,rb,orange);
  a.position.set(xA,0,0);b.position.set(xB,0,0);
  group.add(frameRail(-.15,-.02,4.9,.31),axle(ra*.22,xA,0),axle(rb*.22,xB,0),a,b);
  const supports=new Group();
  for(const [x,r] of [[xA,ra],[xB,rb]]) {
    const disc=ring(r*.39,r*.23,.12,blue);disc.position.set(x,0,-.44);supports.add(disc);
  }
  group.add(supports);
  return {group, bounds:5.1, update(t,speed,explode){
    const s=gearState(t*TAU/4*speed,16,32);
    a.rotation.z=s.input;
    // At theta=0 a tooth faces the opposite wheel's gap.
    b.rotation.z=s.output+Math.PI/32;
    a.position.z=explode*.60;b.position.z=explode*.18;
    supports.position.z=-explode*.35;
  }};
}
function makePiston() {
  const group=new Group(), r=.58,L=1.75, cx=-1.45;
  const wheel=new Group();wheel.position.x=cx;
  wheel.add(zCylinder(.88,.24,graphite));
  const rim=ring(.80,.61,.13,steel);rim.position.z=.15;wheel.add(rim);
  const spoke=part(new BoxGeometry(1.27,.19,.15),teal,0,0,.13);wheel.add(spoke);
  wheel.add(zCylinder(.17,.33,steel,0,0,.02),zCylinder(.13,.2,orange,r,0,.25));
  const barrel=xCylinder(.56,2.1,ghost,1.10,0,0,true,Math.PI*.55,Math.PI);
  const frontRing=xCylinder(.60,.14,blue,2.10,0,-.04,true);
  const rearRing=xCylinder(.60,.14,blue,.08,0,-.04,true);
  const piston=new Group();
  piston.add(xCylinder(.44,.63,teal,0,0,0));
  piston.add(xCylinder(.465,.08,steel,.19,0,0),xCylinder(.465,.08,steel,-.19,0,0));
  piston.add(zCylinder(.10,.88,orange,0,0,0));
  const rod=part(new CylinderGeometry(.105,.105,1,16),orange);
  const eyeA=zCylinder(.16,.14,steel),eyeB=zCylinder(.17,.14,steel);
  group.add(frameRail(.25,-.68,4.7,.19),wheel,barrel,frontRing,rearRing,piston,rod,eyeA,eyeB);
  return {group,bounds:5.0,update(t,speed,explode) {
    const theta=t*TAU/4*speed,s=sliderState(theta,r,L);
    wheel.rotation.z=theta;
    const plane=.24;
    const pin=new Vector3(cx+s.pinX,s.pinY,plane);
    const slider=new Vector3(cx+s.sliderX,0,plane);
    rodBetween(rod,pin,slider);eyeA.position.copy(pin);eyeB.position.copy(slider);
    piston.position.set(slider.x,0,0);
    // Housing separates; the linkage stays in its physical operating plane.
    barrel.position.z=-explode*.75;frontRing.position.z=-explode*.5;rearRing.position.z=-explode*.5;
  }};
}
function rackTooth(pitch,depth) {
  const s=new Shape();
  s.moveTo(-pitch*.43,0);s.lineTo(-pitch*.22,depth);s.lineTo(pitch*.22,depth);s.lineTo(pitch*.43,0);s.closePath();
  const g=new ExtrudeGeometry(s,{depth:.28,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1});g.translate(0,0,-.14);return g;
}
function makeRack() {
  const group=new Group(), radius=.75,n=16,pitch=TAU*radius/n;
  const pinion=gear(n,radius,teal);pinion.position.y=.45;
  const rack=new Group();rack.position.y=.45-radius;
  // Teeth cross pitch line; root and tip geometry is educational, not CNC-ready.
  rack.add(part(new BoxGeometry(4.4,.25,.28),orange,0,-.20,0));
  const tooth=rackTooth(pitch,.14);
  for(let i=-7;i<=7;i++)rack.add(part(tooth,orange,i*pitch+.5*pitch,-.075,0));
  const rail=part(new BoxGeometry(5.1,.14,.5),graphite,0,-.82,0);
  const shaft=zCylinder(.165,1.0,steel,0,.45,-.24);
  const casing=ring(.46,.19,.09,blue);casing.position.set(0,.45,-.42);
  group.add(rail,shaft,casing,pinion,rack);
  return {group,bounds:6.0,update(t,speed,explode) {
    const s=rackState(Math.sin(t*TAU/8*speed)*1.45,radius);
    pinion.rotation.z=s.theta-Math.PI/2;
    rack.position.x=s.displacement;pinion.position.z=explode*.62;rack.position.z=-explode*.08;
    casing.position.z=-.42-explode*.30;
  }};
}

export const modelFactories={gears:makeGears,piston:makePiston,rack:makeRack};
