# Piyush Kariwal — Research, Code & Personal Footnotes

A personal portfolio with selected quantitative research, engineering projects, public GitHub work, and original conversational humor. It opens in a full-width, scroll-responsive 3D after-hours study. A notebook writes three questions, deals the three featured projects as cards, and the camera lands on the page, which becomes the warm paper of the work section. Compact field notes and an ink-dark closing follow. Room 9 is reachable through the study's hidden floor plan.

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
| `src/casino/CasinoPage.tsx`, `casino.css` | Study integration, selected project stories, personality, and contact |
| `src/casino/content.ts` | Shared project summaries, methods, reported study results, skills, and source links |
| `src/casino/CurrentWork.tsx`, `github.ts`, `current-work.css` | Recent public GitHub repositories with cache, loading, offline, and retry states |
| `src/casino/AfterHoursStudy.tsx`, `after-hours-study.css`, `after-hours/` | Lazy-loaded 3D study (`StudyStage` shot list and lighting, `StudySet` room and props, `Notebook` self-writing book, `textures` procedural materials), scroll chapters, desk interactions, and still-image fallback |
| `src/casino/ProjectMechanism.tsx`, `project-mechanism.css` | Scroll-driven order-splitting canvas for the execution project, scroll-revealed diagrams for the other two. Execution schedules are illustrative, not study data |
| `src/casino/usePortfolioMotion.ts` | Work-story entrances, reading progress, and reduced-motion support |
| `src/casino/ComedyInterlude.tsx`, `comedy-interlude.css` | Interactive Chess/Poker/Bad jokes conversation, with original cycling lines |
| `src/casino/PortfolioBackground.tsx`, `portfolio-background.css` | Retained decorative background from the previous iteration; currently unused |
| `src/casino/ProjectDialog.tsx`, `overlays.css`, `useDialog.ts` | Project details and accessible overlays |
| `src/casino/SlotMachine.tsx`, `slot-machine.css`, `slots/` | Optional skill machine and project recommendations |
| `src/casino/FloorPlan.tsx` | Illustrated map leading to Room 9 |
| `src/casino/RoomNine.tsx`, `room-nine.css`, `room/` | Lazy-loaded interactive study and flat fallback |
| `src/App.tsx` | Overlay state, sound toggle, local discoveries, room loading/error recovery |
| `src/index.css`, `index.html` | Shared fonts, base styles, page title, and metadata |

The GitHub section shows recent public pushes, not a claim that a project is currently in progress. Profile and project links point to `github.com/Goodest-ai`. The project content retains the reported study context. Research experience is described without claiming an active internship.

## Interaction and accessibility

Project buttons and the complete index open detail dialogs. Escape closes overlays, Tab stays within them, and focus returns to the entry control on exit. The study spans three scroll chapters, with a lamp, card, and chess knight to inspect, and a fixed header and skip link keep the work one click away. Its object panel makes the interactions available by keyboard. Turning the lamp off reveals notes in glowing ink that point to the nine of diamonds, the nine points to the drawer, and the knight opens it, leading to the floor plan and Room 9. Reduced-motion preferences show the study at rest. If WebGL fails, an illustrated still preserves the scene and text.

The older skill machine remains disabled through `PLAYGROUND_ENABLED` in `CasinoPage.tsx`. Project methods and skills remain visible in the work stories and detail dialogs. The floor plan is available through the study drawer and a small footer clue.

Study object discoveries are stored locally under `pk-after-hours-discoveries-v1`. Room discoveries use `house-of-piyush:discoveries:v1`. Clearing those entries resets the exploration. The GitHub module separately caches public repository metadata, with a visible checked time and a refresh action.

## Verification

Run the build and targeted lint commands. Review 320px, 390px, 768px, and 1440px layouts for overflow and readable content. Check the three scroll chapters, desk object controls, floor plan and Room 9 flow, project dialogs, source links, GitHub loading/failure states, keyboard focus, reduced motion, static fallback, and conversation topics. The repository currently uses manual browser checks alongside TypeScript and ESLint rather than a dedicated browser test suite.

See [build notes](docs/build-notes.md) for artwork provenance and design details. Retained legacy UI files live in `src/components/` and are not the active page.

## License

[MIT](LICENSE).
