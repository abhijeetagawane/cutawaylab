import test from 'node:test';
import assert from 'node:assert/strict';
import {gearState,sliderState,rackState,sceneTime,TAU,mechanisms} from '../src/mechanics.js';
const close=(a,b,eps=1e-10)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
test('external gears reverse direction and conserve tooth-pitch travel',()=>{
  for(let angle=-TAU;angle<=TAU;angle+=.1){
    const s=gearState(angle,16,32);
    close(s.output,-angle/2);close(s.input*16+s.output*32,0);
    assert.equal(s.ratio,2);
  }
});
test('slider-crank rod length is constant and stroke equals twice crank radius',()=>{
  const r=.58,L=1.75;
  for(let theta=0;theta<TAU;theta+=.013){
    const s=sliderState(theta,r,L);
    close(Math.hypot(s.sliderX-s.pinX,s.pinY),L);
    assert.ok(s.sliderX>=L-r-1e-10&&s.sliderX<=L+r+1e-10);
  }
  close(sliderState(0,r,L).sliderX-sliderState(Math.PI,r,L).sliderX,2*r);
});
test('rack travel equals pitch radius times radians and reverses continuously',()=>{
  close(rackState(1.3,.75).displacement,.975);
  close(rackState(-1.3,.75).displacement,-.975);
});
test('invalid mechanics and timeline inputs reject nonfinite and impossible values',()=>{
  assert.throws(()=>gearState(NaN,16,32));assert.throws(()=>gearState(1,0,32));
  assert.throws(()=>sliderState(1,3,1));assert.throws(()=>rackState(0,-1));
  assert.throws(()=>sceneTime(1,0));assert.throws(()=>sceneTime(Infinity,8));
  close(sceneTime(-1,8),7);close(sceneTime(9,8),1);
});
test('all mechanism metrics remain finite over default timelines',()=>{
  for(const def of Object.values(mechanisms))for(let t=0;t<=def.duration;t+=.17)
    assert.ok(def.metrics(t).every(m=>!/(NaN|Infinity)/.test(m.value)));
});
