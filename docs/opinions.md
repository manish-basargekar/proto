# proto's opinions (proposal, 2026-11-22)

Draft for Manish to mark up before any of it is built. Each opinion names where it comes from and how proto makes it stick:

- **Sources**: **You** = Manish's last months of prototyping (memories, ~70 prototypes in alter-magazine, his messages). **Emil** = [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT). **TC** = Toolcraft. **DK/TP** = DialKit / Tweakpane.
- **Enforced by**: *skill* = instructions the AI follows; *check* = `proto check`, an automated gate that must pass before the AI shows anything; *runtime* = built into the toolbar every prototype gets; *hook* = Claude Code plugin hook (runs automatically, Claude only).

Mark each line keep / change / drop.

## 1. Brief: no building on assumptions
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 1.1 | Never build from a thin brief. Ask (max 4 per round, with answers to pick), always ask for a reference, restate the brief, get a yes, then build. | You, Emil | skill |
| 1.2 | The brief is written down (`BRIEF.md` in the prototype) and every variant follows it: tone, shared shell, hard rules, what must not change. | You (lost-in-space, 404 arcade) | skill + check (BRIEF.md exists) |
| 1.3 | "You decide" is the only way to skip questions; then list every assumption in one line. | You | skill |
| 1.4 | Change only what was asked. Anything else that looks wrong is mentioned, not touched. | You ("no changes to anything else please") | skill |

## 2. Exploration
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 2.1 | Prototype before touching the real thing. | You | skill |
| 2.2 | Options are labelled **letter + name**: "A · Quiet", "B · Editorial". Letters stay stable across rounds (new ones get the next letter), so "go with D" always means the same thing. | You (overrides Emil's "never A/B/C") | runtime + skill |
| 2.3 | When something already exists in the real product, option **"Live"** shows it as the baseline, with an honest caption of what's wrong with it. | You | skill |
| 2.4 | Every option has a one-line caption: what it is, when it wins, its cost. Shown in the toolbar. | You, Emil | runtime + check |
| 2.5 | Default 3 options; **no cap**. "More" adds letters and never drops the existing ones unless asked. | You (A–T scrubber round) | skill |
| 2.6 | Diverge on **one named axis** per round; hold everything else fixed. Two options differing only in colour or copy are one option. | You, Emil | skill |
| 2.7 | proto says which option it would pick and why ("My pick" tag). | You (overrides Emil's "never pre-pick") | runtime |
| 2.8 | Two comparison formats: **one at a time, full size** (pages, heroes, flows) or **all at once, true size** (small components), chosen by subject. | You | runtime |
| 2.9 | Every state is linkable: `?v=b&theme=dark&size=phone&data=worst`. | You | runtime |

## 3. The toolbar every prototype gets
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 3.1 | A floating **tab bar**, not stuck to the bottom edge, with a clearly highlighted selected tab. | You (explicit complaint) | runtime |
| 3.2 | Options (1–9, arrows), **Replay (R)**, **speed 1× / ¼× / 0.1×** (slow motion for every CSS/Web animation), **Wide / Phone 390**, **theme** (from the brand's themes), **Demo / Worst-case data**, **Tune** panel, **gallery** link. | You, Emil (break-ui), DK | runtime |
| 3.3 | A missing or broken option says "still being built", never a blank page. | You | runtime |

## 4. Craft
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 4.1 | Tokens only: no raw px, hex or ms outside `tokens.css` (1–3px hairlines excepted). | You ("ayo why custom?"), ui-foundations | check (lints the CSS) |
| 4.2 | Real content, never lorem ipsum. Real names, numbers, dates; facts correct. | You, Emil | check (flags lorem / "Lorem" / "Item 1") |
| 4.3 | Every element earns its place: no decorative counts, stats, kickers. | You | skill |
| 4.4 | Works in every theme the brand defines and at 390px with no sideways scroll. | You | check |
| 4.5 | Accessible: contrast AA, visible focus, labels, alt, 24/44px targets, 16px inputs, keyboard order. | ui-foundations, Vercel/Rauno | check (automated subset) |
| 4.6 | Worst-case data: every list/card/name gets a worst-case set (long, empty, huge, emoji, non-Latin) behind the toolbar toggle. | Emil (break-ui) | runtime + skill |

## 5. Motion
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 5.1 | Nothing moves without a reason. No hover lifts, no flips "just because", no idle loops or autoplay replays, no artificial delays. | You | skill |
| 5.2 | Things that are pressed never change position. | You (play disc) | skill |
| 5.3 | `ease-out` for entrances, never `ease-in`; UI motion ≤ 300ms; press 0.97; enter from 0.95, never 0; `transform`/`opacity`; right `transform-origin`. | Emil | skill + check (flags `ease-in`, `transition: all`) |
| 5.4 | Groups move as one: decide order, overlap and what stays still. | Emil (choreograph) | skill |
| 5.5 | Interruptible; reduced motion honoured; no dropped frames. | Emil (animation-performance, gestures) | skill + base.css |

## 6. Tuning
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 6.1 | Any value worth feeling out (spacing, radius, spring, speed, colour) gets a **Tune** panel, 3–6 controls, named in the designer's words. | DK, TP | skill |
| 6.2 | **Copy for AI** puts the values on the clipboard; pasted back, they become the new defaults and a saved version. | DK | runtime |
| 6.3 | Panel library: **one** house choice (see question 2). | DK/TP | runtime |

## 7. Verification
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 7.1 | `proto check <slug>` must pass before the AI shows anything: console clean, no 404s, no sideways scroll at 390, every option renders, tokens-only, contrast, alt/labels, no lorem. | You, TC (verify gates) | check |
| 7.2 | The AI screenshots every option at 1440 and 390 in every theme and looks at them before reporting. | You | skill (+ `proto shots` helper) |
| 7.3 | Done = opened in the browser + a copyable link. | You | skill |

## 8. Decisions and taste
| # | Opinion | Source | Enforced by |
|---|---|---|---|
| 8.1 | Prototypes are **kept forever**; versions are never deleted. | You (overrides Emil's "delete after") | CLI |
| 8.2 | When an option wins, it's recorded in the prototype's `DECISIONS.md`: winner, date, why, and **Rejected (don't propose again)**. | You | skill |
| 8.3 | **Taste file**: corrections ("don't move the button", "why custom?") become rules in the workspace's `TASTE.md`, with the why, and every future prototype follows them. | Emil (learn-taste), You | skill |
| 8.4 | Handoff = the winning option's code + `HANDOFF.md` (brief, decisions, tokens, states, what was fake) for an AI to build for real. | — | skill |

## 9. proto never…
- publishes anything online by itself (zip only for now);
- does designer tasks it wasn't asked for (making meta images, illustrations, logos);
- changes things outside the prototype it's working on;
- uses git words with designers.
