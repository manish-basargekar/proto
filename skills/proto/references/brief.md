# The brief

Never build from a thin brief. Check the request against this list. Anything under "Must know" that is missing gets a question before you build.

## Must know
| | Example question (offer answers to pick from) |
|---|---|
| What it is, and its job | "The whole pricing page, or just the plan cards?" |
| Who it's for, and their moment | "First-time visitors comparing plans, or customers upgrading?" |
| The real content | "Do you have the plan names and prices? If not I'll use Starter $12, Team $29, Business $79." |
| A reference they like | "Is there a site or app with the feel you want? A link or screenshot is perfect." |

## Should know
| | Example question |
|---|---|
| Where it lives: device, size, what surrounds it | "Mainly phone, mainly desktop, or both?" |
| What matters most | "What should someone notice first?" |
| What must not change | "Anything here that has to stay exactly as it is?" |
| Range | "How far should the options go: Safe, Spread or Wild?" |
| Options | "One design, or a few options to compare?" |

## Range
| Stop | Means |
|---|---|
| Safe | Familiar patterns, firmly on brand. |
| Spread | Default. Clearly different layouts and personalities, still on brand. |
| Wild | Breaks conventions in layout, type, interaction and motion. May bend the brand, never accessibility or legibility. |

The user can also set it in words ("go wild", "keep it safe"). Use the workspace default from `proto.workspace.json` when they don't.

## How to ask
- Ask at most 4 questions per round, most important first. Offer answers to pick from; the user can always write their own.
- Always ask for a reference if none was given.
- Ask again until everything under "Must know" is answered.
- "You decide" or "just make something" ends the questions. Choose sensible answers and list every assumption in one line.
- Ask only before the first build. While iterating, make the change unless it is ambiguous.

## Write it down
Before building, write the brief to the prototype's `BRIEF.md` with these headings: Goal, Audience, Content, Reference, Must not change, Range, Options. Every option follows it. Restate it to the user in one or two sentences, then build.
