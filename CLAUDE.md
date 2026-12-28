@AGENTS.md

# my_portfolio — project memory

Bilingual (EN/TR) personal portfolio. **Read this file instead of re-scanning the codebase.** Open specific files only when a task needs them.

## Stack
- Next.js 16.4.6 (App Router, `src/`), React 19.3, TypeScript strict, alias `@/*` → `src/*`
- next-intl 4 · Tailwind v4 (CSS-first, **no tailwind.config**) · GSAP (ScrollTrigger, SplitText) · Three.js + React Three Fiber · lucide-react
- No test framework. Commands: `npm run dev` · `npm run build` · `npm run lint`

## Map
| Path | Purpose |
|---|---|
| `src/app/[locale]/layout.tsx` | Root `<html>`, fonts, theme script, page background (`.backdrop`), `NextIntlClientProvider`, Navbar/Footer, metadata (no `app/layout.tsx` outside `[locale]`) |
| `src/app/[locale]/page.tsx` | Home: Hero → About → Projects → Skills → Web → Experience → Contact, then `<TextMotion />` (home only) |
| `src/app/[locale]/projects/[slug]/page.tsx` | Project detail, static from `featuredProjects`, `dynamicParams = false` |
| `src/app/[locale]/[...rest]/page.tsx`, `not-found.tsx` | Catch-all → localized 404 |
| `src/components/sections/*` | One component per home section + shared `Section` wrapper; `MoreOnGitHub` (3 illustrated repo cards + all-repositories strip, rendered by `Projects`) |
| `src/components/*` | Navbar, Footer, CopyEmail, Pipeline (`flow` / `flow-compact` / `cascade`), Viewfinder (hero layers, parallax, 3D loading), icons |
| `src/components/motion/*` | `ProjectStage` (full-height project panels + sticky 3D models canvas), `BentoGrid` (tile tilt + cursor light), `TextMotion` (plays every `[data-reveal]`), `LockOn` (detection box on `[data-lock]` text), `FlightPlan` (plays the experience route once) |
| `src/components/three/*` | `SceneCanvas` (shared R3F root), `GlassScene` + `glass-shader` (hero slab, renders on demand), `ProjectModels` (one canvas for all projects; slug → `{load?, Drawn}` map, studio light, scan transition), `load-models` (GLB + terrain loaders, disposal), `models/*Scene` (scenes with real models), `models/*Model` (drawn in code: fallbacks, and `HeartModel`, the only heart: glossy stylised heart with a mint pulse ring), `palette` (CSS tokens → 3D colors, follows the theme) |
| `src/lib/gsap.ts`, `src/lib/can-run-3d.ts` | GSAP plugin registration + media queries; `canRun3D()` device gate and `afterFirstPaint()` loading trigger for Three.js |
| `src/components/{SkillGlyph,StackScene}.tsx` | Skill tile drawings; CSS 3D stack in the Web section |
| `src/lib/rich.tsx` | `t.rich` formatter: `<b>` in messages marks key terms (hero.intro, about.bio, web.text) |
| `src/lib/stage.ts` | State of the project scene: scroll sets `stage.index`/`rest`/`presence` (`panelAt`), `advanceScan` moves `scan {from, to, p, dir}` on its own clock; `stage.elapsed` drives idle motion |
| `public/models/` | 3D files (meshopt + WebP GLB; `terrain.bin` = 177×129 Uint16 heights + `terrain.webp`, Zion canyon crop 5.0×3.7 km), about 1.2 MB; fetched only when the project scene mounts |
| `scripts/contours.mjs` | Generates `public/images/contours.svg` (page background map) |
| `src/content/data.ts` | **All portfolio content**: `profile`, `featuredProjects`, `otherProjects`, `experience`, `skillGroups`, `education`, `certificates` |
| `src/lib/github.ts` | `getRepoStars()` (GitHub API, 1h revalidate, `{}` on failure), `repoUrl()` |
| `src/lib/theme.ts` | Pre-paint theme script, `toggleTheme`, `applyStoredTheme` |
| `src/i18n/{routing,request,navigation}.ts` | next-intl setup |
| `src/app/{icon.png,favicon.ico,apple-icon.png}` | File-based icons (512² transparent, 16/32/48 ico, 180² on `#f3f6f4`), all from the cartoon avatar. No `icons` in metadata — keep it that way |
| `src/app/robots.ts`, `src/app/sitemap.ts` | SEO: robots.txt + sitemap (home + featured projects × locales, hreflang). Proxy matcher skips dotted paths |
| `src/proxy.ts` | Middleware (Next 16 name — **not** `middleware.ts`) |
| `messages/{en,tr}.json` | UI strings (namespaces: meta, nav, hero, about, …) |
| `public/` | `cv/` (2 PDFs: ML, Web), `images/` (profile, avatar, `projects/`), `certificates/` |

