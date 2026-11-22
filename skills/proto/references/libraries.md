# Libraries

- Default to none. HTML, CSS, the Web Animations API and `Intl` cover most prototypes.
- Add a library only when it does something the browser can't in a few lines. Use the one pick for that job below; never a second library that overlaps it.
- The versions below are proto's house pins. Use them exactly as written. Never upgrade, swap or unpin one unless the designer asks; never `@latest`, a range or a bare package URL.
- Use the import line as given, inside `<script type="module">`. A library's stylesheet comes from the same package at the same version; override its colours, fonts and radii with tokens.
- Zips load libraries from jsDelivr, so they need a connection. A prototype that must open with none saves the package's classic-script build (the file that sets a global, e.g. `motion/dist/motion.min.js` sets `Motion`) to `prototypes/<slug>/vendor/` and loads it with `<script src>`: a page opened from disk can't `import` local files.

## Motion
- CSS first: transitions, `@starting-style`, keyframes, `animation-timeline: scroll()`/`view()`. Then `element.animate()`. Timing, springs and limits: motion.md.
- JS animation is `motion` 14.14.0, the vanilla API: `animate()` for springs and sequences, `stagger()` for ordered groups.

```js
import { animate, stagger, spring } from "https://cdn.jsdelivr.net/npm/motion@14.14.0/+esm";
```

- GSAP 3.15.1 only for two jobs: ScrollTrigger pinning and scrubbed timelines a CSS scroll timeline can't express, and SplitText for splitting text into lines, words or letters.
- Load GSAP as classic scripts, not modules: the studio's speed control reaches GSAP only through `window.gsap`.

```html
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/SplitText.min.js"></script>
<script>gsap.registerPlugin(ScrollTrigger, SplitText);</script>
```

- GSAP's npm licence is GreenSock's "Standard 'no charge' license" (gsap.com/standard-license): free with every plugin, commercial use included, but not open source. When a prototype uses GSAP, say so in `HANDOFF.md` so the build team checks the terms.
- Never two animation libraries in one prototype. If GSAP is in, all JS motion in that prototype uses GSAP.
- Never an animation library for a hover, a press or a fade.

## Other jobs
| Job | Pick | Load |
| --- | --- | --- |
| Smooth scroll, only when the designer asks | `lenis` 1.3.27 | `import Lenis from "https://cdn.jsdelivr.net/npm/lenis@1.3.27/+esm"` and `https://cdn.jsdelivr.net/npm/lenis@1.3.27/dist/lenis.css` |
| 3D models, lighting, realism | `three` 0.187.0 | Import map: `"three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"`, `"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"`; then `import * as THREE from "three"` |
| Shader effects (gradients, distortion, light) | `ogl` 1.0.11 | `import { Renderer, Program, Mesh, Triangle } from "https://cdn.jsdelivr.net/npm/ogl@1.0.11/+esm"` |
| Globe | `cobe` 2.0.1 | `import createGlobe from "https://cdn.jsdelivr.net/npm/cobe@2.0.1/+esm"` |
| Icons | Lucide, as inline SVG | Copy each icon's markup from `https://cdn.jsdelivr.net/npm/lucide-static@1.77.0/icons/<name>.svg` into the page. No script. |
| Charts | `@observablehq/plot` 0.6.19 (SVG, styled with tokens) | `import * as Plot from "https://cdn.jsdelivr.net/npm/@observablehq/plot@0.6.19/+esm"` |
| Map with pins on tiles | `leaflet` 1.9.4 | `import * as L from "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet-src.esm.js"` and `https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css`. Keep tile attribution visible. |
| Reordering lists and boards | `sortablejs` 1.15.7 | `import Sortable from "https://cdn.jsdelivr.net/npm/sortablejs@1.15.7/+esm"` |
| Animated numbers (counters, prices) | `number-flow` 0.6.2 | `import "https://cdn.jsdelivr.net/npm/number-flow@0.6.2/+esm"` registers `<number-flow>` |
| Date arithmetic (ranges, business days, calendars) | `date-fns` 4.4.0 | `import { addDays, differenceInCalendarDays } from "https://cdn.jsdelivr.net/npm/date-fns@4.4.0/+esm"`. Formatting stays `Intl`. |
| Carousel that loops or syncs thumbnails | `embla-carousel` 8.6.0 | `import EmblaCarousel from "https://cdn.jsdelivr.net/npm/embla-carousel@8.6.0/+esm"`. Any other carousel is CSS scroll snap. |
| Menus, popovers and tooltips that must flip and shift at screen edges | `@floating-ui/dom` 1.8.0 | `import { computePosition, autoUpdate, flip, shift, offset } from "https://cdn.jsdelivr.net/npm/@floating-ui/dom@1.8.0/+esm"`, on an element with the `popover` attribute |
| Toasts | none | A hand-built `popover` with `role="status"` |
| Command menu (⌘K) | none | A hand-built `<dialog>` with a filter input, arrow keys and `aria-activedescendant` |
| Dragging one object freely | none | Pointer Events with `setPointerCapture` (motion.md) |
| Live controls | DialKit | Shipped with proto: tune.md |

## Never in a no-build prototype
- React-, Vue- or Svelte-only libraries: Sonner, cmdk, Base UI, Radix, shadcn/ui, Recharts, dnd kit, `motion/react`, React Three Fiber, Leva, zustand, next-themes, clsx, cva.
- CSS frameworks and component kits (Tailwind, Bootstrap, DaisyUI): they bypass the brand tokens.
- jQuery and its plugins, and anything that needs a bundler or a build step.

Sources: Emil Kowalski, pick-ui-library (MIT), adapted to no-build HTML; Luis Bizarro, creative-development (licence not stated); versions from npm, 2026-11-22.
