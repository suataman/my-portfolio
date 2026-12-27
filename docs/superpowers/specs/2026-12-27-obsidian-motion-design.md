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
