# Proof Roll & Undercut — Subgrade Diorama

Interactive 3D earthwork visualization illustrating conceptual subgrade proof rolling, wet-clay pumping, permanent wheel rutting, undercut replacement, woven geotextile separation fabric, and Graded Aggregate Base Course (GABC) lift stabilization.

> **Disclaimer:** Conceptual educational visualization only. Not intended for pavement design, undercut quantity estimation, construction approval, or PE sign-off. Always follow project specifications, geotechnical guidance, and a licensed Professional Engineer (PE).

## Features

- **Spring Thaw / Overcast Corridor:** Matte low-poly Three.js diorama with cool overcast lighting, saturated clay pocket cutaway, damp crushed-stone stockpiles, safety barrels, dormant spring trees, and melting thaw puddles.
- **Real-Time Deformable Subgrade Grid:** Loaded tandem-axle dump truck with spinning wheels and attached contact shadow drives across a dynamic vertex grid that depresses under the tires, builds permanent wheel ruts, and heaves clay shoulders during pumping conditions.
- **Dynamic Lift Layers:** Adjust **subgrade moisture**, **undercut depth**, **GABC lift thickness**, **geotextile separation fabric**, and **truck gross weight** while watching cross-section layers resize live.
- **US Customary / SI Metric Units:** Live toggle (`in` / `mm` and `tons` / `t`).
- **Performance & Mobile-First UX:** Cached shadow map (`shadowMap.autoUpdate = false`), capped Retina DPR (`1.5`), zero live-HUD backdrop blurs, loading screen, click-to-minimize FPS pill, single-row mobile telemetry bar, and compact bottom-sheet drawer.
- **Showcase Video Export:** Built-in `MediaRecorder` compositor (`R` shortcut or discreet footer `Rec` trigger) supporting **1:1** / **16:9** at **1080p / 2K / 4K**.

## Local Development

```bash
npm install
npm run dev
```

Build for static deployment (`base: './'`):

```bash
npm run build
npm run preview
```

## Tech Stack

- Vanilla JavaScript (ES Modules)
- [Three.js](https://threejs.org/) (`WebGLRenderer`, `OrthographicCamera`, `OrbitControls`, `PCFSoftShadowMap`, `ACESFilmicToneMapping`)
- [Vite](https://vite.dev/) (`base: './'`)
