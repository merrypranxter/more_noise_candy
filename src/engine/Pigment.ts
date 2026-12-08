// Stable indices shared by the UI and the scalar / Colorama shaders.
export const PIGMENT_MODES=['Original Powder','Dry Spray','Risograph Clusters','Velvet Fibers','Lithographic Stipple','Marbled Dust','Pearlescent Speckle'] as const;
export const OPTICAL_MODES=['Radial Dispersion','Directional Prism','Tangential Halo','Crossed Birefringence','Liquid Lens','Spectral Contours'] as const;
export const SURFACE_MODES=['Plain Scalar','Interference Bands','Mineral Marbling','Cellular Ink','Silk Striations','Layered Isolines'] as const;
export const BACKGROUND_MODES=['Original Atmosphere','Nebula','Interference Fog','Radial Wells','Paper Wash','Quiet Field'] as const;
export type PigmentMode=typeof PIGMENT_MODES[number];
export type OpticalMode=typeof OPTICAL_MODES[number];
export type SurfaceMode=typeof SURFACE_MODES[number];
export type BackgroundMode=typeof BACKGROUND_MODES[number];