## i18n rules
- Locales `en` (default) and `tr`; `/` → `/en`. `localeDetection: false` (always English first; no Accept-Language redirect).
- Theme init script is a plain `<script dangerouslySetInnerHTML>` in `<head>` of the layout (not `next/script` — that triggers a React 19 "script tag" console error).
- **UI strings** → `messages/en.json` + `messages/tr.json` (always both).
- **Content strings** → `data.ts` as `L = { en, tr }`, read via `pick(value, locale)`.
- Links/navigation: import from `@/i18n/navigation`, never `next/link`.
- Pages call `setRequestLocale(locale)`; layout uses `generateStaticParams` + `hasLocale`.

## How to
- **Change motion speed**: scan between project models = `DURATION`/`HURRY`/`ENTER` in `lib/stage.ts`, turn and depth = `TURN`/`DEPTH` in `ProjectModels.tsx`; text = durations in `TextMotion.tsx`; experience flight = `LEG` in `FlightPlan.tsx`; hero headline = `.hero-word` in `globals.css`; box reading speed = `read()` in `LockOn.tsx`.
- **Add a project**: append to `featuredProjects` (also creates a detail page) or `otherProjects` in `src/content/data.ts`. Required: `slug, title, summary, context, tags, overview, highlights, pipeline`. Optional: `repo, image{src,alt,width,height}, metrics, links, note`. Images → `public/images/projects/`. Optional 3D model: GLB (meshopt, WebP textures, no Draco/KTX2) in `public/models/`, loader in `load-models.ts`, `<Name>Scene` in `three/models/` and a `{ load, Drawn }` entry (code-drawn models need only `Drawn`) for the slug in `MODELS` (`ProjectModels.tsx`); without one, desktop shows the caption with an empty model area.
- **3D credits**: every third-party file needs its entry in `modelCredits` (`data.ts`), shown in the footer on every page (CC BY requires title, author, source, licence and "modified"). Labels are `footer.*` in both message files. Poly Haven camera is CC0; terrain is Terrain Tiles / USGS.
- **Add a certificate**: image → `public/certificates/`, append to `certificates` in `data.ts` (newest first). Fields: `id, title{en,tr}, issuer`, optional `date, image{src,width,height}, url` (verification link). Rendered as a strip under the route in `sections/Experience.tsx`; heading pluralizes automatically.
- **New section**: component in `src/components/sections/`, wrap in `Section`, add to `[locale]/page.tsx`, strings in both message files.

## Styling
- "Blue-hour flight": petrol background, two colors with one job each: `hud` (mint) = what the machine sees (detection box, pipelines, 3D overlays), `accent` (amber) = what people act on (buttons, links, progress). Material classes: `.glass`, `.glass-plate`. Background: `.backdrop` (contour map + horizon glow, drifts with scroll only). Colors = CSS vars in `src/app/globals.css` (`:root` light, `.dark`), mapped in `@theme inline` to tokens `bg, surface, line, fg, muted, accent, accent-ink, hud, hud-ink`. Use tokens, not raw colors.
- Dark mode: `.dark` class on `<html>`, default dark, persisted in `localStorage.theme`. `@custom-variant dark`.
- Fonts: Archivo (`--font-sans`), JetBrains Mono (`--font-mono`) via `next/font`.

