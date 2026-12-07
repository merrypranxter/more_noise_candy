# Native fractal laboratory — batch 03

Five new geometry-only specimens. All use the existing scalar mesh material and deterministic rotation/deformation. The implicit surface extractor was moved unchanged from ArchiveForms to ImplicitSurface so future cellular and geometry-fusion modules can reuse it.

- Mandelbulb Organ: power-eight spherical Mandelbulb, nine escape iterations, dilated exterior distance estimator, finite 48³ mesh sampling.
- Quaternion Julia Cocoon: fixed 3D slice of a quaternion quadratic Julia set, twelve iterations, dilated distance field, 48³ sampling.
- Velvet Menger Relic: rounded cube with two recursive Menger-style cross-cut scales and soft intersections.
- Sierpinski Coral: tetrahedral recursive sphere packing, three generations, 64 terminal spheres and a smooth union field. Not an exact Sierpinski tetrahedron.
- Recursive Pearl Bloom: recursively branching sphere buds, three generations, golden-angle placement, baked into a merged mesh. Not a boolean union.

These are finite-resolution sculptural approximations, not infinite mathematical fractals. Geometry is constructed on selection, never on every animation frame. New meshes use 3-unit bounding-box normalization. No additional render passes, dependencies, or SHAPESHIFT changes. Sampling cost, visual fidelity and mobile GPU limits remain to be measured when deployment resumes.