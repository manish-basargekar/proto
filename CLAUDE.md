# proto

Named **proto** (2026-11-22). Repo: `manish-basargekar/proto` (private). Homepage: https://proto.mnsh.me (source `site/index.html`; live since 2026-12-01). The local folder is still called `html-prototype-maker`.

## What it is

A prototyping tool for designers who build prototypes by chatting with Claude (Claude desktop / Claude Code) or Codex (Codex desktop). Goal: the best prototyping tool available. First users: Manish's internal design team at Alt Carbon; later possibly a product or open source.

Status (2026-11-22): **v0.3**: studio pages are plain files in `skills/proto/studio/` (gallery, Brand tab, prototype view, sketch); Sketch and Mark up use Excalidraw (MIT, loaded from esm.sh) and save `.excalidraw` + `.png` to `prototypes/<slug>/sketches/` (`proto sketches <slug>`); references add interface.md (Vercel + Rauno guidelines) and decisive, pinned libraries.md. Annotation tools considered and not used: Agentation (PolyForm Shield, React-only), react-grab (copy-to-chat only), Stagewise (AGPL). Comments (2026-11-24, proto-studio v23 A · Pins): a third mode, Comment (C); click an element, write a note, Change this or Try as an option; pins where you clicked; the bar's Comments list has Copy for AI; stored in `.proto/comments/<slug>.json` with a screenshot each (never in versions, zips or links); the AI reads them with `proto comments <slug>` and marks each done with a reply. Open question for Manish: the Full / One / Empty control in stress.md. Dogfooding: the studio itself is being designed in ~/Prototypes (proto-studio: layout rounds, then style; Mono chosen at v9; the bottom bar is one row (2026-12-01, was two rows in v26 B): the grip at the left, gallery and Prototype / Draw / Comment, the version and the options (5 at a time, 3 on mid-width windows, 2 as keys only on phones; arrows that glide), Comments as icon and count); View inside proto's panel); fixing an option changes it in place, "more like C" starts a new round with C as option From (explore.md).

## Building it

