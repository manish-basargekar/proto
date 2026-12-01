# How proto's instructions are written

Every file under `skills/proto/` is read by an AI agent (Claude, Codex) while it builds an HTML prototype for a designer. Manish reviews every word. Write to that standard.

## Rules
- Rules, not essays. One rule per line, imperative ("Use…", "Never…"). Add a number when there is one (300ms, 4.5:1, 44px).
- Add a reason only when it changes what the agent does. No "this is important because" padding.
- No intros, summaries, "this file covers", encouragement, or restating another file. Start with the first rule.
- No hedging ("consider", "you may want to", "try to"). Decide.
- Our own words. Never copy sentences from a source; condense its ideas. End the file with one line: `Sources: …` (name + licence).
- Tables only when they compress (term → meaning, situation → choice). No decorative bold, no emoji.
- Plain words a designer would use. Name things precisely (see vocab files).
- Don't repeat a rule that lives in another proto file; point to it in a few words if needed.

## Context every file can assume
- Prototypes are plain HTML/CSS/JS in `prototypes/<slug>/`, served by proto's local studio. No frameworks, no build step.
- Every value comes from the brand's `brand/tokens.css`: `--color-*` (bg, surface, surface-2, text, muted, line, accent, accent-text, success, warning, danger), `--font-text`, `--font-ui`, `--font-display`, `--mono`, `--fs-2xs … --fs-4xl`, `--lh-*`, `--track-*`, `--weight-*`, `--space-1 … --space-30` (N×4px), `--radius-sm/md/lg/full`, `--shadow-sm/md`, `--ease-out`, `--ease-in-out`, `--dur-fast/base/slow`, `--measure`. Raw values only for 1–3px hairlines and drawn geometry.
- Options (variants) are `<section data-option="B" data-name="Editorial" data-note="…">`. The studio shows them as tabs "A · Quiet", with Replay (R), speed (1× / ¼× / 0.1×, behind the `motion` flag), phone width (390px) and a Demo / Worst-case data toggle.
- Live controls use DialKit (house choice), shown in the studio's right panel.
- Themes exist only if the brand defines them. No light/dark by default.
- Manish's standing opinions (they override any source): nothing moves without a reason; no hover lifts, no flips "just because", no autoplay or idle loops, no artificial delays; pressed things never change position; tokens only, never invented values; real content, never lorem ipsum; every element earns its place; change only what was asked.
