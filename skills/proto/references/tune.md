# Tune

Add a Tune panel when a value is a matter of feel: spacing, radius, size, speed, bounce, colour, opacity, blur. The studio shows it on the right, built with DialKit.

## Declare
Put one block in the prototype's `<head>`:

```html
<script type="application/json" id="proto-tune">
{
  "Card": {
    "radius": [16, 0, 40],
    "gap": [24, 8, 64, 4],
    "accent": "#2f5bea",
    "shadow": true
  },
  "Motion": {
    "enter": { "type": "spring", "visualDuration": 0.3, "bounce": 0.2 }
  }
}
</script>
```

- Top-level keys are panel sections, named by the user's task ("Card", "Motion"), never by control type.
- Sliders are `[default, min, max, step?]`. Colours are hex strings. Toggles are `true`/`false`. Choices are `{ "type": "select", "options": ["stack", "grid"] }`. Springs and easings use DialKit's `spring` and `easing` types.
- Expose 3–6 controls. Name them in the user's words ("bounce", not "stiffness"). Ranges stay within what could be right.
- Defaults are your best guess, so the prototype looks right before anyone touches it.

## Use the values
- Each value becomes a CSS variable on `<html>`: `--tune-<section>-<key>`, lowercased (`--tune-card-radius`).
- Numbers arrive unitless. Add the unit in CSS, with the default as fallback: `border-radius: calc(var(--tune-card-radius, 16) * 1px)`.
- Colours and text arrive as-is. Toggles arrive as `1` or `0`.
- Springs, easings and anything CSS can't use: listen for `window` event `proto:tune`. `detail.values` holds every value, nested as declared. Apply them in JS.
- The prototype must look right without the studio (a zip has no panel), so every `var()` carries its default.

## Settle
- The studio saves the panel's values to `tune.json` in the prototype folder. `proto tune <slug>` prints them.
- When the user says "use my values" (or pastes values), write them into the CSS and the `proto-tune` defaults, then save a version.
- Keep the `proto-tune` block after settling; the next round can tune again.

Sources: DialKit by Josh Puckett (MIT); Tweakpane by cocopon (MIT), for the binding pattern.
