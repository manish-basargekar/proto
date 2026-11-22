# Access and phone

Rules marked (checked) are tested by `proto check`; fix them before showing anything. Test the rest yourself.

## Contrast
- Body text 4.5:1 against its background. (checked)
- Large text (24px+, or 18.7px+ bold) 3:1. (checked)
- Icons that carry meaning, input borders, focus rings and chart marks: 3:1 against what touches them.
- Check the token pairs a prototype actually uses, in every brand theme: `--color-muted` on `--color-surface-2`, `--color-accent-text` on `--color-accent`, `--color-accent` as link text on `--color-bg`.
- Text over images or video gets a scrim or a solid backing; never trust the photo.
- Never use colour alone for meaning: errors, status, required fields and chart series also get text, an icon or a pattern.
- Only disabled controls and logos are exempt.

## Focus
- Keep base.css's `:focus-visible` ring. Never `outline:none` without a replacement of equal contrast.
- Sticky headers and bottom bars never cover the focused element: set `scroll-padding-top`/`-bottom` on `html` to their height.
- Modals: `<dialog>` opened with `showModal()` (traps focus, Esc closes, `::backdrop` for the scrim). On close, focus returns to the trigger.
- Never autofocus on touch screens. On desktop, autofocus only the one primary input of a screen.

## Keyboard order
- Tab order follows reading order. Change the DOM, not `order`, `flex-direction: row-reverse` or grid placement, to reorder.
- No positive `tabindex`. `tabindex="0"` only on a custom widget or a scroll container that needs focus.
- Everything a pointer can do, a keyboard can do: hover-only actions (a ••• that appears on hover) also appear on focus.
- Inside a composite widget (tabs, radio group, menu, listbox) arrow keys move between items and Tab leaves the widget.
- Esc closes the topmost overlay. Enter submits a single-field form; ⌘/Ctrl+Enter submits from a textarea.
- Every drag has a click or key alternative (move up/down buttons, arrow keys).

## Labels and names
- Every input has a visible `<label for>`. A placeholder is never the label. (checked)
- Icon-only buttons get `aria-label`; their SVG gets `aria-hidden="true"`. (checked)
- The accessible name starts with the visible text, so voice users can say what they see.
- Links say where they go ("Read the Q3 report"), never "Click here" or "Learn more" alone.
- To hide a label visually, use a `.sr-only` clip class; `display:none` removes it from screen readers too.
- Async results (saved, copied, 3 results) go in an `aria-live="polite"` region; errors that block go in `role="alert"`.
- `<title>` names the screen: "Billing · Acme", not the file name.

## Alt text
- Every `<img>` has `alt`. (checked)
- Decorative images and avatars next to the person's name: `alt=""`.
- Content images: say what it shows that matters here, under ~120 characters, no "image of".
- Image of text: alt is the text. Image as a link: alt is the destination. Chart: alt is the takeaway ("Revenue doubled from Q1 to Q4").
- Inline SVG illustrations: `role="img"` plus `aria-label`, or `aria-hidden="true"` if decorative.

## Headings and landmarks
- `<html lang="…">` set to the content's language; mark other-language phrases with their own `lang`. (checked)
- One `h1` per screen; no skipped levels (h2 to h4). (checked)
- Pick the heading level by structure, the size by class. A small label that heads a section is still a heading.
- Landmarks: one `main`; `header`, `footer`, `nav`, `aside` where they exist. Two `nav`s get distinct `aria-label`s.
- A skip link to `main` when a nav of 5+ links comes before it.

## Hit targets
- Every target at least 24×24px; 44×44px under `@media (pointer:coarse)`.
- Grow the hit area with padding or an `::after` inset, not by enlarging the visual.
- A checkbox or radio and its text form one target: wrap both in the `<label>`.
- No dead gaps between adjacent rows or menu items: use padding, not margin, between them.

## Forms
- Input text at least 16px, or iOS zooms the page; base.css already does this, don't override it. (checked)
- Correct `type` (`email`, `tel`, `url`, `search`) and `inputmode` (`numeric` for codes, `decimal` for amounts).
- `autocomplete` on every field it fits: `name`, `email`, `tel`, `street-address`, `postal-code`, `cc-number`, `one-time-code`, `current-password`, `new-password`.
- `autocapitalize="none"` and `spellcheck="false"` on emails, usernames and codes. `enterkeyhint` names the return key ("search", "send", "next").
- Mark required fields in text ("Required" or "Optional" on the minority), not only with an asterisk.
- Errors sit under their field, say how to fix it ("Use 8 or more characters"), set `aria-invalid="true"` and link the message with `aria-describedby`.
- On submit, move focus to the first error. Keep submit enabled until the request starts.
- Never block paste. Group radios and related checkboxes in `<fieldset>` with a `<legend>`.

## Motion
- Reduced motion and anything that moves: see motion.md.

## Phone
- Viewport meta: `width=device-width, initial-scale=1, viewport-fit=cover`. (checked)
- Never `user-scalable=no` or `maximum-scale=1`; fix the input size instead.
- No sideways page scroll at 390px; only deliberate scrollers scroll sideways. (checked)
- Full-height screens: `100dvh` for app shells and anything pinned to the bottom, `100svh` for a first screen. Never `100vh`.
- Hover styles only inside `@media (hover:hover)`. Touch gets the same feedback through `:active`.
- `html{-webkit-tap-highlight-color:transparent}`, then give every custom tappable an `:active` state and `touch-action:manipulation`.
- With `viewport-fit=cover`, pad fixed headers, tab bars, sheets and toasts with `env(safe-area-inset-*, 0px)`: `padding-bottom:calc(var(--space-4) + env(safe-area-inset-bottom, 0px))`.
- App-like prototypes: `overscroll-behavior:none` on `html, body` so pull-to-refresh and the page bounce don't fire. Document-like pages keep them.
- Scrolling panels inside sheets, dialogs and sidebars: `overscroll-behavior:contain`. Never stop scrolling with `touchmove` + `preventDefault()`.
- Controls (tabs, chips, drag handles, custom buttons): `user-select:none; -webkit-user-select:none; -webkit-touch-callout:none`. Never on body text.
- Horizontal scrollers: native `overflow-x:auto` with `scroll-snap-type:x mandatory` and `scroll-snap-align:start`; let the next item peek; add prev/next buttons for keyboard and mouse.
- A custom horizontal drag gets `touch-action:pan-y` so vertical page scroll still works.
- `<meta name="theme-color">` set to the hex of the page's top colour from tokens.css; one per theme with a `media` query if the brand defines themes.
- The studio's 390px view is not a phone: tell the designer which of these only a real phone can confirm (tap feel, safe areas, keyboard, input zoom).

Sources: accessibility skill (web-quality-skills, MIT) and WCAG 2.2 (W3C); mobile-native (Emil Kowalski, MIT); Vercel Web Interface Guidelines (MIT) and Rauno Freiberg's Web Interface Guidelines (no licence stated, ideas only), both via ui-foundations.
