# Craft

## Foundations
- Link `../../brand/tokens.css`, then `../../brand/base.css`, before the prototype's own styles.
- Take every value from a token. A value the scale lacks: use the nearest step, or derive it from tokens with `calc()` or `color-mix()`. Never a new raw number or hex.
- Use font roles, never families: `--font-text` for reading, `--font-ui` for controls, labels, nav, dates and captions, `--font-display` for headlines, `--mono` for code only.
- Use the element that means the thing: `button` for actions, `a` for navigation, `ul`/`ol` for lists, `table` for tabular data, `form` around inputs. Headings, landmarks and labels: access.md.
- Native before custom: `dialog`, `details`, `popover`, `select`, `input type="date"`. Build a custom control only when the native one can't show the idea.

## Type
- Sizes from `--fs-*` only. Body text at `--fs-base`; nothing the user must read below `--fs-xs`.
- Line height by job: `--lh-body` for paragraphs, `--lh-snug` for headings, `--lh-tight` for display, `--lh-ui` for controls.
- `--track-tight` on display sizes; `--track-caps` only on all-caps text.
- Weights 400 and up. Headings at `--weight-medium` or `--weight-bold`. Weight never changes on hover or selection.
- Paragraphs at most `var(--measure)` wide. `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs.
- `font-variant-numeric: tabular-nums` on prices, counts, times, tables and anything that updates.
- Typographic characters: … “ ” ’ – ×. `&nbsp;` between a number and its unit (`12&nbsp;kg`, `⌘&nbsp;K`).
- Build hierarchy from size, weight and `--color-muted`. At most 4–5 sizes on one screen.
- Unless the brief or brand asks, leave out the generated-page tells: one coloured or italic word in a headline, an all-caps label over every heading, meta joined with ` · `, `→` after button text, mono for small labels.

## Layout and space
- Mobile first. Let flex and grid size things; no fixed widths or heights on boxes that hold content.
- Space from `--space-*`. Tight inside a group (`--space-2`–`--space-3`), clearly wider between groups (`--space-8` and up). Reuse the same few steps across the screen.
- Separate with space first, then a line, then a surface. A card only for a thing the user can open, select or move.
- Radius follows size: small on controls, larger on containers. Nested corners are concentric: inner radius = outer radius − padding.
- Every edge lines up with another edge, a column or a baseline. Optical nudges of 1–2px are allowed with a `/* optical */` comment.
- One primary action per screen; every other action looks quieter.
- Add a breakpoint only when the layout changes, not to fix a size.
- Phone width and touch: access.md. Empty, huge and long data: stress.md.

## Colour
- `--color-*` only. The accent marks the primary action, the selection, focus and the one thing to notice; keep it to a small share of the screen.
- Secondary text is `--color-muted`, never lowered opacity.
- Depth: `--color-bg`, then `--color-surface`, then `--color-surface-2`. Borders in `--color-line`. Shadows only on what floats: menus, dialogs, dragged items.
- On a tinted surface, tint its borders toward the same hue with `color-mix()`.
- Success, warning and danger mean status only, never decoration or a series colour.
- Hover, pressed and selected states have more contrast than rest.
- No gradients, glows or washes unless the brand uses them.
- Check every theme the brand defines; build none it doesn't.

## Content
- Use the user's words, names and numbers exactly as given. Don't rewrite their copy unless asked.
- Fill gaps with real-sounding specifics for this audience: names, places, prices, dates. Never lorem ipsum, "Item 1" or "John Doe". List what you invented in your reply.
- Make it correct: totals add up, counts match the list, dates agree with each other and with today, facts are true.
- Format numbers, money and dates with `Intl` for the audience's locale.
- Every element earns its place. No decorative stats, kickers, badges, "Trusted by" logo strips, invented testimonials, or 01/02/03 markers on content that isn't a sequence.
- Copy is plain and specific: sentence case unless the brand says otherwise; a button says what happens ("Send invoice", not "Submit"); one name for one action through the flow ("Publish" → "Published").
- Errors say what happened and how to fix it, without apology. Empty states say how to start.
- No hotlinked stock images. Use files in the prototype's folder; otherwise initials for people and a plain `--color-surface-2` block at the real aspect ratio for media.

## Components and controls
- Each action lives in one place: on the canvas or in a panel, never both.
- Group controls by the user's task ("Shipping", "Payment"), not by control type.
- Labels of one to three words. A tooltip only when it adds what the label can't; never one that repeats it.
- Before real content exists, show an empty state that says how to begin. No placeholder artwork or fake sample output.
- Export, download and copy produce exactly what was asked for, nothing extra.
- Every control responds. A path the prototype doesn't cover says, in place, where it would lead.
- Buttons have rest, hover, pressed, focus, disabled and loading states. Loading keeps the label and adds an indicator.
- Toggles apply at once. Destructive actions get Undo, or a confirm when Undo is impossible.
- Feedback appears next to what triggered it (a check after Copy); a toast only for things that happen elsewhere.
- Tooltips: nothing clickable inside, none on disabled controls.
- One icon set per prototype, one stroke weight, sized to the text beside it.
- Labels, forms, targets and keyboard: access.md. Motion: motion.md. Live values: tune.md. Libraries: libraries.md.

## Range
What each Range stop (brief.md) changes:

| | Safe | Spread | Wild |
| --- | --- | --- | --- |
| Patterns | Conventions the user already knows | Less common patterns, each still obvious to use | Breaks conventions in layout, type, interaction and motion |
| Brand | Exactly as defined | Fully on brand | May bend it: push colour to extremes, add a display face |
| Options differ | On the round's axis, in small steps | On the round's axis, obvious at a glance | On several axes at once |
| Largest type | Up to `--fs-3xl` | Up to `--fs-4xl` | Beyond, as `calc(var(--fs-4xl) * 2)` or more |

- Before any code, write each option's direction under Options in BRIEF.md: the idea, type pairing, colour use, composition, its one memorable moment.
- Draw choices from the subject: its materials, objects, vocabulary and artefacts (a timetable, a lab label, a receipt), not from the last prototype.
- Test the plan: if a similar brief would produce the same plan, change the part that would repeat.
- Spread, layout axis: a different layout model per option (single column, split, grid, list, stacked panels). Personality axis: a different voice through scale contrast, weight and spacing, from the brand's own fonts and tokens.
- Wild: give each option one bold composition, such as an asymmetric or broken grid, overlap, type used as image, an oversized number, direct manipulation (drag, scrub, scroll-driven) instead of buttons.
- Spread and Wild may add texture: grain from an SVG `feTurbulence` filter, a pattern from brand shapes, rules and frames as structure. Never behind body text.
- Spend the boldness in one place per option and keep the rest quiet. Before showing, remove one decoration.
- Safe still gets full polish; familiar is not plain.

## Charts
- Pick the form by the job: one number is a stat with a label, not a chart; comparison is sorted bars; change over time is a line; part of a whole (6 parts or fewer) is one stacked bar, not a pie.
- One y-axis per chart. Two measures on different scales get two charts. Bars start at zero.
- Colour by job: one series in `--color-accent`; categories in a fixed order that follows the entity, never re-coloured when a filter hides some; magnitude in one hue from light to dark; status colours only for status.
- More than about 7 categories: highlight the one that matters and grey the rest, or use a table.
- Thin marks; solid hairline gridlines in `--color-line`; axis text in `--color-muted` at `--fs-xs` with tabular numbers. Text never takes a series colour.
- A legend for two or more series; label directly only the few points that matter (latest, highest).
- Hover shows exact values in a tooltip, with a hit area larger than the mark.
- Data looks real: believable noise, seasonality and outliers, never a perfect curve.

Sources: Emil Kowalski, emil-design-eng (MIT); Manish Basargekar, ui-foundations (licence not stated), condensing Vercel's Web Interface Guidelines (MIT) and Rauno Freiberg's Web Interface Guidelines (licence not stated); Anthropic, frontend-design (Apache-2.0); Luis Bizarro, creative-development (licence not stated); Pixel Point, Toolcraft (MIT); dataviz skill bundled with Claude Code (licence not stated).
