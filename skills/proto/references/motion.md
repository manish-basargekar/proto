# Motion

## Should it move
- Name the job in one word before building it: feedback, origin (where it came from or went), state, bridge (stops a jarring jump), explanation, delight. No job, no motion.
- Match how often it is seen. Keyboard-triggered or 100+ times a day: no motion. Tens of times a day (hover, list navigation, frequent toggles): colour or opacity only, `--dur-fast`. Occasional (modal, menu, toast): standard motion. Rare (first run, success, empty state): the only place delight is allowed.
- Data people read or act on (charts, tables, totals) never moves for style. Animate a value only when the user changed it.
- Remove on sight: scroll reveals on every section, hover lifts and scales, flips, idle loops, autoplay, count-ups on load, charts redrawing on every mount, spinners or shimmer for loads under 300ms, staggered menus, tabs or rows, delays added for drama.
- When you remove motion, remove its start state too (a leftover `opacity:0` hides the element for good) and anything waiting on it (`transitionend`, a `setTimeout` sized to the duration). If reducing motion leaves it too small to do its job, delete it.
- When the designer asks by name for motion these rules reject, build it and say in one line which rule it breaks.

## Easing and duration
- Entering, leaving, answering input: `--ease-out`. Moving or reshaping on screen (A to B, morph, tab indicator): `--ease-in-out`. Colour-only change: `ease`. Constant motion (marquee, progress, hold-to-confirm fill): `linear`.
- Never `ease-in` on UI: it holds back the first frames, which are the ones the user is watching.

| What moves | Duration |
|---|---|
| Press feedback, tooltip, hover colour | `--dur-fast` |
| Menu, dropdown, popover, tab indicator, toggle | `--dur-base` |
| Modal, panel, sheet, toast, accordion | `--dur-slow` |
| First visit or explanation (hero, onboarding) | up to `calc(var(--dur-slow) * 2)` |

- Nothing the user triggers repeatedly runs longer than `--dur-slow`. Exits take the next shorter token than their entrance (slow to base, base to fast).
- Long moves take the longer token, short ones the shorter; a tiny resize on a long fade reads as a flicker.
- A value with no token (stagger step, spring, hold time) comes from this file, is defined once as `--motion-*` at the top of the prototype's CSS, and is listed in your reply.

## Springs
- Use a spring when motion follows a gesture, can be caught or reversed mid-flight, or should feel alive (a morphing container). Everything else uses the easing tokens. Build springs with Motion's `animate()` (loading: libraries.md).

| Situation | Motion settings |
|---|---|
| Default: move, resize, open or close from a button | `{type:'spring', bounce:0, duration:0.4}` |
| Release after a drag or flick | `{type:'spring', bounce:0.2, duration:0.4, velocity}` |
| Sheet or drawer settling after a drag | `{type:'spring', bounce:0.2, duration:0.3, velocity}` |

- Bounce only when the user applied force (drag, flick) or in a rare delight moment; anything else opened by a click gets `bounce:0`. Keep bounce within 0.1–0.3: small elements take the high end, large ones the low end.
- A spring that feels off usually needs less bounce, not a different duration.

## Enter and exit
- Enter from `scale(.95)` with `opacity:0`, or from `translateY(var(--space-2))` with `opacity:0`. Never from `scale(0)`.
- CSS-only entrances use `@starting-style` with a transition. For things that toggle `display` (`<dialog>`, `popover`, `[hidden]`), add `display` and `overlay` to the transition with `transition-behavior: allow-discrete`.
- Leave the way you came: a toast that rose from the bottom exits downward; a panel from the right exits right. Move sheets and toasts by a percentage of their own size (`translateY(100%)`), not pixels.
- After an opacity exit, set `visibility:hidden` or remove the element so it stops catching clicks.
- Two states in one spot crossfade at the same time. If the overlap reads as two objects, add `filter: blur(2px)` during the swap.

## Origin
- Popovers, menus, dropdowns and tooltips grow from the edge that touches their trigger (`transform-origin: top left` under a left-aligned button, `bottom center` for a tooltip above). Modals and full-screen views stay centred.
- `scale()` shrinks text and children with the box; keep scale between .95 and 1.

## Press and hover
- Press feedback starts on press (`:active`), not on release: `scale(.97)`, `--dur-fast`, `--ease-out`.
- A pressed element keeps its place: no translate on press, and the state it triggers never moves it out from under the pointer.
- Hover changes colour or opacity only. No lift, no scale, no growing shadow.

## Interruption
- Anything that can be re-triggered or reversed (toggles, open/close, toasts, tabs) uses CSS transitions or springs, which continue from where they are. Keyframes restart from zero: use them only for one-shot entrances.
- Never block input while something animates. Re-triggering a sequence stops the running animations first; never stack them.
- Motion started from JS begins at the current on-screen value, never the target (Motion does this for you).

