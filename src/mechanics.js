/** Dimensionless educational kinematics. No forces, load or collision simulation. */
export const TAU = 2 * Math.PI;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (x, label) => {
  if (!Number.isFinite(x)) throw new TypeError(label + " must be finite");
  return x;
};
export function gearState(theta, teethA, teethB) {
  finite(theta, 'theta');
  if (![teethA, teethB].every(n => Number.isInteger(n) && n >= 3 && n <= 1000))
    throw new RangeError('Tooth counts must be integers in [3, 1000]');
  return {input: theta, output: -theta * teethA / teethB, ratio: teethB / teethA};
}
/** Inline slider-crank: coordinate measured from crank axis along slider line. */
export function sliderState(theta, radius, rodLength) {
  finite(theta, 'theta'); finite(radius, 'radius'); finite(rodLength, 'rodLength');
  if (!(radius > 0 && rodLength > radius)) throw new RangeError('Require L > r > 0');
  const pinX = radius * Math.cos(theta);
  const pinY = radius * Math.sin(theta);
  const sliderX = pinX + Math.sqrt(rodLength ** 2 - pinY ** 2);
  return {pinX, pinY, sliderX, sliderY: 0, stroke: 2 * radius, rodAngle: Math.atan2(-pinY, sliderX-pinX)};
}
/** A rack below a spur pinion. Positive CCW angle moves rack toward +x. */
export function rackState(theta, pitchRadius) {
  finite(theta, 'theta'); finite(pitchRadius, 'pitchRadius');
  if (pitchRadius <= 0) throw new RangeError('Pitch radius must be positive');
  return {theta, displacement: pitchRadius * theta};
}

export const mechanisms = {
  gears: {
    title: 'Spur gear pair', short: '01 / TRANSMISSION',
    description: 'A smaller driver makes two revolutions for every revolution of the larger driven gear. Contact reverses rotation.',
    formula: 'ω₂ = −ω₁ × Z₁/Z₂',
    terms: 'Z₁ = 16  •  Z₂ = 32  •  ratio 2:1',
    duration: 8,
    metrics(t, speed=1) {
      const s = gearState(t * TAU/4 * speed, 16,32);
      return [{label:'Input turns', value:(s.input/TAU).toFixed(2)},{label:'Output turns',value:(s.output/TAU).toFixed(2)},{label:'Reduction',value:'2 : 1'}];
    }
  },
  piston: {
    title: 'Slider–crank linkage', short: '02 / MOTION',
    description: 'A rotating crank drives a connecting rod and a piston along a straight line. The rod length stays constant as the crank turns.',
    formula: 'x = r cos θ + √(L² − r² sin² θ)',
    terms: 'r = 0.58  •  L = 1.75  •  stroke = 2r',
    duration: 8,
    metrics(t,speed=1) {
      const s=sliderState(t*TAU/4*speed,.58,1.75);
      return [{label:'Crank angle',value:((t*90*speed)%360).toFixed(0)+'°'},{label:'Slider x',value:s.sliderX.toFixed(2)},{label:'Stroke',value:s.stroke.toFixed(2)}];
    }
  },
  rack: {
    title: 'Rack and pinion', short: '03 / LINEAR DRIVE',
    description: 'A pinion rolls along a toothed rack. Reversing the rotation reverses the direction of linear travel.',
    formula: 'Δx = r × θ',
    terms: 'r = 0.75  •  θ in radians  •  pitch matched',
    duration: 8,
    metrics(t,speed=1) {
      const s=rackState(Math.sin(t*TAU/8*speed)*1.45,.75);
      return [{label:'Angle',value:(s.theta*180/Math.PI).toFixed(0)+'°'},{label:'Travel',value:s.displacement.toFixed(2)},{label:'Radius',value:'0.75'}];
    }
  }
};

export function sceneTime(t, duration) {
  finite(t, 'time'); finite(duration, 'duration');
  if (duration <= 0) throw new RangeError('Duration must be positive');
  return ((t % duration) + duration) % duration;
}
