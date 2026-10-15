# Build notes

## Current design

The portfolio centers Piyush’s identity, selected research, and software work. Warm butter paper (#f0eddf), charcoal ink (#20251c), lime highlighter, and small plum details replace the earlier dark agency presentation. The hero is conversational, with a real procedural 3D knight/card sculpture, compact factual field notes, and handwritten asides. The decorative ambient background and large knight composition from the previous iteration are not mounted.

Humor is original and directed at personal game-night habits, coding, research, and social enthusiasm. Serious project methodology and reported results remain clearly separated from comic margin notes. ComedyInterlude offers ordinary keyboard-accessible topic buttons and a stable action to cycle original lines, with a polite live response and no autoplay.

Selected work presents a project’s question, method, and reported outcomes. The data in `src/casino/content.ts` was adapted from the previous portfolio’s `Work.tsx`; background came from `About.tsx` and `Career.tsx`. No new study results were invented. Performance figures retain their reported/out-of-sample context. No charts are presented as actual results.

The public GitHub module lists repository activity and timestamps, with cached snapshots and explicit loading/failure states. It does not label repository activity as a current project or assert an active role.

## Optional play

The skill machine and hidden Room 9 study are retained behind a disabled `PLAYGROUND_ENABLED` feature flag. The base portfolio currently has no public playground or room entrance. Project skills remain available through the visible work stories and project details. Room 9 is fictional and playful; it is lazy-loaded, has a scene fallback when WebGL is unavailable, and sits inside an error boundary with a clear return action.

The main page scrolls natively. GSAP adds directional hero-name scroll motion, staggered section/work-story choreography, a slim document-progress line, and desktop parallax through `usePortfolioMotion.ts`. The hero sculpture is lazy-loaded into an isolated visual host. It tracks the ordinary hero scroll independently of the text motion, uses demand rendering, and handles WebGL/context failures with a static fallback. A page-level boundary also catches lazy import failures. The desktop visual is sticky within the natural hero height; smaller screens stack it between the headline and introduction without pinning. Technical figure marks and a visible perspective cue explain the interaction. Elements remain visible by default. Reduced-motion preferences disable these effects, and cleanup removes scoped triggers on unmount.

## Fonts

Cormorant Garamond and DM Sans are loaded through one Google Fonts import in `src/index.css`, with local serif/sans-serif fallbacks.

## Retained generated artwork

The earlier design’s decorative image remains in the repository but is not used by the active hero:

- Tool: built-in `image_gen`.
- Output: `public/images/casino-salon.png`.
- Prompt summary: “Photorealistic vintage Vegas casino salon; burgundy velvet, worn brass slot machine, green felt poker table, chips, aces and chess knight; warm tungsten lighting; dark negative space left; no people or text.”
- The image does not depict Piyush or a real research facility.

## Validation

```sh
npm run build
npx eslint src/App.tsx src/casino
```

The full repository lint command also checks retained legacy files with known baseline issues. Manual review covers mobile/tablet/desktop layout, project links, GitHub states, keyboard focus, reduced motion, scroll progress, sculpture poses/static fallback, hover/focus feedback, and the interactive comedy topics/cycling. Retained map/room interactions should be rechecked when their feature flag is enabled.