## Groups
- List everything that moves on the event and give it a role: lead (first, travels furthest), support (follows, travels less), decoration (fades in place), still (does not move). Most groups end with one or two movers.
- One entrance per container: if the panel slides in, its contents are already there.
- Default to everything moving together. Stagger only when order means something (reading order, cause then effect). Run one after another only when overlap looks broken (two dense views in a container changing width and height; one thing passing through another), and start the second just before the first ends.
- Stagger steps 30–80ms, whole group finished within `--dur-slow`. Stagger the first five items; the rest arrive with the fifth. Lead travels `--space-3`, support `--space-2`. Never stagger menus, tabs, list rows or anything opened many times a day.
- Order by importance, then reading direction. Things the user triggered spread outward from where they pressed.
- Everything visible is usable at once; motion never holds back a control.
- A leaving item drops out of the layout immediately (`position:absolute` at its current spot) so its neighbours close the gap while it fades. Exits go all at once, never a reverse stagger.
- One component, one timing family: its parts share a duration token and an easing.
- Direction follows the action: forward moves content left, back moves it right. Secondary effects fire on the event that causes them (the click), not on the hover before it.

## Gestures (drag, swipe, sheets)
- While the pointer is down, the element follows it 1:1 with no easing or spring. On release, a spring seeded with the release velocity finishes the move.
- Use Pointer Events with `setPointerCapture`. Keep the offset where it was grabbed, ignore any second pointer, and keep the last five positions with timestamps for release velocity.
- Commit to a direction after 10px of movement. Set `touch-action` to the axis you leave to the browser (`pan-y` for a horizontal swipe, `pan-x` for a vertical drag).
- Write `transform` on the dragged element itself each `pointermove`, never through a CSS variable on a parent (that restyles every child).
- Dismiss when dragged past 40% of its size or released faster than 0.11px/ms; a flick must count. A drag that falls short springs back quickly.
- With snap points, snap to the one nearest the projected end, `x + (v / 1000) * 0.998 / (1 - 0.998)` with `v` in px/s, not the one nearest the release.
- Past an edge, resist instead of stopping: `shown = over * size * 0.55 / (size + 0.55 * Math.abs(over))`.
- Linked values (backdrop opacity, the page scaling behind a sheet) are computed from the drag position, never animated separately.
- Hold-to-confirm fills `linear` for the whole hold and snaps back on early release with `--dur-base`, `--ease-out`.
- Tell the designer gestures need a try on a real phone; a trackpad hides most problems.

## Performance
- Animate `transform` and `opacity`. Size: `scale()`. Position: `translate()`. Show or hide: `opacity`, then `visibility`. Never `transition: all`; list the properties.
- Never animate `width`, `height`, `top`, `left`, `margin` or `padding`. The one exception is an accordion: `grid-template-rows: 0fr` to `1fr`.
- Prefer CSS transitions and animations, WAAPI, or Motion's `animate()`: they can run off the main thread, and the studio's Replay and speed control reach them. Per-frame JS loops (GSAP, scroll listeners) stutter when the page is busy and ignore the speed control; use them only for timelines CSS cannot express.
- Scroll-linked motion uses `animation-timeline: scroll()` or `view()` inside `@supports`, static where unsupported; never a scroll listener.
- Each frame has 16.7ms at 60Hz and 8ms at 120Hz. A fast laptop proves nothing. Never read layout (`getBoundingClientRect`, `offsetHeight`) between style writes in the same frame.
- Add `will-change: transform` only to the moving element, only after you see a 1px jump or measured jank; never on `*` or large containers. Animated `blur()` stays under 20px; 2–5px is enough.

## Reduced motion
- base.css cuts CSS durations to near zero under `prefers-reduced-motion: reduce`. JS motion is not covered: check `matchMedia('(prefers-reduced-motion: reduce)').matches` and jump to the end state or fade.
- Reduced means no travel, not no feedback. Where a fade explains a change, restore it inside the reduce query (with `!important`, to beat base.css).
- Groups appear together with no delays. Parallax, scroll-linked movement, marquees and loops stop.
- Gesture tracking stays (the user is making that motion); momentum, bounce and decoration around it go.

## Before showing motion
- Every moving thing has a one-word job; everything else was deleted.
- Replay (R) at 0.1×: correct origin, properties in sync, no double image in crossfades, nothing popping in after its group.
- Fire it twice fast and reverse it mid-flight: it continues smoothly, no jump, no stacked runs.
- Replay swaps the option for a fresh copy: scripted motion listens for `proto:replay` on `window` and rebinds to `event.detail.el`.
- Reduced motion emulated: nothing travels, nothing stays hidden, JS motion obeys it. At 390px, gestures don't fight page scroll.
- The CSS has no `transition: all`, no `ease-in` (outside `--ease-in-out`), no `scale(0)`, no raw ms or `cubic-bezier`. Pressed elements stay put; hover changes colour only.
- Imagine the 50th use: if the designer would wait for it, shorten or cut it.
- In your reply, name each motion with the terms in vocab-motion.md and its tokens. Values that need feeling by hand (bounce, stagger step) go in DialKit.

Sources: Emil Kowalski's skills animate, review-animations, find-animation-opportunities, choreograph, gestures, animation-performance, remove-animations, emil-design-eng and apple-design (after Apple's WWDC "Designing Fluid Interfaces"), github.com/emilkowalski/skills, MIT.
