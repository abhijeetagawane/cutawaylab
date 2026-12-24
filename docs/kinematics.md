# Kinematic assumptions

CutawayLab uses ideal, dimensionless planar kinematics and educational geometry. It does not calculate collisions, forces, friction, mass, fatigue, heat, expansion, pressure, efficiency, fluid flow or performance. The displayed values are coordinate units, not calibrated lengths.

## External gears
For two ideal externally meshing spur gears, pitch-line speeds match and contact reverses direction. With tooth counts Z1 and Z2, the angular displacements satisfy `Z1 * θ1 + Z2 * θ2 = 0`. Gear #1 has 16 teeth and radius 0.78; gear #2 has 32 teeth and radius 1.56. Their pitch radii have the same ratio as their tooth counts, and their center distance is the sum of the pitch radii. The visible tooth profile is simplified and only illustrates the ratio. It is not an interference-free involute design.

Reference: [KHK gear nomenclature: number of teeth](https://khkgears.net/new/gear_knowledge/gear-nomenclature/number-of-teeth.html) and [intermeshing pitch circle](https://khkgears.net/new/gear_knowledge/gear-nomenclature/intermeshing-pitch-circle.html). 

## Slider–crank linkage
For an inline linkage with crank radius r and rigid connecting-rod length L > r, the crank pin is (r cos θ, r sin θ), while the slider is (x, 0). Enforcing the rigid rod length gives:

`(x - r cos θ)^2 + (r sin θ)^2 = L^2`

Taking the positive branch (slider on the right) gives `x = r cos θ + sqrt(L² - r² sin² θ)`. Its extremes occur at θ = 0 and π; their difference is 2r. The component shows this linkage in a transparent partial cylindrical housing, not the four-stroke engine cycle. 

Reference: [Robotica: slider–crank position constraints, section 2.2.1](https://doi.org/10.1017/S0263574724000171). The code uses a simple rigid-link special case.

## Rack and pinion
At the ideal pitch circle with no slip, the circular arc has length rθ; the rack below a counterclockwise pinion therefore travels toward positive x by `rθ`. With pitch radius 0.75, 16 teeth and pitch 2πr/16, the rack is driven through a sinusoidal angular displacement to keep its motion on the visible rail. The tooth profile is illustrative.

Reference: [KHK rack and pinion mounting reference](https://khkgears.net/pdf/2025/cp-racks-and-pinions.pdf).

## Rendering
The three camera presets show the same kinematic state. The exploded slider displaces selected parts along the depth axis for visibility; these offsets are not the physical operating position and should be labeled as exploded views. The axis positions of the planar linkage remain set by the equations. At nonzero explosion values, the teeth need not appear to be meshed.

Three.js references: [OrthographicCamera](https://threejs.org/docs/pages/OrthographicCamera.html), [OrbitControls](https://threejs.org/docs/pages/OrbitControls.html).
