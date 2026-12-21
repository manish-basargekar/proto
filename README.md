# proto

HTML prototypes with Claude and Codex. Describe what you want; proto asks what it needs to know, builds it on your brand, saves every version, and gives you a zip to share. Runs locally, on the Claude or Codex plan you already have.

Homepage: https://proto.mnsh.me (source in `site/index.html`).

## Install

Paste into Claude Code, the Claude desktop app (Code tab) or Codex:

```text
Install proto (https://proto.mnsh.me) for me. First make sure Node.js 18 or newer and git are installed, and install them if not. Then run:

npx skills add manish-basargekar/proto -g -y

When it's done, use the proto skill to set up my proto workspace and ask me what I'd like to prototype first. If the proto skill isn't available in this chat yet, tell me to start a new chat.
```

Or in a terminal: `npx skills add manish-basargekar/proto -g -y`. Claude Code also installs it as a plugin: `/plugin marketplace add manish-basargekar/proto`, then `/plugin install proto@proto`.

## What's in here

```
skills/proto/
  SKILL.md              what the AI reads: when to step in, the workflow, the rules
  references/           brief, explore (options), craft, motion, access, stress, tune, brand,
                        verify, libraries, vocab-ui, vocab-motion (style contract: docs/WRITING.md)
  scripts/proto.mjs     the CLI: workspace, versions (git tags), zip, share, studio server, hooks
  studio/               the studio's pages as plain files (icons.js: the Lucide icons it uses): gallery, Brand tab, the prototype view
                        (shell.html/css/js), sketch.js (Excalidraw, loaded from esm.sh); edit freely
  scripts/studio.mjs    Markdown and token helpers for the studio's data endpoints
  scripts/checks.mjs    proto check and proto shots
  scripts/browser.mjs   headless Chrome/Edge/Brave over the DevTools protocol (Node 22+)
  runtime/runtime.js    runs inside every prototype: window.proto (options, replay, speed, data, theme, tune)
  vendor/               DialKit 2.2.1 (MIT), Inter and IBM Plex Mono (OFL), Lucide licence (ISC)
  templates/            new workspace (brand tokens, base styles, BRAND.md, TASTE.md) and new prototype
hooks/hooks.json        Claude Code plugin hooks: session start, after edits, before stopping
.claude-plugin/         Claude Code plugin + marketplace manifests
site/index.html         homepage
docs/                   opinions.md (the agreed opinions), WRITING.md (how instructions are written)
```

No dependencies: Node 18+ and git. Browser checks and screenshots need Node 22+ and Chrome, Edge, Brave or Chromium.

## Develop

```sh
P="node skills/proto/scripts/proto.mjs"
PROTO_HOME=/tmp/proto-home $P init /tmp/proto-ws   # isolated config + workspace
PROTO_HOME=/tmp/proto-home $P new demo "Demo"
PROTO_HOME=/tmp/proto-home $P open demo
claude plugin validate .
```

`PROTO_HOME` moves proto's config (default `~/.proto`) so tests never touch your real workspace.

## Credits

CSS reset adapted from [manish-basargekar/css-reset](https://github.com/manish-basargekar/css-reset). The variant picker's look follows Emil Kowalski's prototype skill picker ([emilkowalski/skill](https://github.com/emilkowalski/skill), MIT).

## Licence

[PolyForm Shield 1.0.0](LICENSE.md): free to use, change and share, but not to build a product that competes with proto. The files in `skills/proto/vendor/` keep their own licences (DialKit MIT, Inter and IBM Plex Mono OFL, Lucide ISC).
