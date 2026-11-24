# Options

- Build options when the user asks for alternatives: options, directions, ideas, variants, or "versions" to compare. Otherwise build one design.
- Default to 3 options. There is no upper limit.
- Never drop, rename or reorder existing options unless asked.
- Within a round, letters are permanent: "go with D" always means the same option. A removed letter is never reused in that round.
- When the thing already exists in the real product (a live page, a screenshot), add option **Live** first: the current design rebuilt faithfully, with a note that says plainly what's wrong with it.
- Each round explores one named axis: layout, density, hierarchy, personality, interaction or motion. Hold everything else fixed. Name the axis when presenting.
- At Range Wild (see brief.md), options may differ on several axes at once.
- Two options that differ only in colour or copy are one option. Replace one of them.
- Every option works fully: real interactions, every state, real content. No dead buttons.
- Name each option by its idea in one or two words ("Quiet", "Editorial", "Ledger"), never "Option 1".

## Markup

```html
<section data-option="B" data-name="Editorial"
  data-note="Large type, one plan per row. Wins when plans need explaining. Costs vertical space.">
```

- `data-note`: one sentence on what it is, when it wins and what it costs. The studio shows it under the tabs.
- Put `data-pick` on the option you would choose. Say why in one line when presenting.
- Option **Live** is `data-option="Live"`. The starting point of a round (see below) is `data-option="From"` with its address and name as `data-name`: `data-name="v7 C Fan"`.
- Older versions may have an option **Now**: the same as Live or From, from before these names.
- Shared markup and styles sit outside the sections. Scope option styles to the option: `[data-option="B"] .card {…}`.
- Small components (buttons, cards, toggles, players): add `data-compare` to `<body>`. The studio shows all options side by side at true size, all live. Everything else shows one option at a time, full size.

## Presenting

List the options in a table: option, where it sits on the axis, when it wins, its cost. Mark your pick. Give the address of each option (`pricing-card v3 B`). Then stop: the choice is the user's.

## Three moves

What the user says decides what you build. Name the move in your reply ("Changed C", "Added D and E", "Three takes on v7 C").

| The user says | Move | The page |
|---|---|---|
| "Go with C, but solid coins", "fix B", "make the button square" | **Change** | Edit that option. If they picked it, it becomes the only design: the other options stay in the previous version. If they didn't pick, the other options stay as they are. Letters don't change. Never add the changed design as a new option next to the old one: the previous version is the before. |
| "More options", "a few more" | **More** | Same round: add options with the next letters. |
| "More like C", "options from C", "three takes on C", "explore from C" | **From** | A new round on top of C: option **From** is C as it is, then new options A, B, C, each a different take on it along one axis. |

When it's unclear whether they want C changed or explored ("do more with C"), ask: "Change C, or a few new options built on it?"

## After a choice

- Record it in the prototype's `DECISIONS.md`: date, the winner's address, why, each rejected option with a one-line reason, and a "Don't propose again" list.
- Read `DECISIONS.md` before every new round. Never bring back anything on the "Don't propose again" list.
- Then do what the user asked: Change or From (above). Every move is saved as the next version of the same prototype.
- A new round (From, or a new axis) replaces the page's options with the new round's: letters start again at A, and the starting point comes in as option **From**. Add a section for the round to `BRIEF.md`. Never stack rounds in one page.
- Earlier rounds stay in earlier versions. Refer to their options with the version in the address (`proto-studio v4 D`).

Sources: Manish's prototyping practice; Emil Kowalski's `prototype` skill (MIT), with his limits on letters, option count, picking and deleting reversed.
