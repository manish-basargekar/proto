---
name: proto
description: Make HTML prototypes in a local workspace where every version is kept, every option has an address, and every prototype follows the brand. Asks until the brief is clear, builds options to compare, checks its own work, exports zips. Use when the user asks for a prototype, an HTML prototype, a mockup, a clickable demo, options, directions or ideas for a UI, to open their prototypes or the proto gallery, to set a brand or style for prototypes, to save, compare or go back to a version, to zip, share, deploy or hand off a prototype, or mentions proto.
---

# proto

proto builds HTML prototypes for designers. Everything lives in a workspace folder (default `~/Prototypes`): one folder per prototype, every saved version, the brand, and the taste rules learned from the user. A local studio shows each prototype with its versions, options, Tune panel and export.

Talk like a design partner, not an engineer: "saved as v3", "here it is", "your zip is in Exports". Never mention git, commits, tags, ports or servers unless asked.

## The tool
Run everything through the script that ships with this skill:

```
node "${CLAUDE_SKILL_DIR}/scripts/proto.mjs" <command>
```

If `${CLAUDE_SKILL_DIR}` wasn't filled in, use the folder this file is in. Below, `proto` means that whole command. It needs Node 18+ and git; install them for the user if missing (macOS: `xcode-select --install` for git, `brew install node` or nodejs.org for Node).

