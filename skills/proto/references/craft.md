# Craft: what "looks good by default" means

## Foundations
- Link `../../brand/tokens.css` then `../../brand/base.css`. Use tokens for every value: `var(--space-4)`, `var(--fs-lg)`, `var(--color-accent)`, `var(--radius-md)`. Raw values only for 1-3px hairlines and drawn geometry.
- Font roles, not families: `var(--font-text)` for reading, `var(--font-ui)` for controls and labels.
- Semantic HTML: `main`, `header`, `nav`, `section` with headings in order, `button` for actions, `a` for navigation, `label` for every input, `ul` for lists.

## Content
- Real, plausible content: names, prices, dates, counts, avatars (initials or simple shapes, no stock-photo hotlinks). Never lorem ipsum.
- Write copy in the brand's voice. Specific beats clever.
- Show the states that matter: empty, loading, error, very long names, many items. A small "State" switch is fine when there are several.

## Layout
- Mobile first; check 360px, 768px and 1280px+. Let flex and grid size things; avoid fixed widths and heights.
- Text column at `var(--measure)`. Generous, consistent spacing from the scale; group related things tightly, separate groups clearly.
- One clear primary action per screen.

## Accessibility (not optional)
- Text contrast at least 4.5:1 (3:1 for large text and UI borders that carry meaning).
- Visible focus on everything (base.css has it; don't remove it). Everything works with the keyboard in a sensible order.
- Hit targets at least 24px, 44px on touch. Inputs at least 16px font on mobile.
- Images have `alt` (empty for decorative). Icon-only buttons have `aria-label`.
- Honour `prefers-reduced-motion` (base.css shortens animations; don't rely on motion to convey meaning).
- Light and dark both work (the tokens handle it; test both).

## Motion
- Purposeful only: entering, leaving, responding to a press. Not decoration.
- `transform` and `opacity` only. Durations 150-300ms for UI. `--ease-out` for things entering, never ease-in. Press feedback scale ~0.97. Things appear from ~0.95 scale, never from 0.
- Hover effects inside `@media (hover:hover)`.

## Directions (variants)
When asked for options, each direction must be a different answer to the brief, not a recolour. Name each direction by its idea ("Quiet", "Editorial", "Playful", "Dense"), and make each one differ on at least one real axis: layout, density, hierarchy, personality, interaction model or motion story. If two would differ only in colour or copy, replace one. Each must work fully on its own.

```html
<section data-variant="Quiet">…</section>
<section data-variant="Editorial">…</section>
<section data-variant="Playful">…</section>
```
proto shows a picker (keys 1-9, arrows, R replays animations and fires `proto:replay` on `window` for scripted motion). Keep shared styles outside the sections and scope each direction's styles to it: `[data-variant="Quiet"] .card{…}`. Present them with one line each: when it's the right choice and its cost.

## Live controls (Tweakpane)
When a value should be felt out by hand, add a small panel bound to CSS variables. Pin the version.

```html
<script type="module">
  import {Pane} from 'https://cdn.jsdelivr.net/npm/tweakpane@4.0.5/dist/tweakpane.min.js';
  const P = {radius: 16, gap: 24, accent: '#2f5bea'};
  const apply = () => {
    const s = document.documentElement.style;
    s.setProperty('--card-radius', P.radius + 'px');
    s.setProperty('--card-gap', P.gap + 'px');
    s.setProperty('--color-accent', P.accent);
  };
  const pane = new Pane({title: 'Tune', expanded: false});
  pane.addBinding(P, 'radius', {min: 0, max: 40, step: 1});
  pane.addBinding(P, 'gap', {min: 8, max: 64, step: 4});
  pane.addBinding(P, 'accent');
  pane.addButton({title: 'Copy values for AI'}).on('click', () =>
    navigator.clipboard.writeText('Use these values: ' + JSON.stringify(P)));
  pane.on('change', apply); apply();
</script>
```
Expose 3-6 values with sane ranges, named in the user's words. When the user pastes values back, write them into the CSS as the new defaults and save a version.

## Allowed libraries
Plain HTML, CSS and JS first. When something needs a library, load it from jsDelivr with an exact version:
- Tweakpane `tweakpane@4.0.5` (controls), Motion `motion` (animation sequences, springs), GSAP `gsap` (timelines, scroll), three.js `three` (3D), Lucide `lucide` (icons, or inline SVG), Chart.js / D3 (charts), Lenis (smooth scroll, only if asked).
- Check the current version with `npm view <pkg> version` and pin it. No build steps, no frameworks unless the user asks.
- Files the prototype needs (images, video, fonts it's allowed to use) go in its own folder.

## Before showing it
Open it (`proto open <slug>`). If you can see the browser: phone and desktop widths, light and dark, every variant, every interactive state, the keyboard (Tab through it). Check the console is clean. Fix, then show.
