# Setting a brand

The brand lives in the workspace's `brand/` folder and every prototype follows it:

- `BRAND.md`: the guide, in plain words. Shown on the studio's Brand tab.
- `tokens.css`: the values. **Keep every token name** (prototypes depend on them); change the values, add tokens if the brand needs them.
- `base.css`: proto's defaults built from the tokens. Leave it alone unless the brand needs a different base (e.g. a serif body).

## From a source

| Source | How |
| --- | --- |
| Website | Fetch the page (and one or two inner pages). Read the CSS: custom properties, font-face rules, the colours and sizes actually used on headings, body, buttons and links. Screenshot it if you can see a browser. |
| Repo | Look for tokens or theme files (`tokens.*`, `theme.*`, `tailwind.config.*`, `globals.css`, `:root` blocks, design-system packages) and the fonts it loads. |
| Guidelines (PDF, Figma export, doc, design.md) | Read colours (hex), typefaces and weights, the type scale, spacing, radius, logo rules, voice and tone. |
| Screenshot or a product name | Infer carefully, and say what was inferred. |

## What to extract
1. **Colour**: background, surface, text, muted text, lines, one accent and its text colour, status colours. Dark mode values if the brand has them; otherwise derive a sensible dark set and say so.
2. **Type**: the families for reading text and UI (and display, if different), weights used, the size steps. Map them onto `--fs-*`; keep about the same number of steps.
3. **Space and shape**: base spacing unit, radius on buttons and cards, shadow style.
4. **Motion**: easing and durations, if stated.
5. **Voice**: 3-5 rules for how copy sounds, with an example.
6. **Logo**: if a logo file is available and allowed, save it in `brand/` and note it in BRAND.md.

## Fonts
- Only load fonts the brand is allowed to use on the web: Google Fonts (`@import` at the top of tokens.css), the brand's own hosted files, or system fonts. Never copy font files you don't have the rights to into `brand/`.
- If the brand font isn't available, name it first in the stack with the closest free alternative after it, and note the substitution in BRAND.md.

## Write it down
- Rewrite `BRAND.md` with sections: summary (one paragraph), Voice, Colour, Type, Shape and motion, Logo, Sources (where each thing came from, with links), Not found / assumed.
- Update `tokens.css` values, check text contrast (body text at least 4.5:1 on its background, large text 3:1) and fix the values if the brand's own colours fail, noting it.
- `proto save brand "Brand from <source>"`, then `proto open` and show the Brand tab (`<studio>/styles`).
