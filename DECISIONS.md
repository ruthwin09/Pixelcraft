# Design & Implementation Decisions

All choices follow Section 1 (Hard Rules R1–R15) of the specification. Any necessary adaptations are logged below:

1. **Self-hosted fonts (`@fontsource/inter`, `@fontsource/source-serif-4`)**: Installed as npm dependencies so the bundle makes zero runtime network requests to external CDNs (R1).
2. **`react-bits` installation method**: Fetched the exact TS-Tailwind component sources (`BlurText`, `SplitText`, `CountUp`, `DecryptedText`, `AnimatedList`, `SpotlightCard`, `Particles`, `Dock`) from `DavidHDev/react-bits` into `src/components/reactbits/`. Removed the demo-only `@hugeicons` import inside `AnimatedList.tsx`'s unused `DEFAULT_ITEMS` sample array to avoid bundling an oversized unused icon pack; all runtime icons use our custom hand-authored SVG icon set (R8).
3. **`kit-cidade-lowpoly` models**: Copied the 23 exact `.glb` files listed in Section 8.4 (total 802 KB, well within the 6 MB budget) into `public/models/city/`. Attribution to `kayquer` (CC0) is included in both `README.md` and the in-app Credits modal.
4. **Vitest + Playwright configuration**: Configured `npm test` (`vitest run`) for unit tests in `tests/*.test.ts(x)` and `npm run test:e2e` (`playwright test`) for E2E specs in `tests/*.spec.ts`.
5. **Stretch Earthquake Scenario (`src/scenarios/earthquake.ts`)**: Implemented using the exact same engine state machine and selectable on the Intro screen alongside the primary Structural Fire scenario (`src/scenarios/fire.ts`).
6. **3D Spatial Floor 4 Interior (`src/scene3d/Floor4Interior3D.tsx`)**: Added an interactive R3F 3D architectural view of Floor 4 (workstations, Room 4B with Haris, service shaft, lifts, stairwells, fire door, pull station, ambient dust motes, and smooth damped camera transitions per decision) as the default view inside `FloorMap.tsx`, alongside a `3D Spatial | 2D Plan` toggle to inspect the hand-authored SVG floor plan (`FloorPlanSvg.tsx`). Keeps all R3/R5/R12 Calm Mode guarantees intact.