## Motion rules
- Import GSAP only from `@/lib/gsap`. Animate `transform`/`opacity` only, inside `gsap.matchMedia` so reduced motion gets the static page.
- Project scene: no pinning. On `stage:` each panel is `min-height: 100svh - 4rem` in normal flow; one canvas sits `sticky` on the right half. The Tailwind `stage:` variant and `STAGE_QUERY` must hold the same conditions. Model change = a scan: the canvas is split at a horizontal line and drawn in two scissored passes, one model each (`Sweep` in `ProjectModels.tsx`, line = `.scan-line`), so no material needs clipping. Time-based, never queued; going back reverses in place. With models on, the flat visual moves under the text as a caption. Mobile, short windows, reduced motion and no-JS get plain cards.
- **Text never follows scroll distance.** It plays on its own clock when it enters the screen: add `data-reveal="words"` (headings), `"lines"` (paragraphs), `"item"` (cards, rows) or `"in"` (CSS reacts to `data-in`). Hero text is pure CSS (`.hero-word`, `.hero-in`, delay via `--i`; the intro uses `.hero-slide` without opacity because it is the LCP element). In the project scene the text just scrolls; the scroll position only picks which model is shown.
- In a project panel, never transform the text column or an ancestor of the title link: its `::after` covers the whole panel. Use `data-reveal` on the link itself, not the `h3` (SplitText revert would replace the link).
- Models animate with `useModel` (`rest` 0..1 follows the scroll only while their panel is current) and take idle time from `stage.elapsed`, not the R3F clock (it restarts when the canvas pauses).
- Three.js loads on the first cursor movement or scroll after page load (or after 4 s), desktop only (`afterFirstPaint`, `canRun3D`): hero first, project models 0.9 s later. CSS `.glass-plate` and the flat project visuals are the fallback.
- `models:` Tailwind variant = the project scene while its 3D models are on screen. Models are real files (procedural drawings only as fallback when a file fails) and illustrative; never present them as results. The project canvas uses RoomEnvironment + Neutral tone mapping (the hero canvas has none); overlay colors set `toneMapped={false}`. `compileStudio` compiles the PMREM programs ahead, otherwise loading stalls for 0.5 s.
- About (`ownHeading` on `Section`: the section renders its own `h2`): `about.title` uses rich tags `<calm>`, `<focus>`, `<w>`; `.headline-lock` draws the mint box. From md headline and bio are one column beside a small framed portrait (`.portrait-map`, `.portrait-tint` in dark); one panel below holds the numbers and "Now".
- Experience: from lg a curved route (5 stops, `PLACES`, `ROUTE`; the numbers in `FlightPlan.tsx` must match, a sixth stop needs a new grid), vertical below. Rendered finished; `FlightPlan` (GSAP, once) rewinds only what is below the screen, then flies the aircraft and lights stops and cards. Its observers count everything above the screen as seen, so jumping past cannot leave cards hidden.
- Language switch keeps the scroll position. It needs all three: `scroll={false}` on the Navbar language link, `overflow-anchor: none` on `html`, and `data-scroll-behavior="smooth"` on `<html>` (without it Next 16 leaves home at About after a logo click). Known: 65px shift when switching at the very bottom. To test scroll, use `page.mouse.click`; Playwright's `page.click` scrolls the page itself.
- No ScrollSmoother (conflicts with native scroll and the sticky header), no framer-motion. Simple scroll effects use CSS `animation-timeline`.
- `THREE.Clock` deprecation warning in the console comes from R3F itself; harmless.

## Deployment
- Live at **https://umutsuataman.dev** (Vercel project `my-portfolio`, Hobby). Every push to `main` auto-deploys.
- Domain registered at **Cloudflare Registrar** (auto-renew on). DNS at Cloudflare: `@` and `www` CNAME → Vercel target, proxy **off** (DNS only — orange cloud breaks Vercel SSL).
- Email anti-spoofing (domain sends no mail): TXT `@` = `v=spf1 -all`, TXT `_dmarc` = `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s`. If email is ever set up on this domain, update both first.
- `www.umutsuataman.dev` → 308 redirect to apex (set in Vercel → Settings → Domains).
- Domain lives in one constant: `siteUrl` in `src/content/data.ts` (metadataBase, sitemap, robots, JSON-LD). Change only that if the domain changes.