- What's next lives in `docs/TODO.md`.
- Homepage: `site/`, plain static files (canonical https://proto.mnsh.me/, with `robots.txt`, `sitemap.xml`, `llms.txt` for agents, `og.png`). Its hero is the real studio, live: `node site/build.mjs` makes the demo prototype (`site/demo-src/pricing`, one folder per version) in a throwaway workspace, runs the real studio server on it and saves everything it serves into `site/demo/`; `site/sw.js` (a service worker) serves those files and answers comments, sketches and Tune in the visitor's browser. Run the build again after changing the studio, the runtime or the demo; commit `site/demo/`. Deployed (2026-12-01) as the static Worker `proto-homepage` on the personal Cloudflare account: `npx wrangler deploy -c site/wrangler.jsonc` (`site/.assetsignore` keeps the build files out). Phones get the drawing and a link to the full-screen demo.
- Every instruction file follows `docs/WRITING.md`; Manish reviews every word, so no filler.
- Install route: `npx skills add manish-basargekar/proto -g -y` (vercel-labs `skills` CLI; installs into Claude Code `~/.claude/skills` and Codex `~/.agents/skills`). Also a Claude Code plugin + marketplace in `.claude-plugin/` (no `version`, so every push is an update; `claude plugin validate .` must pass).
- Everything the AI runs goes through `skills/proto/scripts/proto.mjs` (no deps, Node 18+ and git). Shared behaviour lives in the skill (runtime, studio, templates), never copied into workspaces, so updates reach everyone. Only `templates/` is copied, at `init` / `new`.
- Test with `PROTO_HOME=<scratch dir>` so the real `~/.proto` and `~/Prototypes` are never touched (the default workspace becomes `<scratch dir>/Prototypes`). The detached studio server logs to `~/.proto/server.log`. The Playwright MCP only advances animations while driven: call `document.getAnimations().forEach(a=>a.finish())` before screenshots.
- Versions are annotated git tags `<slug>@vN` in the workspace repo; `restore` saves unsaved work first, then makes the old version the newest. Zip = the version's `prototypes/<slug>` + `brand/`, runtime inlined, own zip writer.

## Decisions so far (2026-11-22)

- **Front door:** a homepage explaining what it does, one install command, and a prompt to paste into Claude or Codex (Toolcraft's model). Installed as a plugin/skill; it triggers on "prototype", "mock up", "show me versions", the tool's name, and similar.
- **Workspace:** one folder per designer (e.g. `~/Prototypes`), **one git repo for the whole workspace**: shared `brand/`, one self-contained folder per prototype, a gallery. Per-prototype history = `git log` on its folder; version labels as tags like `pricing-card@v3`. Restoring an old version makes it a new version (never destructive). Git stays invisible to designers. Outside a workspace it can still make a single prototype in place.
- **Studio:** a small local server the AI starts when work begins (prototypes need http for modules and live reload). It serves the prototype being worked on (the AI opens it in the browser), the **gallery** of all prototypes with their versions and links (reachable from the runtime's control pill), and a separate **Brand** tab for styles and brand guides.
- **Output:** a link or a zip, both from a saved version with the runtime inlined. **Share link** (2026-11-22): `proto share` deploys with the designer's own `wrangler` login (one name per designer, `proto-<random>`, stored in `~/.proto/config.json`; each version is its own static Cloudflare Worker, `<name>-<slug>-<vN>.<subdomain>.workers.dev`, deployed with proto's own config and `--autoconfig=false`; links recorded in the workspace's `.proto/shares.json`). It used Pages until 2026-11-27: Wrangler 4.16x turns `pages deploy` into a Workers deploy with a guessed config. Links are public and carry only the pages, the brand and files they name: no `.md`, `proto.json`, `tune.json`, sketches, reference images or build scripts. Org-only links (Cloudflare Access) later. **Team setup (2026-11-23, setup B):** each designer signs in with their own Cloudflare login and publishes into one Alt Carbon Cloudflare account they're a member of (`proto sharing account <id>`), so Manish sees every share and Access can come later; no shared token. Without it, links go to the designer's own account (`proto sharing own`, the open-source default). Publishing is swappable (`PUBLISHERS` in proto.mjs: `status`, `publish`) so a hosted publisher can join later. **Behind a flag for now:** flags live in `~/.proto/config.json` under `flags`, per computer; `proto flag` lists them, `proto flag share on` shows the button and allows `proto share`. Also off by default (2026-12-01): `motion` (View's playback speed) and `appearance` (dark or light studio; off means always dark, and dark stays the default when it's on). The homepage doesn't mention it until it's on by default. SKILL.md does (2026-11-30): without it, agents asked for a link deployed prototypes by hand (Vercel 2026-11-23, Cloudflare 2026-11-27); with the flag off they offer to turn it on.
- **Updates:** unlike Toolcraft (its CLI only has `create` and `templates`; it copies the whole React app's source into the project, which then never receives updates), shared behaviour lives in parts that update themselves: the runtime (CDN, pinned major) and the plugin (marketplace). The workspace stays thin.
- **No desktop app** for now; own simple canvas, no tldraw.
- **Future (discussed 2026-11-23, not decided):** stages, each earning the next: internal test with the team; if designers use it daily, open-source the local tool (MIT) under mnsh.me; if outside users ask for team features, a paid hosted tier (links, team gallery, comments, org-only links, SSO), Excalidraw / Excalidraw+ style. Keep Alt Carbon specifics in settings, not code. Open before going public: the licence, the name (Proto.io exists), and who owns proto (started for Alt Carbon's team).

## Problems it solves (from the design team today)

1. No versioning: each AI round overwrites or scatters files.
2. The AI doesn't know the brand style.
3. Many rounds of iteration to reach something shareable.
4. They share zip files, not links.
5. Output doesn't look good by default.

## Requirements (Manish, 2026-11-22)

1. Purely for prototyping (not a design tool, not Storybook).
2. Covers the basics; everything looks good by default; HTML, CSS and good basic libraries; accessible.
3. Can start from brand guidelines: point at a repo or website and it follows that style.
4. Heavily inspired by Toolcraft, DialKit and Tweakpane, and can use them directly.
5. Runs on existing subscriptions (Claude Code, Codex); no API keys of our own.
6. Extremely easy to share; versioning built in; share as a link or a zip; org-private sharing in a later version.
7. Sensible prototypes: if the prompt lacks context, it asks questions (and for examples) until the brief is clear.
8. A simple canvas the LLM can understand (tldraw ruled out, see below).
9. Easy handoff to an LLM for the production build: instructions + prototype code, as an export option.

## The designer's flow (as ideated)

1. Brief, then clarifying questions if thin (audience, real content, examples they like).
2. Brand: point at a URL/repo/guidelines once; it writes a brand file every prototype follows.
3. Directions: ~3 genuinely different variants behind a picker; accessible, responsive and themed by default.
4. Tune: live controls (DialKit/Tweakpane-style) for the values that matter; "Copy for AI" sends hand edits back to the agent.
5. Versions: every AI round and hand edit is a version; go back, compare, branch.
6. Share: a link by default, a self-contained zip as fallback.
7. Handoff: export = winning code + instructions for an AI to build it into the real app.

Other ideas on the table: motion tools (replay, slow-mo, reduced-motion), screen sizes + side-by-side grid of all variants, content states (empty / loading / error / long text), present mode for crits.

## Shape (proposed, not final)

Three parts, Toolcraft's distribution model (a folder + an AI harness; the user's AI app is the brain):

- **Runtime**: one script (npm, served from jsDelivr, pinned to a major version like `@1`) for picker, themes, controls, motion tools, sizes, a11y checks. Zip exports inline a copy so old shares never break.
- **Plugin**: skills + a small local MCP server for the brief interview, brand extraction, versions, export, share. Distributed via a GitHub plugin marketplace (private repo for the internal test); Codex via `npx skills add`.
- **Studio**: a local web page for the gallery, version timeline, simple canvas and sharing.

Keep the copied workspace files thin (brand file, prototypes, config) so updates flow through the runtime and plugin; brand files are user-owned and never overwritten.

Branding of the tool itself lives in the chrome, never in the prototypes: a small mark in the control pill (About / version), the header of shared links, the studio, the plugin name and slash command, the README in exported zips, the handoff file header; an optional "Made with" badge on public links later. No company credit ("by Alt Carbon Design" removed 2026-11-22).

## Findings that constrain the build

- **Subscriptions.** Anthropic doesn't allow third-party apps to offer Claude.ai login, route requests through Pro/Max credentials, or store/intermediate tokens; it does allow an end user to sign in to the *unmodified* `claude` binary with their own subscription (https://code.claude.com/docs/en/legal-and-compliance). So: for the internal test, no desktop app; designers open a workspace folder in Claude desktop (Code tab) or the Codex app. A later desktop app should embed the unmodified CLIs, let each user sign in through Anthropic's own flow and never touch tokens; for a distributed product, confirm with Anthropic or support bring-your-own API key. OpenAI documents "Sign in with ChatGPT" plan usage for open-source and locally hosted apps (Codex app-server); paid/hosted apps need its interest form.
- **tldraw** needs a paid licence for any commercial use, internal company tools included; the hobby licence is non-commercial with a watermark. Decision: build a simple canvas of our own (Excalidraw, MIT, is the fallback).
- **Toolcraft** (https://github.com/pixel-point/toolcraft, MIT, Pixel Point): not an app or service, a template copied into a folder: React + TanStack Router + Tailwind + Base UI starter, pan/zoom canvas, design-tool controls (sliders, curves, palettes, font picker, layers, timeline, keyframes, export) and an AI harness (skills, instructions, checks). Built for making tools over 1–3 days and 30–50 rounds on $100+/month plans; we aim at prototypes in minutes. Its controls are reusable (MIT).
- **Tweakpane** 4.0.5 (MIT, ESM only) and **DialKit** 2.2.1 (Josh Puckett, MIT; React/Solid/Svelte/Vue/vanilla, spring and easing editors, saved versions) are documented in the global `tuning-panels` skill at `~/.claude/skills/tuning-panels/SKILL.md`.
- Related existing work: Oil UI (https://github.com/oil-oil/oil-ui, MIT, ~3.8k stars) is an agent skill with a direction-comparison page; VariantHub and Leglas compare variants but are very young. None covers versions + brand + share + handoff.

## Prior art from Manish's own work

- The global `prototype` skill (`~/.claude/skills/prototype`, a local fork of Emil Kowalski's) builds 3 divergent variants behind a fixed dark-pill picker (spec in its `PICKER.md`, MIT).
- `~/.claude/skills/ui-foundations` holds Manish's CSS reset, type/spacing token scales and interface rules: a starting point for "looks good by default".
- `~/.claude/skills/deploy-html-gas` deploys a single HTML file as a Google Apps Script web app restricted to the altcarbon.com Workspace domain: a possible org-private share path.
- Manish's 75 prototypes in `~/Desktop/alt/alter-magazine/prototypes/` show the recurring needs: picker/tabs (41 files), site fonts (47), theme switching (21), keyboard shortcuts (24), localStorage state (26), URL params (10), replay (14), reduced motion (32), before/after comparisons; served over http with no-store caching and checked at several sizes.

## How this conversation started

The ideation happened in a Claude Code session in the alter-magazine repo (session `14d4b7df-d401-4642-abc7-c087d8b13eff`, 2026-11-22), copied into this project so it can be resumed here.
