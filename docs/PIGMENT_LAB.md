# Batch 07 — pigment and optical laboratory

Original two-pass scalar / Colorama architecture retained. Defaults preserve original powder, radial spread, background and diffusion blend. Added modes are opt-in.

- Seven screen-space pigment modes including original powder: dry spray, clustered risograph, directional fibers, lithographic stipple, marbled dust and pearl speckle. Density-dependent pre-LUT noise and post-LUT emulsion use the same loop-quantized seed. Directional diffusion stretches existing Vogel sample offsets, not an extra blur pass.
- Six dispersion modes including original radial: directional, tangential, crossed, liquid, spectral contours. Displacement is applied before LUT; these are artistic optics approximations, not physical simulations.
- Six object-space ink fields including plain scalar. The undeformed shared position is interpolated to the fragment shader and changes the grayscale field before diffusion. No UVs, textures or topology assumptions; compatible with future static imports.
- Six background fields including original atmosphere. All optional fields use periodic time. Quiet field is static.
- Twelve additional six-stop palettes, preserving original five and indices; saturation, contrast and brightness are neutral by default.
- Separate Optics tab and compact two-row mobile navigation. Non-default modes set a visible mix on first selection. Existing scalar FBO, sample budget (16 Vogel taps times three channels, plus one center sample), original grain seed and export clock remain.

No new dependencies or render targets. New branches and surface fragment costs need real browser/iPhone verification. The original default math is retained apart from the extra center sample; actual visual equivalence remains untested. No deployment initiated. SHAPESHIFT untouched.