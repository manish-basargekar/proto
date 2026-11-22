# Interface details

Go through this list before showing. Also covered in: access.md (focus, keyboard, targets, labels, form basics, phone), craft.md (type, states, copy, controls), motion.md (anything that moves), stress.md (long, missing and huge data).

## Interactions
- Menus and dropdowns open on `pointerdown`, not on release. Enter and Space still open them from the keyboard.
- Submenus use a prediction cone: while the pointer moves inside the triangle from where it is to the submenu's near edge, the submenu stays open, even across other items.
- ⌘/Ctrl+Backspace deletes the focused item in a list, with Undo (craft.md).
- Show shortcuts in the platform's symbols: ⌘ ⌥ ⇧ on Mac, Ctrl Alt Shift elsewhere. Match letter shortcuts on `event.key`, not `event.code`, so they follow the keyboard layout.
- While dragging, turn off text selection on the page and make the dragged item `inert`, so what is under the pointer still gets hover and drop.
- Glows, grain, gradients and other decorative layers get `pointer-events:none`.
- An icon, prefix or suffix inside a field sits over the input with matching padding on the input; clicking it focuses the input.
- A control built from several parts (a field with a button inside one box) shows focus on the box with `:focus-within`.
- Switching theme fires no transitions: set `transition:none` on everything for one frame while the theme changes.

## Forms
- Never block typing. Accept any input, then validate on blur or submit.
- Submit always runs, even on an incomplete form, so every error shows at once.
- Mark limits with `required`, `pattern`, `min` and `max`; put `novalidate` on the form and show the messages in your own style (access.md), read from `input.validity`.
- Trim values before validating and saving.
- Placeholders show an example or a prompt and end in …: `Search invoices…`. Never the label (access.md).
- `autocomplete="off"` on search and one-off fields, so password managers don't offer themselves there. Identity, address, login and code fields keep theirs (access.md).
- Codes, card numbers and phone numbers are `type="text"` with `inputmode="numeric"`, never `type="number"` (it drops leading zeros and adds spinners).
- Number fields in tools and settings: ↑/↓ step by 1, Shift by 10, Alt by 0.1. Clamp to the range on Enter or blur instead of refusing keys. Esc restores the last value. The unit sits outside the typed number.
- Once the user has edited a form, warn on `beforeunload` before they leave. Never warn on an untouched form.

## Navigation and state
- Put state someone would share or refresh into the URL: tab, filter, sort, search, page, open panel, selected row, step. Read it on load.
- Write the URL with `history.replaceState` for tweaks (filter, sort) and `pushState` for moves the user expects Back to undo (open a detail view, next step).
- Change only your own params: edit `new URL(location.href).searchParams`. `o` belongs to the studio (the current option).
- Back and Forward restore scroll: store `scrollY` in `history.state` before a `pushState` and restore it on `popstate`.
- Every `<a>` has a real `href`, so ⌘-click, middle-click and copy link work. Never navigation from a click handler alone.
- In-page anchor links scroll smoothly: `html{scroll-behavior:smooth}`. base.css turns it off under reduced motion.
- No dead ends: every screen and every error offers a next step or a way back.

## Feedback
- Optimistic by default: show the result at once; on failure, put the old value back and say what failed next to it.
- Simulate a delay only to show a state the brief asks for (loading, failure). Everything else answers instantly.
- When the brief covers failure, fail on demand (a `?fail` param or a control inside the prototype), never at random.
- A loading indicator that does appear (motion.md sets when) stays at least 500ms, so it never flashes.
- An action that opens another step ends in …: "Rename…", "Export…". So does a label in progress: "Saving…", then "Saved".

## Typography details
- `translate="no"` on brand and product names, code and IDs, so page translation doesn't mangle them.
- Gradient text gets a plain `::selection` colour; the gradient hides selected text.
- Load only the weights and axes the prototype uses. Google Fonts URLs carry `&display=swap`; a self-hosted `@font-face` sets `font-display:swap`.

## Layout details
- Nothing shifts once shown. `width` and `height` attributes on every `img`, `video` and `iframe`.
- A button whose label changes ("Follow" to "Following", "Save" to "Saving…") is sized to its longest label.
- Scroll containers that may overflow get `scrollbar-gutter:stable`, so a scrollbar appearing doesn't push content.
- Content images are `<img>` (right-click save, alt text), never `background-image`.
- In SVG, animate a `<g>` wrapper with `transform-box:fill-box; transform-origin:center`, not the paths.
- A dark brand theme sets `color-scheme:dark` in its block in `tokens.css`, so scrollbars, inputs and date pickers match.
- Zoom out to 50% to see an ultra-wide screen: content stays capped and nothing stretches.
- No stray scrollbars: look with macOS "Show scroll bars: Always" and fix the overflow at its source, never with `overflow:hidden` on `body`.

## Performance
- `<link rel="preconnect">` to every outside origin the page loads from: `https://cdn.jsdelivr.net`, `https://fonts.googleapis.com`, `https://fonts.gstatic.com` (with `crossorigin`).
- Preload the self-hosted body font: `<link rel="preload" as="font" type="font/woff2" crossorigin>`.
- The first large image gets `fetchpriority="high"`; images below the first screen get `loading="lazy"`.
- Lists over 50 rows: `content-visibility:auto` with `contain-intrinsic-size:auto <row height>` on each row.
- A loop the designer asked for pauses when off screen (IntersectionObserver) and when the tab is hidden.
- Moving pictures are `<video muted playsinline loop>` with a `poster`, never an animated GIF. Autoplay only when asked.

## Content
- Numerals for counts: "8 files", not "eight files".
- Money in one view is all whole amounts or all two decimals, never mixed.
- Active voice: "Acme paid the invoice", not "The invoice was paid by Acme". The brand's voice wins on everything else.
- Video with speech has captions; video that carries information has a text version beside it.

Sources: Vercel, Web Interface Guidelines (MIT); Rauno Freiberg, Web Interface Guidelines (no licence stated, ideas only); disagreements settled as in Manish Basargekar's ui-foundations.
