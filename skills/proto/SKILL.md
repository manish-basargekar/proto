---
name: proto
description: Make HTML prototypes that look good from the first try, in a local workspace with every version saved, a gallery, a brand that every prototype follows, and zip export. Use when the user asks for a prototype, an HTML prototype, a mockup, a clickable demo, a few versions or directions of a UI, to see or open their prototypes or the proto gallery, to set a brand or style guide for prototypes, to save, compare or bring back a version, to zip or share a prototype, or mentions proto.
---

# proto

proto turns a request into a polished HTML prototype the user can open, flip through, save and share. It runs entirely on the user's computer: a **workspace** folder (default `~/Prototypes`) holds every prototype, every saved version (git, kept out of sight), and the brand. A small local **studio** serves them with a gallery and a Brand tab.

Most users are designers, not engineers. Talk in their terms: "saved as version 3", "here's the link", "your zip is in Exports". Never mention git, commits, tags or ports unless asked.

## The tool

Everything goes through one script that ships with this skill:

```
node "${CLAUDE_SKILL_DIR}/scripts/proto.mjs" <command>
```

If `${CLAUDE_SKILL_DIR}` wasn't filled in (Codex and other agents), use the folder this SKILL.md is in. Below, `proto` means that whole command. It needs Node 18+ and git; if either is missing, install it for the user (macOS: `xcode-select --install` gives git; Node from nodejs.org or `brew install node`), then continue.

| Command | Does |
| --- | --- |
| `proto where` | Workspace folder, or `none` |
| `proto init [folder]` | Create the workspace (default `~/Prototypes`) |
| `proto new <slug> "<Title>"` | Start `prototypes/<slug>/index.html` from the template |
| `proto save <slug> "<label>"` | Save a version (`brand` saves the brand) |
| `proto versions <slug>` / `proto list` | Saved versions / all prototypes |
| `proto restore <slug> v2` | Bring back an old version as the newest version (nothing is lost) |
| `proto zip <slug> [vN]` | Export a version to `exports/<slug>-vN.zip` (works offline) |
| `proto open [slug]` | Start the studio if needed and open the prototype (or the gallery) in the browser |
| `proto url [slug]` | Same, but only print the link |

## Workflow

### 1. Workspace
Run `proto where`. If it prints `none`, this is the first run: tell the user in one line that proto keeps everything in a Prototypes folder, then `proto init` (use their folder if they name one). Don't ask permission for the default.

### 2. Brief: ask until it's clear
A good prototype needs a clear brief. Read `references/brief.md` and check the request against it. If anything important is missing, ask before building: a few questions at a time (at most 4), each with suggested answers so the user can just pick, and always ask for an example or reference they like if none was given. Use the agent's question tool when it has one (Claude Code: AskUserQuestion), otherwise ask in chat. Keep asking until the brief is clear, then restate it in one or two sentences and build. If the request is already clear, skip straight to building and say what you assumed.

Save the agreed brief to the prototype's `proto.json` (`"brief": "..."`) after `proto new`.

### 3. Brand
Every prototype links `../../brand/tokens.css` and `../../brand/base.css` and uses only those tokens. If the user points at a website, repo, Figma export, PDF or guidelines ("use our brand", "make it look like stripe.com"), follow `references/brand.md` to rewrite `brand/BRAND.md` and `brand/tokens.css`, then `proto save brand "<source>"`. If no brand is set yet (BRAND.md says "No brand set yet") and the user hasn't mentioned one, mention once that they can point proto at their brand; then use the neutral default.

### 4. Build
1. `proto new <slug> "<Title>"` (slug: short, lowercase, dashes: `pricing-card`). Reuse the existing prototype when the user is iterating on one.
2. Write the prototype in `prototypes/<slug>/`, following `references/craft.md`: real content, every state, accessible, responsive, motion with purpose. Plain HTML, CSS and JS; libraries only from the allowed list there.
3. Asked for options, directions or versions to compare: build 3 (2-5 if asked) genuinely different directions in the same `index.html`, one element per direction with `data-variant="Name"`. proto adds the picker. See craft.md for what "genuinely different" means.
4. Values worth feeling out live (spacing, radius, bounce, speed, colour): add a Tweakpane panel (craft.md).
5. `proto open <slug>`, then check it yourself if you can see the browser (screenshot at phone and desktop width, light and dark, click through each variant). Fix what's off before showing it.

### 5. Save every round
After each round of changes the user would want to come back to, `proto save <slug> "<what changed, in their words>"` and say "Saved as v3". Save the first build as v1. Small fix-ups in the same round can share one save.

- "Go back to v2" / "the earlier one was better": `proto restore <slug> v2` (the current work is saved first; nothing is lost).
- "Compare v2 and v4": give both links: `<studio>/p/<slug>@v2/` and `@v4/` (`proto url` prints the studio address).

### 6. Share
- Zip: `proto zip <slug>` (latest saved version; save first if there are unsaved changes), then give the path and reveal it (macOS: `open -R <path>`). The zip opens offline by double-clicking "Open <Title>.html".
- Link: for now links work only on this computer (`proto url <slug>`). Online sharing is coming; say so if asked.
- The gallery (`proto open`) lists every prototype with its versions and a Download zip button.

### 7. Hand off
When the user says it's final or wants it built for real, write `prototypes/<slug>/HANDOFF.md`: what it is and the brief; which variant won and the final tuned values; the tokens it relies on; components, states and interactions to build; accessibility notes; what was prototype-only (fake data, shortcuts). Save, then offer the zip, which includes HANDOFF.md.

## Rules
- Never delete a prototype or rewrite history. Old versions stay reachable.
- One prototype per folder; everything it needs lives in that folder or in `brand/`.
- Don't put proto's own UI into prototypes: the picker, gallery link and live reload are added by the studio (and into zips) automatically.
- Keep replies short: what you made, the link, the version, and one line on what to try (e.g. "press 1-3 to flip directions").
