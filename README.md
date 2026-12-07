# More Noise Candy

A clean-slate Vite / React / TypeScript / Three.js generative studio.

```sh
npm install
npm run dev
npm run build
```

Deploy the `dist` directory. No keys or server are required.

## Rendering
The first pass draws a living radial scalar background, then an unlit procedural mesh into the same RGBA16F linear-filtered target. Both shaders output the same scalar in RGB; only R is sampled. The second pass performs 16 Vogel disc taps at each of three scalar offsets, 82/18 diffusion/crisp blending, stepped pre-LUT dither, a cyclic six-stop Oklab interpolation, and emulsion grain followed by a shoulder and indigo floor. The final custom shader emits display-encoded sRGB directly; no built-in tone mapping or RGB blur is used.

All time dependence uses normalized loop progress. Rotation and palette cycling use integer turns. The boil count is rounded to duration times grain FPS. The camera fits the chosen canvas aspect. Preview DPR is capped at 2 and about 2.2 million pixels to protect mobile GPUs.

PNG captures the canvas alone. WebM uses MediaRecorder when the browser supports WebM, requests frames at 30fps across one exact mathematical cycle and rejects obvious timing overruns or backgrounding. MediaRecorder timestamps and frame delivery are controlled by the browser, so encoded frame count/duration are not guaranteed; PNG remains available on browsers without WebM support. Export uses the current canvas dimensions.

H hides or reveals the deck. No RGB lighting, PBR materials, or postprocessing framework.
