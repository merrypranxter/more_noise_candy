export const STRATA_PLACEMENTS=['Sculpture','Strata Relief','Strata Skin','Strata + Sculpture'] as const;
export const STRATA_FAMILIES=["Riley Current","Complex Singularities","Living Agate","Fold Catastrophe","Interlocking Ribbons","Mobius Current","Scalloped Rosettes","Dipole Potential","Mirror Folding","Shear Flow","Wave Interference","Axial Whorls","Fordite Cutaway","Faulted Strata","Orbital Polish","Blooming Deposits","Erosion Delta","Compression Basin","Cassini Ovals","Gyroid Pulse","Quasicrystal Flux","Trochoid Blossom","Harmonic Knots","Complex Cubic","Log Spiral Shells","Voronoi Drift","Hyperbolic Weave","Superformula Flowers","Diamond Surface","Chevron Whirl","Tropical Terraces","Turing Labyrinth","Vortex Street","Chladni Webs","Umbilic Stars","Spirograph Gears","Lagrange Garden"] as const;
export const STRATA_COUPLINGS=['Whirl Flow','Pressure','Taffy Fold','Phase Imprint','Local Twist'] as const;
export type StrataPlacement=typeof STRATA_PLACEMENTS[number];
export type StrataFamily=typeof STRATA_FAMILIES[number];
export type StrataCoupling=typeof STRATA_COUPLINGS[number];
