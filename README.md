# Disaster Ready Simulator: The Quiet Floor

> **TRAINING SIMULATION ONLY.** This is a purely client-side educational decision-making simulation with no graphic content, no backend, and no external runtime network requests.

## Concept

A normal Tuesday afternoon on Floor 4 of a seven-storey office building (`SafeSpace Workplace`). A fault in a service shaft is producing smoke that nobody has named yet. The software looks calm, cream, and ordinary. Polite announcements and confident colleagues give plausible, institutional instructions that contradict what you can sense—asking you to choose between passive obedience and personal responsibility.

Two scenarios share the same deterministic engine:
- **Floor 4 — Fire** (Primary scenario, `src/scenarios/fire.ts`)
- **Floor 4 — Tremor** (Stretch earthquake scenario, `src/scenarios/earthquake.ts`)

## The Deliberate 15-Second Silence (Design Feature R3)

When the user dismisses the pre-run Content Note, the run opens with **exactly 15,000 ms of near-total silence and inactivity**:
- No dialogue, no prompts, no sound, no animated text, no tooltips, and no scripted motion except faint ambient dust/light.
- There is no extra "Start" button after the Content Note; the silence itself is the first test.
- Clicking or key-activating unlabeled-but-focusable objects in the Floor 4 map (alarm pull station, workstation desk, corridor door, colleague's desk, exits) or typing in the chat channel counts as initiative (`firstActionMs`).
- If no initiative action occurs within those 15 seconds, `waitedForOthers = true` is recorded internally, capping the outcome at Tier D (`Missed window`) while letting the full 04:00 scenario play out to the Final Incident Report.

## How R5 (No Immediate Feedback) Is Guaranteed

- Every option on every decision card (`D1`–`D7`) invokes the exact same neutral acknowledgement path: the card closes cleanly in 300 ms ease-out and appends a rotated neutral line (`Okay.` / `Noted.` / `Thanks.`) to the channel feed, completely independent of the option selected.
- The live HUD (`Safe egress window` countdown and `Hazard level (environment)` meter) is driven strictly by monotonic elapsed time (`performance.now() - startedAt`) and a fixed environment curve—never by user choices.
- All consequences accumulate silently in `Hidden` state and are revealed only in the lazy-loaded **Final Incident Report**.

## How Calm Mode Works

- Persisted in `localStorage` and automatically enabled when `prefers-reduced-motion: reduce` is active.
- Sets `data-calm="true"` on `<html>`, disabling all CSS animations, transitions, and smooth scrolling.
- Switches the React Three Fiber `<Canvas>` to `frameloop="demand"` (single static frame, no camera dolly, no haze drift, responder vehicles placed in final position).
- Routes all GSAP, Motion, and `react-bits` components through `<Motion>` / `useMotion()` (`src/a11y/Motion.tsx`) to swap in static fallbacks.
- Keeps countdown digits updating once per second as plain text, with zero pulsing or particles.
- Verified with WCAG 2.3.1 flash audit (`npm run flash-audit`, checking zero animations above 2 Hz).

## Architecture

- `src/engine/` — Pure client-side monotonic clock (`clock.ts`), Zustand store (`store.ts`), timeline & environment hazard curve (`timeline.ts`), seeded deterministic decision shuffling & neutral rotation (`decisions.ts`), hidden state (`hidden.ts`), and pure `buildReport` (`report.ts`).
- `src/scenarios/` — Pure data scripts (`fire.ts`, `earthquake.ts`).
- `src/scene3d/` — R3F 7x7 city block (`CityScene.tsx`, `layout.ts`), environment haze (`Haze.tsx`), responder vehicles (`Responders.tsx`), and report route lines (`PathLines.tsx`).
- `src/ui/` — 56 px HUD, 58%/42% laptop portal (`1366x768` no-scroll), SVG Floor 4 map, chat/PA feed, and reserved-height decision dock.
- `src/art/` — Hand-authored SVG floor plan, 5 dual-pose flat character avatars, 9 icons, haze layers, and report graphics.
- `src/Report/` — Lazy-loaded 8-section Final Incident Report with PNG (`html2canvas`) and print/PDF export.
- `src/a11y/` — `<Motion>` gate, `useCalm()`, Web Audio PA chime, and `speechSynthesis` PA announcer (off by default).

## 90-Second Demo Script

1. Dismiss the Content Note and let the **15 seconds of silence** play out in front of the audience without speaking.
2. Point out the polite **PA-1 announcement** (`Anil Rao`) and the confident colleague (**Dev**).
3. Select the calm, obedient option and show that the screen stays completely ordinary (no red, no score, neutral `Okay.`).
4. Open the **Final Incident Report** and let **The First Fifteen Seconds** poster land.
5. Toggle **Calm Mode** live in the header to demonstrate all motion and 3D framing stopping immediately.
6. Press **Replay** to reset cleanly back to the 15-second silence.

## Development & Static Deployment

```bash
npm install
npm run build       # TypeScript + production bundle in dist/
npm run lint        # oxlint static checks
npm test            # Vitest unit & component tests
npm run flash-audit # WCAG 2.3.1 animation rate audit
npm run test:e2e    # Playwright E2E suite at 1366x768
```

Deploy `dist/` to **Vercel**, **Netlify**, or **GitHub Pages**. Zero environment variables or backend services are required.

## Credits

- **3D City Assets:** `kit-cidade-lowpoly` by **kayquer** (CC0 Public Domain) — stored locally in `public/models/city/`.
- **Realistic Architectural Skyline Engine:** Adapted from `map3d` by **cartesiancs** (MIT License) — offline footprint triangulation, single-draw-call extruded PBR buildings, and procedural IBL lighting.
- **3D VRM Humanoid Demonstrator:** `human-three-vrm` by **Vladimir Mandic** (MIT License) — `@pixiv/three-vrm` + `victoria-jeans.vrm` stored locally in `public/models/human/`.
- **UI Motion Components:** `react-bits` by **David Haz** (MIT + Commons Clause) — `BlurText`, `SplitText`, `CountUp`, `DecryptedText`, `AnimatedList`, `SpotlightCard`, `Particles`, `Dock`.
- **Fonts:** Self-hosted `Inter` and `Source Serif 4` via `@fontsource`.
