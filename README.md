# Piyush Kariwal — Research, Code & Personal Footnotes

A personal portfolio with selected quantitative research, engineering projects, public GitHub work, and original conversational humor. The main page uses warm paper, ink typography, handwritten margin notes, a real scroll-responsive 3D chess/card sculpture, compact field notes, and native scrolling. The skill machine and Room 9 are retained for a later iteration and currently have no public entry.

Built with React 18, TypeScript, Vite, GSAP, Three.js, and React Three Fiber.

## Run locally

```sh
npm install
npm run dev
```

Open the address Vite prints, usually `http://localhost:5173`. The development server exposes the host for device testing.

```sh
npm run build
npm run preview
npx eslint src/App.tsx src/casino
```

The build checks TypeScript and creates `dist/`. The targeted lint command checks the active portfolio. `npm run lint` also checks retained legacy components, which have existing baseline issues and are not mounted by the current application.

## Structure

| Location | Purpose |
| --- | --- |
| `src/casino/CasinoPage.tsx`, `casino.css` | Typographic opening, selected project stories, personality, optional playground, contact |
| `src/casino/content.ts` | Shared project summaries, methods, reported study results, skills, and source links |
| `src/casino/CurrentWork.tsx`, `github.ts`, `current-work.css` | Recent public GitHub repositories with cache, loading, offline, and retry states |
| `src/casino/ScrollSculpture.tsx` | Lazy-loaded hero sculpture with scroll choreography, demand rendering, and static fallback |
| `src/casino/usePortfolioMotion.ts` | Hero scroll choreography, staggered work-story entrances, progress, and reduced-motion support |
| `src/casino/ComedyInterlude.tsx`, `comedy-interlude.css` | Interactive Chess/Poker/Bad jokes conversation, with original cycling lines |
| `src/casino/PortfolioBackground.tsx`, `portfolio-background.css` | Retained decorative background from the previous iteration; currently unused |
| `src/casino/ProjectDialog.tsx`, `overlays.css`, `useDialog.ts` | Project details and accessible overlays |
| `src/casino/SlotMachine.tsx`, `slot-machine.css`, `slots/` | Optional skill machine and project recommendations |
| `src/casino/FloorPlan.tsx` | Illustrated map leading to Room 9 |
| `src/casino/RoomNine.tsx`, `room-nine.css`, `room/` | Lazy-loaded interactive study and flat fallback |
| `src/App.tsx` | Overlay state, sound toggle, local discoveries, room loading/error recovery |
| `src/index.css`, `index.html` | Shared fonts, base styles, page title, and metadata |

The GitHub section shows recent public pushes, not a claim that a project is currently in progress. Profile and project links point to `github.com/Goodest-ai`. The project content was adapted from the previous portfolio and retains the reported study context. Research experience is described without claiming an active internship.

## Interaction and accessibility

Project buttons and the complete index open detail dialogs. Escape closes overlays, Tab stays within them, and focus returns to the entry control on exit. The primary page remains visible without animation. Reduced-motion preferences disable scroll effects and keep the sculpture still. The hero sculpture loads separately from the main page, settles into a sticky desktop visual column, and stacks normally on smaller screens. If its import or WebGL rendering fails, a matching static composition preserves the layout.

The base portfolio currently defers the playground: `PLAYGROUND_ENABLED` in `CasinoPage.tsx` is false, so the skill machine, sound toggle, and map/Room 9 entrance are not publicly rendered. Their components remain available for later work. Project methods and skills remain visible in the work stories and detail dialogs.

When the retained playground is enabled, sound starts off. Discovery IDs are stored locally under `house-of-piyush:discoveries:v1`; clearing that entry resets the exploration. The GitHub module separately caches public repository metadata, with a visible checked time and a refresh action.

## Verification

Run the build and targeted lint commands. Review 360px, 659px, 768px, and 1440px layouts for overflow and readable content. Check project dialogs, source links, GitHub loading/failure states, keyboard focus, reduced motion, hover/focus responses, scroll progress, sculpture pose changes, reduced-motion/static fallback behavior, and the interactive conversation topics/cycling. If the playground is enabled in a later iteration, also verify slots, the map-to-room flow, and WebGL fallback. The repository currently uses manual browser checks alongside TypeScript and ESLint rather than a dedicated browser test suite.

See [build notes](docs/build-notes.md) for artwork provenance and design details. Retained legacy UI files live in `src/components/` and are not the active page.

## License

[MIT](LICENSE).