## SEO
- Layout metadata: canonical `/<locale>`, hreflang en/tr/x-default, OG + twitter card, keywords incl. "Suataman" (no Ş).
- Project pages set their own canonical/hreflang/OG/twitter (child fields replace layout's, not merged; an omitted one inherits the home page's).
- Hero H1 contains name + role line + headline (spans; looks unchanged) so the name is in H1.
- Home page renders JSON-LD `@graph` (Person with `alternateName: ["Umut Suataman"]`, locale-aware `jobTitle`, + WebSite, `sameAs` = `profile.links`) via native `<script type="application/ld+json">`.
- Search Console: domain property `sc-domain:umutsuataman.dev` verified (TXT `google-site-verification=…` at Cloudflare — keep it). Sitemap submitted 2026-11-26; indexing requested for `/en` and `/tr`. One sitemap covers both locales.
- Site linked from GitHub profile + LinkedIn Website field; launch post shared on LinkedIn (2026-11-26).

## Workflow notes
- The user runs every `git push` (main and branches): commit locally, then give them the exact `! git push origin <branch>` line. `git push origin main` from Claude is blocked by the auto-mode classifier.
- If a push fails with an auth error: `gh auth login` + `gh auth setup-git`.
- Branch previews are behind the Vercel login: they open only in a browser signed in to the user's Vercel. For someone else: Vercel → deployment → Share → "Anyone with the link" (Hobby plan: one such link per account).
- Check a deployment with `gh api repos/suataman/my-portfolio/commits/<sha>/status`.
- Dev server shows old styles after big CSS changes? Stop it and delete `.next/dev`.
- No test scripts in the repo. Before a visual change ships, check on `npm run build` + `next start`: EN/TR, both themes, 1536×643 (the user's window), a phone width, reduced motion, no-JS, keyboard Tab through the projects, and that no text stays faded at any scroll stop. Use headless Chrome for screenshots; the Playwright MCP window gives shifted ones.
- Dev server check: if you start `npm run dev` yourself, kill the whole node tree afterwards (TaskStop alone left an orphan on :3000 once).
- User writes Turkish; reply in Turkish.
- Claude in Chrome works with the user's Search Console + LinkedIn sessions. Public posts: draft → user approves text → user (or Claude, on explicit yes) clicks publish. In LinkedIn composer don't press Escape (opens "save draft?" dialog).

## Status / open items
- `CLAUDE.md` stays in the repo (user decided 2026-11-26); commit its updates normally.
- `Co-Authored-By: Claude` trailer stays on commits, past and future (user decided 2026-11-26). No history rewrite.
- **Redesign is NOT live.** It is on branch `redesign/obsidian-motion`; `main` and umutsuataman.dev still have the old design (and an older version of this file). Work on the branch.
  - Done, pushed and checked on the Vercel preview (2026-12-27): 3D project models, new palette and background, slower transitions, text animations, new hero/skills/web sections. Spec and history: `docs/superpowers/specs/2026-12-27-obsidian-motion-design.md`.
  - 2026-12-28: real 3D models, footer credits, drone made the clear subject, canvas width fixed on window resize. Committed on the branch. Checked locally: both themes, 1536×643 / 1280×800 / 1920×1080, 390px, reduced motion, no-JS, keyboard Tab, clicks EN/TR.
  - 2026-12-28, round 2: cute heart drawn in code (`heart.glb` and its credit removed), scan transition between models, new About, More on GitHub and Experience route. Checked locally with `next start` and headless Chrome; lint and build pass.
  - **Next step: ask the user whether to merge into `main`.** They have not said yes. On yes: merge locally, the user pushes, then verify the live site in both languages.
  - Preview: https://my-portfolio-git-redesign-obsidian-motion-suatamans-projects.vercel.app/tr
  - Still untested: Safari, Firefox, a real phone.
  - Known: a one-time hitch of about 0.15 s while the 3D loads. Local Lighthouse (median of 3): mobile 86, desktop 99, accessibility 100; mobile LCP 4050 ms, same as the old design (4088).
- Keep the user's wording: never delete or rewrite existing texts, project descriptions or links, and never add invented data. The 3D models are illustrations (real third-party models since 2026-12-28, credited in the footer).
- Only `uav-detection-tracking` has an image; the other 3 featured projects show their pipeline/metrics wherever the 3D models don't run.
- No Turkish CV (both PDFs English).

_Last session: 2026-12-28 — round 2 (heart, scan transition, About/GitHub/Experience) on `redesign/obsidian-motion`. Still untested: Safari, Firefox, a real phone. GSAP and Three.js skills are installed in the user's `~/.claude/skills` (`gsap-*`, `threejs-*`)._

## Session rule
When structure, conventions or the open items above change, **update this file in the same task** so the next session can start without scanning.
