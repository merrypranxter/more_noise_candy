# SHAPESHIFT 3D × MORE NOISE CANDY — shared geometry contract (proposed v1)

This is an architectural agreement for coordination, not a claim that the importer, publisher or live discovery is implemented. Noise Candy owns its renderer and library reader; SHAPESHIFT owns geometry generation and its authenticated publisher. Neither thread modifies the other application's engine.

## Two complementary creative paths

Noise Candy continues to develop its own native mathematical generators, archive-derived sculptures, geometry mutation, topology experiments and periodic deformation. SHAPESHIFT is an additional, independent source of special custom sculptures, not a replacement for native forms. Neither application depends on the other being online for its native features.

## Renderer boundary

All geometry providers should ultimately supply a normalized Three.js Group with optional animation and recipe metadata, ownership/disposal semantics, and a stable source ID. Native generators, archive-derived implicit meshes, locally uploaded GLB and remote library GLB should converge at this boundary. Assign Noise Candy's own scalar ShaderMaterial to compatible meshes; ignore imported colors, lighting, textures and materials. Preserve the HalfFloat scalar target, pre-LUT diffusion, Oklab Colorama and analog grain pipeline. Procedural effects use positions and normals, not mandatory UVs or assumptions about vertex layout.

## Asset conventions (proposal)

- Directory: public/models/ in the public merrypranxter/more_noise_candy repository. One self-contained binary glTF 2.0 (.glb) per sculpture, optional JSON recipe sidecar. No external texture or buffer dependencies in v1; no mandatory compression extensions.
- Right-handed, +Y up, +Z forward by library convention; native glTF units. Importer applies node transforms, centers by world-space bounding box and uniformly scales the largest dimension to 3.0 Noise Candy units. Preserve aspect and relative part transforms. Reject empty, nonfinite and degenerate bounds. Do not silently weld, close holes, simplify or repair topology.
- Preserve disconnected parts, open surfaces and unconventional topology. Importer validates triangle positions and indices, uses valid normals or generates them where absent, ignores UVs if unavailable, and uses a double-sided scalar material. Explicitly support static triangle meshes first; morph targets, skinning, instancing and animation clips require capability detection and renderer work before claiming support. Lines and points are not v1 triangle assets.
- Advisory mobile budget: prefer 10k–75k triangles, at most 150k for default mobile random selection, preferably below 5 MiB per GLB. Larger assets should be selectable with warning after validation, subject to hard byte/vertex caps established by device testing. These are proposed budgets, not yet enforced or benchmarked.

## Manifest

Authoritative discovery endpoint: https://raw.githubusercontent.com/merrypranxter/more_noise_candy/main/public/models/manifest.json

Proposed JSON example (illustrative, not a published sculpture):

```json
{
  "schemaVersion": 1,
  "models": [
    {
      "id": "example-sculpture",
      "name": "Example Sculpture",
      "file": "example-sculpture.glb",
      "revision": "sha256:<hex>",
      "bytes": 123456,
      "triangles": 20000,
      "tags": ["gyroid", "organic"],
      "recipe": "example-sculpture.recipe.json",
      "features": { "animations": false, "morphTargets": false, "skinning": false }
    }
  ]
}
```

Required fields: schemaVersion, models, and each model's unique stable id, name, file, revision. Other fields optional/advisory and validated when present. File/recipe paths are relative to the library root, restricted to safe paths without traversal or external origins. Revision is an asset content hash; prefer immutable versioned asset names for changed geometry. Publisher writes GLB and manifest in the same commit; reject conflicting updates and retry by merging against latest manifest. Reader validates versions, duplicate IDs, sizes and capabilities; caches by ID and revision, and falls back to built-ins when the library is unavailable. A manifest with no models is valid.

## Live discovery and security

A deployed Netlify public/models copy is a deployment snapshot, not a live catalog. Fetch the public GitHub raw manifest at runtime with revalidation/cache busting on demand, and fetch GLBs from the same trusted origin. GitHub/CDN propagation can delay visibility; this does not require a Noise Candy rebuild. Keep previously validated manifest during network errors. No GitHub credentials in client bundles, browser storage, public configuration or URLs. SHAPESHIFT publisher must use a trusted authenticated backend or equivalent scoped server-side GitHub integration; public reads need no authentication.

## Selection, randomization and lifecycle

Native / Library / Both source filter, independent geometry-only randomization, imported selection probability when Both is active, manual library chooser, and refresh action. Geometry swaps preserve palette, diffusion, grain, motion and other visual settings. The library is optional. Abort stale loads, retain the current artwork on failure, cache only a bounded number of assets, and dispose unreferenced geometry, textures/materials and CPU data with clear ownership. Preserve deterministic loop clock; animated asset support will need explicit clip timing and seam policies.

## Development order

Continue native sculpture exploration now. Introduce the provider boundary naturally before implementing the loader. Then add local GLB validation and normalization, runtime manifest discovery, library selection/randomization, and finally authenticated publishing coordinated with SHAPESHIFT. This draft can evolve with actual exported files and iPhone performance measurements. No change to the existing renderer is required for this documentation step.
