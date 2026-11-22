# Brand

A brand is the workspace's `brand/` folder. Every prototype follows it.

| File | Holds |
|---|---|
| `BRAND.md` | The guide in words: summary, voice, colour, type, shape and motion, logo, sources. Shown in the studio's Brand tab. |
| `tokens.css` | The values. Keep every token name; change values; add tokens the brand needs. |
| `base.css` | proto's defaults built from the tokens. Change it only when the brand needs a different base (a serif body, square corners everywhere). |
| `brand.json` | Optional. `{"name": "…", "themes": ["Paper", "Night"]}`. List themes only when the brand has them. |
| `fonts/`, `logo.svg` | Only files the brand is licensed to use on the web. |

## Themes
- No themes by default. Add them only when the brand defines them or the user asks.
- Each theme is a block in `tokens.css`: `:root[data-theme="Night"] {…}` overriding colour tokens only. The first theme in `brand.json` is the `:root` default.
- The studio shows a theme switch only when `brand.json` lists two or more themes. Every option must work in every theme.

## Setting a brand from a source
| Source | Read |
|---|---|
| A brand `.md` file someone shared | Everything it states. It wins over anything inferred. |
| A brand folder | Use it as-is. Copy it into `brand/`. |
| A website | Its CSS: custom properties, font faces, the colours and sizes used on headings, body, buttons, links. One or two inner pages too. Screenshot it if you can see a browser. |
| A repo | Token and theme files (`tokens.*`, `theme.*`, `tailwind.config.*`, `globals.css`, `:root` blocks) and the fonts it loads. |
| Guidelines (PDF, Figma export, doc) | Colours, typefaces and weights, type scale, spacing, radius, logo rules, voice. |
| A screenshot or a product name | Infer, and say what was inferred. |

## Extract
1. Colour: background, surface, text, muted text, lines, one accent and the text on it, status colours. Themes only if the brand has them.
2. Type: families for reading, UI and display; weights used; the size steps, mapped onto `--fs-*`.
3. Space and shape: base unit, radius on controls and cards, shadow style.
4. Motion: easing and durations, if stated.
5. Voice: 3–5 rules for how copy sounds, each with an example.
6. Logo: save it to `brand/` if a file is available and allowed.

## Fonts
- Load only fonts the brand may use on the web: Google Fonts (`@import` at the top of `tokens.css`), the brand's own hosted files, or system fonts. Never copy font files without the right to.
- If the brand font isn't available, name it first in the stack with the closest free face after it, and note the swap in `BRAND.md`.

## Finish
- Check contrast: body text at least 4.5:1 on its background, large text 3:1. If a brand colour fails, adjust it and note why in `BRAND.md`.
- Write `BRAND.md` with a "Sources" section (where each value came from) and a "Not found / assumed" section.
- `proto save brand "Brand from <source>"`, then show the Brand tab: `proto open --brand`.
