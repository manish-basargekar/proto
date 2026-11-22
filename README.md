# proto

HTML prototypes with Claude and Codex. Describe what you want; proto asks what it needs to know, builds it on your brand, saves every version, and gives you a zip to share. Runs locally, on the Claude or Codex plan you already have.

Homepage: https://proto.mnsh.me (source in `site/index.html`). Private testing with the Alt Carbon design team.

## Install

Paste into Claude Code, the Claude desktop app (Code tab) or Codex:

```text
Install proto (https://proto.mnsh.me) for me. First make sure Node.js 18 or newer and git are installed, and install them if not. Then run:

npx skills add manish-basargekar/proto -g -y

When it's done, use the proto skill to set up my proto workspace and ask me what I'd like to prototype first. If the proto skill isn't available in this chat yet, tell me to start a new chat.
```

Or in a terminal: `npx skills add manish-basargekar/proto -g -y`. Claude Code also installs it as a plugin: `/plugin marketplace add manish-basargekar/proto`, then `/plugin install proto@proto`.

The repo is private, so installers need GitHub access and a signed-in git (`gh auth login && gh auth setup-git`).

## What's in here

```
skills/proto/
  SKILL.md              what the AI reads: when to step in, the workflow, the rules
  references/           brief (questions), brand (extraction), craft (quality bar, variants, Tweakpane)
  scripts/proto.mjs     the CLI: workspace, versions (git tags), zip, local studio server
  scripts/studio.mjs    studio pages: gallery and Brand tab
  runtime/runtime.js    chrome injected into prototypes: variant picker, replay, gallery link, live reload
  templates/            new workspace (brand tokens, base styles, BRAND.md) and new prototype
  proto.json            proto's version
.claude-plugin/         Claude Code plugin + marketplace manifests
site/index.html         homepage
```

No dependencies: Node 18+ and git.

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