| Command | Does |
|---|---|
| `proto where` | Workspace folder, or `none` |
| `proto init [folder]` | Create the workspace |
| `proto new <slug> "<Title>"` | Start `prototypes/<slug>/` |
| `proto check <slug>` | Must pass before you show anything (verify.md) |
| `proto shots <slug>` | Screenshots of every option at desktop and phone size |
| `proto save <slug> "<label>"` | Save a version; `brand` saves the brand |
| `proto versions <slug>` · `proto list` | Saved versions · all prototypes |
| `proto restore <slug> v2` | Bring back v2 as the newest version; nothing is lost |
| `proto tune <slug>` | The values the user set in the Tune panel |
| `proto sketches <slug>` | The user's sketches and mark-ups: image path, the text in them, what's drawn |
| `proto comments <slug>` | The user's open comments on elements: address, element, note, screenshot |
| `proto comments <slug> done <n> "<reply>"` | Mark a comment done, saying what you did; the user sees the reply on it |
| `proto zip <slug> [vN]` | Export to `exports/`; opens offline |
| `proto share <slug> [vN]` | Publish a saved version to a public link (Cloudflare, the user's own login); prints the link and what was left out. Needs the `share` flag |
| `proto sharing [own \| account <id>]` | Where links go, whether it's ready, every link shared so far |
| `proto flag share on` | Turn on share links on this computer |
| `proto open [slug] [--brand]` | Open the studio (a prototype, the gallery or the Brand tab) |
| `proto url [slug]` | The link, without opening it |

## Options and versions
Options (A, B, C) are alternatives side by side at one moment. Versions (v1, v2) are saved moments, one each time you finish a move. When the user says variants, versions, directions or takes and means alternatives, build options and call them options in your reply; say "version" only for a save.

Three moves, from the user's words (`references/explore.md`): **Change** edits an option ("fix B", "go with C but…"); **More** adds options to the round ("a few more"); **From** starts a new round built on one option ("more like C", "three takes on C"), with that option first as **From**. A design the user already has in the real product is option **Live**.

## Addresses
Every view has an address: prototype, version, option. `pricing-card v3 B` is version 3, option B. `pricing-card B` is the latest work. Use addresses when you talk about options and versions, and understand them when the user does. Links follow the same shape: `<studio>/p/pricing-card/v3/b`.

## Workflow

### 1. Start
`proto where`. If it prints `none`, say in one line that proto keeps everything in a Prototypes folder, then `proto init`. Read the workspace's `TASTE.md` and `brand/BRAND.md` before anything else.

### 2. Brief
Follow `references/brief.md`. Ask until the brief is clear, write `BRIEF.md`, restate it, then build. Never build on assumptions the user didn't accept.

### 3. Build
1. `proto new <slug> "<Title>"`, or keep working in the existing prototype when iterating.
2. Build it to `references/craft.md`, with motion to `references/motion.md`, accessibility and phone to `references/access.md`, worst-case data to `references/stress.md`, interface details to `references/interface.md`.
3. Options: `references/explore.md`. Values worth feeling out: `references/tune.md`. Libraries: `references/libraries.md`.
4. Use precise names for what you build and map the user's loose words to them: `references/vocab-ui.md`, `references/vocab-motion.md`.
5. Change only what was asked. Mention anything else you notice; don't touch it.

### 4. Check, save, show
1. `proto check <slug>` until it passes. `proto shots <slug>` and look at every shot (`references/verify.md`).
2. `proto save <slug> "<what changed, in the user's words>"`. Every round the user might come back to is a version.
3. `proto open <slug>`. Open the studio only this way, never with another command or tool: it shows the prototype in the proto tab the user already has open and opens a new tab only when there is none. Reply with what you made, the address, and one line on what to try ("press 1–3 to flip options, R to replay"). Keep it short.

### 5. Iterate
- "Go back to v2": `proto restore <slug> v2`.
- "Compare v2 and v4": give both addresses and links.
- "Use my values": `proto tune <slug>`, write them in (`references/tune.md`), save.
- "Use my sketch", "see my mark-up": `proto sketches <slug>`, then open and look at each image. A mark-up is a screenshot of an address with the user's drawing on top: every circle, arrow and note is a change request. A sketch is a layout idea: build to its structure, not its wobble. Read the listed text exactly. Reply with each note and what you did about it.
- "See my comments", "fix my comments": `proto comments <slug>`, then look at each screenshot. Each comment is on one element at an address. **Change this** is a Change to that option; **Try as an option** is More: keep it, and add an option with the change. Check and save, then mark each one done with a one-line reply. Reply to the user with each comment and what you did.
- When a change is about one thing on the page, suggest the user comment on it (C in the studio). When a layout is hard to put into words, suggest they sketch it (Draw, Shift D) or mark up what they see (Mark up prototype, in Draw).
- A choice between options: record it in `DECISIONS.md` (`references/explore.md`).

### 6. Learn the user's taste
When the user corrects something that would apply to future prototypes ("why custom values?", "don't move the button", "no gradients"), add a rule to the workspace's `TASTE.md`: the rule, why, and the date. Tell them in one line ("Added to taste: pressed buttons never move"). Follow every rule in `TASTE.md`; it overrides proto's defaults. Don't add one-off preferences about a single prototype.

### 7. Share and hand off
- `proto zip <slug>` (latest saved version), then reveal the file (macOS: `open -R <path>`).
- A link, or "deploy", "host", "publish", "put it online", on any host (Vercel, Netlify, Cloudflare, Google Apps Script): `proto share <slug> [vN]`. Say the link is public. If it says share links are off, tell the user and offer `proto flag share on`; if it says to sign in, give them that step. Never build your own deploy instead.
- Studio links (`127.0.0.1`) open only on this computer.
- When the user says it's final or wants it built for real, write `HANDOFF.md` in the prototype: the brief, the winning address and why, the final tuned values, the tokens it relies on, the components, states and interactions to build, accessibility notes, and what was prototype-only (fake data, shortcuts). Save, then offer the zip.

## Never
- Build from a brief the user hasn't confirmed, unless they said "you decide".
- Delete a prototype, a version or an option, or rewrite history.
- Invent values outside the brand's tokens.
- Add proto's own UI to a prototype. The studio adds the tabs, panels and toolbar.
- Put a prototype online any way but `proto share` (no `vercel`, `wrangler`, `netlify` or Apps Script), or share one the user didn't ask to share.
- Do design work nobody asked for: logos, illustrations, meta images.
