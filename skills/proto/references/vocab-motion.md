Map what the designer describes to the closest term below, build that, and name what you built with these terms. Values and limits live in motion.md.

| Term | Looks like | Build |
|---|---|---|
| Fade in / out | appears or disappears by going see-through | `opacity` transition, `--ease-out` |
| Slide in | comes in from an edge | `translateX/Y(100%)` to `0`, leaves the same way |
| Scale in | grows a little as it appears | `scale(.95)` + `opacity:0` to `1`, from the trigger edge |
| Blur in | comes into focus as it appears | `filter: blur(4px)` + `opacity:0` to none |
| Pop in | lands with a small overshoot | Motion spring `bounce:0.2`; rare moments only |
| Reveal / wipe | uncovered like a curtain pulling back | `clip-path: inset(0 100% 0 0)` to `inset(0)` |
| Text reveal | a headline rises in line by line or word by word | wrap words in spans inside `overflow:hidden` lines, stagger `translateY(100%)` to `0` |
| Stagger / cascade | items arrive one after another | `--i` per item, `transition-delay: calc(var(--i) * var(--motion-step))`, first five only |
| Choreography | several parts move as one gesture | roles and order per motion.md Groups |
| Origin-aware | grows out of the button that opened it | `transform-origin` at the edge touching the trigger |
| Crossfade | one thing fades into another in the same spot | both layers in one grid cell, opacity swap at once, 2px blur if it doubles |
| Morph | one shape becomes another (Dynamic Island) | animate the container's size with a spring, crossfade the contents |
| Shared element / magic move | a thumbnail grows into the full view | View Transitions: same `view-transition-name` on both, `document.startViewTransition()` |
| Layout animation | things glide to new spots instead of jumping | FLIP: measure before and after, invert with `transform`, play to `none` |
| Page transition | the whole view changes with motion | `startViewTransition()`; across pages `@view-transition { navigation: auto }` |
| Direction-aware | forward slides left, back slides right | sign of `translateX` from the direction of travel |
| Sliding indicator | the tab underline glides to the new tab | one element, `translateX` + `scaleX`, `--ease-in-out`, `--dur-base` |
| Accordion / expand | a section opens and pushes content down | `grid-template-rows: 0fr` to `1fr`, inner `overflow:hidden` |
| Flip | a card turns over to show its back | `rotateY(180deg)`, `backface-visibility:hidden`, `perspective` on parent; only when there is a back |
| 3D tilt | a card leans toward the cursor | `rotateX/Y` from pointer position through a spring; only when asked, marketing pages |
| Magnetic | a button drifts toward the cursor | `translate` toward the pointer, a fraction of the distance, spring back on leave; only when asked, marketing pages |
| Cursor follow | a shape trails the cursor | `transform` set from a spring on pointer position, `pointer-events:none`; only when asked |
| Scroll reveal | content fades up as it scrolls into view | `animation-timeline: view()` or one IntersectionObserver pass; never on every section |
| Scroll-linked / scrubbed | motion moves with the scrollbar, backwards too | `animation-timeline: scroll()` with `animation-range` |
| Parallax | layers move at different speeds while scrolling | `translateY` on a `view()` timeline, a different amount per layer |
| Pinned section | a section holds still while its content changes | `position: sticky` in a tall wrapper, progress from a `view()` timeline on the wrapper |
| Reading progress | a bar fills as you scroll | `scaleX` on a `scroll()` timeline, `transform-origin: left` |
| Scroll snap / carousel | swipes settle on whole cards | `scroll-snap-type: x mandatory`, `scroll-snap-align: start` |
| Smooth scroll | scrolling glides instead of stepping | Lenis, only when asked |
| Press feedback | a button gives slightly when pressed | `:active { transform: scale(.97) }`, `--dur-fast` |
| Hover state | something answers the cursor | colour or opacity change in `@media (hover:hover)` |
| Hold to confirm | a fill grows while you hold, then it acts | `clip-path` overlay, `linear` over the hold, fast snap back on release |
| Shake | a rejected input jitters side to side | keyframes on `translateX` between `±var(--space-1)`, `--dur-slow` |
| Ripple | a circle spreads from where you tapped | pseudo-element at the pointer, grows and fades |
| Line drawing | a path draws itself like a pen | `pathLength="1"`, `stroke-dasharray:1`, `stroke-dashoffset` 1 to 0 |
| Number ticker | digits roll to a new value | a column of digits per place, `translateY` per digit, `tabular-nums` |
| Count-up | a number counts up to its value | WAAPI or rAF on the number; only when the value changed |
| Text morph | changed text shifts letter by letter | per-character spans, crossfade only the letters that changed |
| Typewriter | text appears one letter at a time | `steps(n)` on `width` in `ch` for mono type, otherwise one character per tick in JS |
| Skeleton / shimmer | grey placeholders with a moving sheen | gradient `background-position` loop; only for loads over 300ms |
| Spinner | a turning loading mark | `rotate` keyframes, `linear`, infinite |
| Toast stack | notices pile up and slide away | transitions (not keyframes) on `translateY`, exit the way they came |
| Drag | an item follows the finger | Pointer Events, `setPointerCapture`, `transform` per move |
| Drag to reorder | others shift to make room as you drag | dragged item tracks 1:1, siblings FLIP to new slots |
| Swipe to dismiss | flick a card or toast away | drag past 40% or flick, then exit along the drag axis |
| Bottom sheet | a panel slides up and can be dragged down | `translateY(100%)` to `0`, drag with snap points, spring release |
| Snap points | a dragged panel settles at set heights | project the release with velocity, snap to the nearest |
| Fling / momentum | thrown things keep going, then slow | spring seeded with release velocity |
| Rubber-banding | stretchy resistance at the edge, then snaps back | damped offset past the edge (formula in motion.md) |
| Before / after slider | a divider wipes between two images | `clip-path: inset(0 0 0 var(--x))` from a range input |
| Spring | moves like it has weight, can be caught | Motion `animate()` `{type:'spring'}` |
| Bounce / overshoot | goes past the target and settles | spring `bounce` 0.1–0.3; only after a drag or flick, or a rare success moment |
| Interruptible | can be reversed mid-move without a jump | CSS transitions or springs, never keyframes |
| Snappy (ease-out) | starts fast, settles gently | `--ease-out` |
| Smooth (ease-in-out) | speeds up, then slows, for A to B moves | `--ease-in-out` |
| Marquee | content scrolls sideways forever | duplicated track, `translateX(-50%)` keyframes, `linear`; only when asked, pause on hover |
| Pulse / float / loop | idle breathing, bobbing or repeating | only when asked; never on load by default |
| Reduced motion | the calm version for people who ask for it | `prefers-reduced-motion: reduce`, rules in motion.md |
| Jank | stutter, dropped frames | fix per motion.md Performance |

Sources: Emil Kowalski's skills animation-vocabulary, animate, choreograph, gestures, emil-design-eng and apple-design, github.com/emilkowalski/skills, MIT.
