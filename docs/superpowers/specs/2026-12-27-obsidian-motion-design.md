# Obsidian motion redesign

Approved by Umut on 2026-12-27. Work happens on `redesign/obsidian-motion`; `main` stays live until the preview is approved.

## Intent
Raise the visual, motion and 3D quality of the portfolio without touching its copy, project data, links or page structure.

## Decisions
- **Material:** dark obsidian glass, single accent = existing phosphor green. Light theme uses a frosted version of the same glass.
- **Hero:** R3F glass slab with a custom GLSL shader behind the avatar; tilts and lights up with the cursor. Avatar and detection box move at separate depths.
- **Featured projects:** pinned scene on desktop, scrubbed by scroll. Plain cards on mobile, short screens, reduced motion and without JS.
- **Skills, other projects:** bento grid, staggered ScrollTrigger reveal, tactile hover.
- **SplitText:** project titles and the contact heading only.
- **CSS `animation-timeline`:** scroll progress bar and experience line.
- **No ScrollSmoother:** it replaces native scrolling and conflicts with the sticky header.
- framer-motion is removed; GSAP takes its place.

## Constraints
- Animate `transform` and `opacity` only. No spinners, no blanket fade-ins, no video backgrounds.
- Three.js loads after page load, only on capable desktop devices. Everything else keeps the CSS glass.
- Projects without images use their existing pipeline and metrics. No invented visuals or data.

## Done when
- Text and links match the snapshot taken from `main`.
- LCP is not worse than baseline (mobile 4062 ms, desktop 809 ms, local Lighthouse median of 3); CLS < 0.1.
- EN/TR, both themes, mobile, keyboard and reduced motion are checked; the scene fits a 643 px tall window.

## Result (local Lighthouse, 9 runs each, median LCP)
| | main | redesign |
|---|---|---|
| Mobile | 4088 ms | 3988 ms |
| Desktop | 811 ms | 836 ms (target missed by 25 ms) |

CLS 0, accessibility 100, initial JS 223 KB -> 213 KB; 3D adds 196 KB after load on capable desktops only.
Pinning uses CSS `position: sticky` instead of a ScrollTrigger pin, so page height is right from the first paint and anchors land correctly.

## Second round (same day, after Umut's preview feedback)
Feedback: transitions too fast, palette and design should improve, use 3D models in the projects, background too plain.

- **Palette, "blue-hour flight":** deep petrol instead of near-black. Mint (`--hud`) = what the machine sees, amber (`--accent`) = what people act on. All text pairs are above 4.5:1 in both themes.
- **Background:** static topographic contour map (`scripts/contours.mjs` generates it, 14 KB gzipped) and a horizon glow, both drifting slightly with the scroll. Nothing moves on its own.
- **Transitions:** 150svh of scroll per project (was 90), longer rest, softer scrub (0.8 s, was 0.35).
- **3D models,** built in code, no downloaded assets: a fixed-wing UAV held by a detection box; a heart of 270 beads, one per patient in the dataset; a drone mapping terrain, flown by the scroll; one photo with the crop, rotate, flip and resize operations. Illustrations, not results: the real UAV screenshot stays visible next to its model.
- Pipelines and metrics become a caption under the model. Phones, weak devices, reduced motion and no-JS keep the flat visuals.

## Third round: text (after Umut's feedback)
Feedback: text sections (hero, web, technologies) look flat; text tied to scroll distance sometimes stays unreadable until fully scrolled.

- All text now plays on its own clock as soon as it enters the screen; only the 3D models and progress bars still follow the scroll.
- Hero: headline words rise from a mask, then the detection box reads them one by one and rests on the last. It also locks onto any word under the cursor.
- Technologies: large type instead of chips, same lock on hover, one small drawing per tile.
- Web: CSS 3D stack (front end, server, data) with a request travelling between the layers; examples set in large type.
- Key terms in the hero, about and web paragraphs are emphasized. Wording is unchanged.
