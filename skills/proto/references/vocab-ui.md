# UI vocabulary

Map the designer's loose words to the term in the first column, build that thing, and use the term when you say what you built. When a word could mean two things (stepper, drawer, chip, margin), say which one you built.

## Overlays and surfaces
| Term | Designer might say | Note |
|---|---|---|
| Modal dialog | popup, lightbox for a form | Blocks the page until closed. `<dialog>` + `showModal()`; Esc closes. |
| Alert dialog | "are you sure?" popup | Modal that asks to confirm a destructive or irreversible action. `role="alertdialog"`. |
| Non-modal dialog | floating window, panel | Page stays usable behind it. `<dialog>` + `show()`. |
| Scrim / backdrop | dim layer, overlay | The tint behind a modal. `::backdrop`. |
| Sheet | bottom sheet, slide-up | Slides in from the bottom on phones; may rest at heights (detents) and has a grabber. |
| Drawer | side panel, slide-out | Slides in from the left or right edge for navigation or details. Some libraries call a bottom sheet a drawer. |
| Popover | dropdown panel, bubble | Anchored to its trigger, non-modal, closes on outside click. HTML `popover` attribute. |
| Tooltip | hover text, hint | Short text on hover and focus. Never interactive, never the only label. |
| Toggletip | info icon, (i) | A tooltip opened by clicking a button; works on touch. |
| Hover card | preview on hover | Rich preview of a link or person; same content reachable another way. |
| Menu | dropdown, "…" menu, kebab | A list of actions from a button. Not a select: menus act, selects choose a value. |
| Context menu | right-click menu | Opened by right-click or long press; repeat its actions somewhere visible. |
| Toast | notification, popup message | Brief, non-blocking, auto-dismisses at a screen edge. `aria-live="polite"`. Never for errors that need action. |
| Banner | announcement bar, notice | Persistent message across the top of a page or section until dismissed or resolved. |
| Callout | alert box, inline message, note | Message inside the content near what it's about: info, success, warning, error. |
| Command menu | ⌘K, command palette, spotlight | Searchable list of actions and destinations opened by a shortcut. |
| Coachmark | onboarding tip, tour step | Callout pointing at a UI element; one at a time, always dismissible. |

## Navigation
| Term | Designer might say | Note |
|---|---|---|
| Tabs | tabs, switcher | Swap views in one place without leaving the page. `role="tablist"`; arrow keys move between tabs. |
| Segmented control | toggle group, pill switch | 2–5 mutually exclusive options in one row, often a view mode or filter. |
| Tab bar | bottom nav, bottom tabs | 3–5 top-level destinations pinned to the bottom of a phone screen. |
| Navbar | top bar, header, app bar | Persistent top strip with logo, main links and account. |
| Sidebar | left nav, side menu | Persistent vertical navigation; may collapse to icons. |
| Nav rail | icon sidebar, slim nav | Narrow vertical bar of icons with short labels, for 3–7 destinations. |
| Off-canvas menu | hamburger menu, mobile menu | Navigation hidden behind a button and shown in a drawer or full screen. |
| Mega menu | big dropdown | Wide panel of grouped links under a top-level nav item. |
| Breadcrumbs | path, trail | Shows where the page sits in a hierarchy; each level links up. |
| Pagination | page numbers, next/prev | Splits a long set into numbered pages. Alternative: "Load more" button or infinite scroll. |
| Progress stepper | wizard steps, 1-2-3 | Shows position in a multi-step flow. Not the number stepper below. |
| Table of contents | jump links, on this page | Links to sections of a long page; scrollspy highlights the current one. |

## Inputs and controls
| Term | Designer might say | Note |
|---|---|---|
| Text field | input, box | One line. Label above, help or error below. |
| Textarea | big input, message box | Multi-line; grows with content or scrolls. |
| Select | dropdown | Pick one value from a fixed list; native `<select>` on phones. |
| Combobox | autocomplete, searchable dropdown, typeahead | Type to filter suggestions, then pick. |
| Multi-select | pick several, tag input | Combobox whose picks become removable chips. |
| Radio group | options, pick one | One of 2–6 options, all visible. |
| Checkbox | tick box | Independent on/off that applies on save; can be indeterminate for "some". |
| Switch | toggle | On/off that applies immediately, like a light switch. `role="switch"`. |
| Toggle button | pressed button, bold button | Button that stays pressed. `aria-pressed`. |
| Number stepper | − / + input, quantity | Number field with decrement and increment buttons. |
| Slider | range, scrubber | Pick a value or a range (two thumbs) along a track; show the value. |
| Chip | pill, tag | Compact token. Filter chip toggles a filter; input chip is a removable pick; tag is a read-only label. |
| Badge | count, dot, label | Small count or status attached to something else. Not interactive. |
| OTP input | code boxes, verification code | One `<input>` with `autocomplete="one-time-code"` and `inputmode="numeric"`, drawn as boxes. |
| Date picker | calendar input | Calendar popover plus a typeable field; native `type="date"` on phones. |
| Search field | search bar | `type="search"`, clear button, results as you type or on Enter. |
| Dropzone | upload area, drag and drop | Drop target that is also a button opening the file picker. |

