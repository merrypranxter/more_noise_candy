# Native hybrid geometry — batch 05

Six preset combinations of implicit fields using smooth union, intersection and subtraction. An additional interpolation operation is available in the typed field composition function for later custom breeding; it is not yet exposed as a separate preset or UI operation.

| Specimen | Parents | Operation |
|---|---|---|
| Mandelgyroid Organ | Mandelbulb + gyroid | Smooth intersection |
| Silica Julia Chimera | Diatom + quaternion Julia | Smooth union |
| Recursive Cellarium | Menger + Voronoi skeleton | Smooth intersection |
| Superformula Cytoskeleton | Superformula + Voronoi skeleton | Smooth intersection |
| Mycelial Torus | Lobed torus + gyroid | Smooth intersection |
| Fractal Amniotic Shell | Offset Mandelbulb shell + gyroid | Smooth subtraction |

Each hybrid has a versioned deterministic recipe, seed, strength, smoothing and domain warp. The Form tab exposes discrete strength levels and Breed variant / Original genes actions. Incrementing the seed deterministically changes parent-B scale, rotations, translation and warp phase. Geometry-only changes preserve the other studio settings. The discrete controls avoid rebuilding a CPU mesh on every slider event. The preset parent choices and operators are currently fixed; a future custom pairing lab can use the exported recipe type and field builder.

Fields are approximate rather than exact signed distances. The composed result is bounded, polygonized on a finite 46³ grid and normalized to the 3-unit convention. No additional render passes or dependencies. Geometry swaps create a candidate before disposing the previous specimen; empty/invalid hybrid bounds report a recoverable error. Browser build, mesh generation latency, visual fidelity and mobile performance remain unverified during the deployment freeze. SHAPESHIFT is unchanged.