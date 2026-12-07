# Native biological geometry — batch 04

Six original biology-inspired sculptures, not scientific models of individual species.

- Silica Diatom: elongated hollow implicit ellipsoid, staggered cylindrical pores, central raphe and retained rim. Real surface perforations, sampled on a finite 60³ grid.
- Radiolarian Exoskeleton: indexed geodesic skeleton extracted from a subdivided icosahedron, baked struts and spherical junctions, twelve tapered radial spines.
- Voronoi Cellarium: 30 deterministic volumetric sites, nearest-to-third-nearest distance gap selects triple-junction struts, smoothly bounded by an ellipsoid. 46³ implicit mesh extraction.
- Phyllotactic Carapace: 105 Fibonacci-distributed, tilted elliptical scales on an ovoid internal body.
- Xenovascular Tree: recursively split, tapered, gently curved three-dimensional vascular tubes, overlapping smooth junctions.
- Coccolith Rosette: 32 golden-angle oriented plates, each composed of two elliptical rings and eight spokes, around a central body.

All meshes are baked into common object coordinates and centered/normalized to the 3-unit maximum dimension used by the shared geometry proposal. Constructed on selection, not per frame. Merged primitives preserve disconnected and overlapping surfaces; no boolean fusion is claimed. Implicit fields are reusable by a future crossbreeding module. Existing scalar rendering, loop clock, export and SHAPESHIFT repository remain untouched.

Grid resolution, generation latency, mesh complexity and visual appearance are provisional until browser/iPhone testing resumes.