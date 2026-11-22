# Libraries

- Default to none. HTML, CSS, the Web Animations API and `Intl` cover most prototypes.
- Add a library only when it does something the browser can't in a few lines. One library per job; never two that overlap.
- Check the current version with `npm view <pkg> version` and pin that exact version. Never `@latest`, a range or an unpinned URL.
- Load it as a module from jsDelivr: `import { animate } from 'https://cdn.jsdelivr.net/npm/motion@<version>/+esm'` inside `<script type="module">`.
- A library's stylesheet comes from the same package at the same version; override its colours, fonts and radii with tokens.
- A prototype that must open offline from its zip keeps its library files in `prototypes/<slug>/vendor/` and imports them from there.
- Prefer small, dependency-free libraries that ship an ESM build.

| Job | Use | Reach further when |
| --- | --- | --- |
| Fades, presses, enter and exit | CSS transitions, `@starting-style`, `element.animate()` | |
| Sequences and springs | `motion` (`animate`, `spring`, `stagger`) | a spring or a multi-step timeline CSS can't express |
| Scroll-linked effects | CSS `animation-timeline: view()`, or an IntersectionObserver that toggles a class | `gsap` with ScrollTrigger for pinning and scrubbed sequences |
| Splitting text into lines or words | `gsap` SplitText | |
| Smooth scroll | `lenis`, only when the user asks for it | |
| 3D models, lighting, realism | `three` | |
| Shader effects (gradients, distortion, light) | `ogl` | |
| Globe | `cobe` | |
| Icons | inline SVG copied from Lucide | `lucide` with `createIcons()` when there are more than about 10 |
| One or two simple charts | hand-drawn inline SVG | |
| Standard charts | `@observablehq/plot` (SVG, styled with tokens) | `d3` for a bespoke chart; `chart.js` for a dashboard of many interactive charts (canvas: read token values with `getComputedStyle`) |
| Maps | a static SVG when the map is only a shape | `leaflet` for pins on tiles; `maplibre-gl` for a vector map styled to the brand. Keep tile attribution visible |
| Reordering lists and boards | `sortablejs` | |
| Dragging one object freely | pointer events with `setPointerCapture` | |
| Animated numbers (counters, prices) | `number-flow` (web component) | |
| Number and currency formatting | `Intl.NumberFormat` (currency, percent, units, compact `1.2K`) | |
| Dates | `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat` | `date-fns` for date arithmetic: ranges, business days, calendars |
| Toasts | a hand-built `popover` with `role="status"` | |
| Command menu (⌘K) | a hand-built `<dialog>` with a filter input, arrow keys and `aria-activedescendant` | |
| Carousel | CSS scroll snap | `embla-carousel` when it must loop or sync thumbnails |
| Tooltip and menu positioning | `popover` with CSS anchor positioning | `@floating-ui/dom` when it must flip and shift at screen edges in every browser |
| Live controls | DialKit: tune.md | |

Never in a no-build prototype:
- React-, Vue- or Svelte-only libraries: Sonner, cmdk, Base UI, Radix, shadcn/ui, Recharts, dnd kit, `motion/react`, React Three Fiber, Leva, zustand, next-themes, clsx, cva.
- CSS frameworks and component kits (Tailwind, Bootstrap, DaisyUI): they bypass the brand tokens.
- jQuery and its plugins, and anything that needs a bundler or a build step.
- An animation library for a hover or a fade.

Sources: Emil Kowalski, pick-ui-library (MIT), adapted to no-build HTML; Luis Bizarro, creative-development (licence not stated).
