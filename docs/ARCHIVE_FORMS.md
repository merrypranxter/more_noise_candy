# Archive sculpture grafts

This is a geometry-only adaptation of the artist's previous shaders. All forms use the existing scalar mesh material, shared HalfFloat framebuffer and unchanged Colorama diffusion/ink shader. All inherit periodic deformation and rotation. No feedback state, source RGB shaders, additional render passes or dependencies.

| Sculpture | Source | Adaptation |
|---|---|---|
| Gyroid Chroma Relic | [Gyroid Chroma Engine](https://github.com/merrypranxter/shader_files_2/blob/main/gyroid_chroma_engine_20260625_114808.js#L77-L93) | Original sin/cos implicit sheet, finite spherical envelope, smooth gradient normals, indexed marching tetrahedra. |
| Prismatic Mycelium | [Prismatic Mycelium Gyroid](https://github.com/merrypranxter/shader_files_2/blob/main/prismatic-mycelium-gyroid_20260622_185227.js#L52-L84) | Domain-warped primary gyroid with a secondary higher-frequency sheet, soft union and rounded envelope. Not the original WFC cell flips or colored volume. |
| Chimeric Cathedral | [Chimeric Prism Cathedral](https://github.com/merrypranxter/shader_files_2/blob/main/chimeric-prism-cathedral_20260624_204630.js#L169-L184) | Original eightfold polar arches, central star and outer ring interpreted as rounded spatial tubes and a rear crown. |
| Morphogenetic Fossil | [Morphogenetic Attractor](https://github.com/merrypranxter/shaderfiles3/blob/main/morphogenetic-attractor_20260809_090552.js#L138-L155) | Original dome/spine/rib blueprint interpreted as a 3D skeleton. No stateful Gray-Scott feedback. |

Implicit meshes are generated only on form selection, not each frame. Actual browser compile, mobile frame time and visual tuning are still required.
