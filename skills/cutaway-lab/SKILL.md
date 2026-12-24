---
name: cutaway-lab
description: Create and render original, deterministic educational 3D mechanism demonstrations with CutawayLab's reusable procedural models. Use when an explanation needs a gear pair, slider-crank linkage, or rack and pinion as a working animation.
---

# CutawayLab

Use the repository's documented scripts. Do not invent unsupported scene IDs, misrepresent simplified geometry as engineering simulation, or claim a render was produced without verifying it.

1. Select one of the supported mechanisms in README.md: gears, piston, rack. Read docs/kinematics.md to understand the actual model.
2. Choose the educational explanation, appropriate framing (portrait 9:16 or landscape 16:9) and a camera preset. Verify labels and visible parts in the local workbench.
3. Install dependencies with npm ci, run npm test and npm run build; ensure Chromium and FFmpeg are present.
4. Run npm run render with explicit --mechanism, --view, --width, --height, --seconds, --fps and --out. Use --overwrite only if replacement is intended. The output is silent by design. Do not auto-publish.
5. Inspect the resulting video file for dimensions, duration, animation and legible labels. Explain any remaining limitations. If adding audio later, use only authorized audio.

When extending the library, add a documented pure motion function, a procedural model factory and tests verifying invariant relationships. Preserve existing API and project license.
