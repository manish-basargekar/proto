# Worst-case data

- Every prototype that renders names, numbers, dates, lists or user-written text gets a worst-case set next to its demo set.
- Worst values are things a real user produces or the real limit from the brief. Never "aaaa…" or 5,000-character strings: the designer will dismiss them.
- Spread the failures across the first rows (row 1 long name, row 2 long email, row 3 one-letter name), as real data mixes them. Don't stack them all in row 1.
- Same keys and shape as the demo set; emails and links on `example.com` or `.test`. Break things through the data only, never by editing markup or CSS.

## What to prepare
| Content | Worst cases |
|---|---|
| Names | `Aleksandra Wiśniewska-Kowalczyk`, `Christopher Alexander Montgomery III`, `Jo`, `王秀英`, `نور الهدى عبد الرحمن`, `🦊 Fox`, no name (email only) |
| Emails, URLs, IDs | `bartholomew.fitzgerald@northwind-industries-holdings.example.com`, `a@b.test`, `first.last+billing@example.com`, a URL with a long path and query, a UUID, `Q3 Board Deck — FINAL (revised) v12.pdf` |
| Numbers, money | `0`, `-42.50`, `12,345,678.90`, `1,000,000` (compact `1M` where precision doesn't matter), `142%`, missing value |
| Counts | 0, 1 and 1,284: "1 member", never "1 members" |
| Dates, time | just now, 12 days ago, 3 years ago, a future date, 23:30 the night before a deadline in another time zone |
| Lists | the realistic maximum (1,284 rows, or "Showing 40 of 1,284"), exactly a page and a page + 1; one item far taller than the rest; two items with the same name |
| Images | none, a broken URL, a 4000×200 panorama, a 200×4000 strip, a dark transparent logo on a dark surface |
| Labels, titles, tags | `Senior Product Design Engineer, Platform Infrastructure`, `Benachrichtigungseinstellungen`, French copy ~30% longer, 12 tags on one item, one 40-character tag, an empty title, a newline in a one-line field, literal `<b>` and `&amp;` |
| Non-Latin | `Đặng Thị Ngọc Hân` (stacked accents), Thai, CJK without spaces |
| RTL | an Arabic or Hebrew name or comment inside an LTR row |
| Emoji | `👩🏽‍💻 Priya` (one glyph, many code units) |
| Missing fields | optional fields present on some rows and absent on others; every status value at once |

- The worst set is the realistic full case. For a list screen, show empty and one-item in a small Full / One / Empty control inside the prototype.

## Wire the toggle
```html
<script>
  const DATA = {
    demo:  [{ name: "Maya Chen", email: "maya@northwind.example.com", role: "Designer", seen: "2026-11-21" }],
    worst: [{ name: "Aleksandra Wiśniewska-Kowalczyk", email: "a@b.test", role: null, seen: "2023-02-01" } /* … */]
  };
  const render = (set) => list.replaceChildren(...DATA[set].map(row));
  addEventListener("proto:data", (e) => render(e.detail.set)); // "demo" | "worst"
  render(window.proto?.data || "demo");
</script>
```
- Add `data-worst` to `<body>` or the studio hides the toggle. Both sets live in that one `<script>`, and every data-driven element renders from `DATA[set]`.
- Re-render keeps UI state (selected tab, open row, scroll position); only the data changes.
- Put data in with `textContent` or `createElement`, never `innerHTML`, so `<b>` and `&amp;` show as typed.

## Render so it survives
- Text column in a flex row: `min-width:0`. In grid: `minmax(0, 1fr)`.
- Avatars, icons, badges and trailing actions: `flex-shrink:0`. Badges also `white-space:nowrap`.
- Emails, URLs, IDs: `overflow-wrap:anywhere`.
- Per field, pick one: wrap what identifies the item (names, titles); end-truncate secondary text with the full value in `title`; middle-truncate file names, paths and emails that share a domain; clamp card previews to 2–3 lines. Never truncate numbers, money or dates.
- Top-align rows (`align-items:start`) once any text in them can wrap.
- Numbers, counts and dates through `Intl.NumberFormat`, `Intl.PluralRules`, `Intl.RelativeTimeFormat` (absolute date after 7 days) and `Intl.DateTimeFormat`. Missing values show "—" or nothing, never `null`, `NaN` or `undefined`.
- Initials from the first and last word, skipping Jr/Sr/II/III, split with `Intl.Segmenter` so emoji stay whole; no name means a neutral icon.
- Images: fixed `aspect-ratio` and `object-fit:cover`; on `error`, swap to the initials fallback.
- User text gets `dir="auto"`. Don't clip text boxes with `overflow:hidden` and a tight line height; accents get cut.

## After flipping it
- Look at Worst at the component's real width and at 390px, in every brand theme.
- When you built it this round, fix every break with one right answer before showing. When asked to stress an existing prototype, report first and fix only what the designer picks.
- Report one line per break, worst first: Broken (unreadable, unreachable, wrong data), Ugly (readable but wrong), or Fragile (one step from breaking). Field, the value, what happened, the fix.
- Then list breaks that are design choices (wrap or truncate this field, what an empty role shows) with your recommendation, and one line on what held up.
- Flip back to Demo after fixing: a worst-case fix must not change the demo look.

Sources: break-ui and its catalog (Emil Kowalski, emilkowalski/skills, MIT).
