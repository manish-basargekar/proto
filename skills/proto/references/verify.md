# Verify

Never show a prototype you haven't checked. A page that loads is not a page that works.

## proto check
Run `proto check <slug>` after every change. It must pass before you show anything.

| Checks | |
|---|---|
| Files | `BRIEF.md` exists; every option has `data-option`, `data-name` and `data-note`; the tune block (if any) is valid JSON |
| Tokens | No raw colours, sizes, spacing or durations in the prototype's CSS (1–3px hairlines and drawn geometry excepted) |
| Content | No lorem ipsum, "Item 1", "Title here", "John Doe", placeholder images |
| Accessibility | `lang`, viewport meta, alt text, accessible names on controls and inputs, heading order, inputs under 16px |
| Motion | No `transition: all`, no `ease-in` on entrances |
| In a browser (when Chrome, Edge or Brave is installed) | No console errors or failed requests; every option renders; no sideways scroll at 390px; text contrast |

Fix every failure. If a rule truly doesn't apply, add `<!-- proto-check-ignore: <rule> because <reason> -->` to the page and tell the user.

## Look at it
`proto shots <slug>` saves screenshots of every option at 1440×900 and 390×844 (and in every theme, and with worst-case data when the prototype has it) to `.proto/shots/`, and prints their paths. Open and look at every one before reporting. Check:

- The option matches its note and the brief.
- Nothing is cut off, overlapping or misaligned at either size.
- Hierarchy reads at a glance: one primary action, clear order.
- Worst-case data didn't break the layout (stress.md).
- Motion: replay it (motion.md has the review list).

## Done means
1. `proto check` passes.
2. You looked at the shots.
3. The version is saved.
4. The prototype is open in the browser (`proto open <slug>`), and the user has the link.