## Content and layout
| Term | Designer might say | Note |
|---|---|---|
| Hero | header section, banner, top bit | First screen of a page: headline, one line of support, one primary action. |
| Card | tile, box | Self-contained summary of one item; the whole card is often one link. |
| Bento grid | Apple-style grid, mixed tiles | Grid of tiles in deliberately different sizes. |
| Masonry | Pinterest layout | Columns of items with different heights, packed top to bottom. CSS `columns` or a small script. |
| List | rows, feed | One item per row, stacked content; for scanning. |
| Table | grid, spreadsheet view | Rows × columns for comparing values; sortable column headers. |
| Accordion | collapsible, expandable, FAQ | Sections that open and close. `<details>` + `<summary>`. |
| Split view | master-detail, two-pane | List beside the selected item's detail; on phones the detail opens as its own screen. |
| Empty state | nothing here yet | What a section shows with no data: why it's empty and the action to fill it. |
| Skeleton | loading placeholder, shimmer | Grey shapes matching the final layout while content loads. |
| Sticky header | fixed header, stays on scroll | `position:sticky`; shrinks or hides on scroll only if asked. |
| Carousel | slider, swipeable row | Horizontal scroll-snap row; next item peeks; prev/next buttons. |
| Marquee | ticker, scrolling logos | Strip that scrolls on its own. Breaks the no-idle-loops rule: only if asked, with pause and a reduced-motion stop. |
| Avatar stack | facepile, overlapping avatars | Overlapping avatars with a "+12" count. |
| Stat tile | KPI, big number | One metric, its label and its change. |
| Logo wall | logo cloud, trusted by | Grid of customer logos at matched optical size. |
| Sticky CTA | floating button, bottom bar | Primary action pinned to the bottom on phones; padded for the safe area. |

## Type terms
| Term | Designer might say | Note |
|---|---|---|
| Tracking | letter spacing | Even spacing across a run of text. `--track-*`. Loosen all-caps labels, tighten large display text. |
| Kerning | spacing between two letters | Pair-specific spacing from the font. Leave it on. |
| Leading | line height, line spacing | `--lh-*`. Tighter for headings, looser for body. |
| Measure | line length, column width | Characters per line; 45–75 for reading. `--measure`. |
| Widow / orphan | one word on the last line | Designers use both words for a lone last word. `text-wrap:pretty` for paragraphs, `balance` for headings. |
| Rag | ragged edge | The uneven right edge of left-aligned text; avoid deep notches. |
| Hierarchy | what reads first | Order of importance made with size, weight, colour and space; one thing reads first. |
| Type scale | font sizes | The fixed set of sizes, `--fs-2xs … --fs-4xl`. Never a size between steps. |
| Optical size | size-specific cut | Variable-font axis (`opsz`) that adapts letter shapes to size. `font-optical-sizing:auto`. |
| Tabular numbers | numbers that line up, monospaced numbers | Equal-width figures for tables, prices, timers. `font-variant-numeric:tabular-nums`. |
| Oldstyle figures | lowercase numbers | Figures with ascenders and descenders that sit in running text. `oldstyle-nums`. |
| Small caps | small capitals | Capitals at lowercase height for acronyms. `font-variant-caps:all-small-caps`; faked if the font lacks them. |
| Eyebrow | kicker, overline, label above title | Small label above a heading. Only when it carries information. |
| Lede | intro, standfirst, dek | The opening paragraph under a headline, set larger than body. |

## Layout terms
| Term | Designer might say | Note |
|---|---|---|
| Grid | columns, layout grid | Columns and gutters content snaps to. CSS grid. |
| Gutter | gap between columns | Space between columns or cards. `gap` with a `--space-*` step. |
| Margin | page margin, side padding | Designer's margin is the space between content and screen edge: padding on the container, not CSS `margin`. |
| Container | max width, content width | Box that caps line and layout width and centres content. |
| Full bleed | edge to edge | Element that breaks out of the container to the screen edges. |
| Baseline grid | vertical grid | Text baselines landing on a shared step; ours is 4px. |
| Rhythm | consistent spacing | Repeating spacing steps down the page so sections feel related. |
| Alignment | lining things up | Shared edges, centres or baselines. Every element aligns to something. |
| Optical alignment | looks centred | Nudging by eye where geometry looks wrong (play icons, round shapes, quotes). |
| Proximity | grouping | Related items closer together than unrelated ones. |
| White space | breathing room, air | Empty space that separates and ranks. Spend it, don't fill it. |
| Density | compact, comfortable, roomy | How much fits on screen: row height, padding, type size. |
| Breakpoint | mobile/tablet/desktop | Width where the layout changes. Prefer container queries for components. |
| Elevation | depth, layers, shadow | Stacking order shown with `--shadow-*` and surface colour. |

Sources: proto's own wording; pattern names and roles follow the WAI-ARIA Authoring Practices Guide (W3C, W3C Software and Document License).
