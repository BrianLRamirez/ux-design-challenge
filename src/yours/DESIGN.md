# DESIGN.md

Rules for the review card in `src/yours`. Read before any UI change. Each rule has its reason.
Rules come from MZ's own corrections in earlier work (quoted in comments) and from Bevel's
tokens in `src/index.css`. Where a reason is my inference, it says *inferred*.

## Surfaces

**Cards stay flat: one 1px neutral border, no gradients, and four equal corners. The brand lives in the Bevel mark and the voice, not in the card's shape.**
Why: depth and translucency are kept for things that float over content.

**The card body is `neutral-50`, one step off the white page: just enough to read as its own surface, never grey enough to compete with the `muted` control fill. White panels inside it then sit one level up.**
Why: MZ wanted the whole container separate from the page, "very minimal away from the background".

**The card's header sits on a flat `primary-50` band with a `primary-100` rule under it. It is the only tinted strip on the card, and the receipt's header matches it.**
Why: the header is the level above the rows (what this batch is, and how far along you are), so it reads as its own layer. It stays in the one hue family and flat, as in the Emergent agent card on Mobbin.
<!-- 2026-12-13, MZ: "can the container 'Week 3 updates for spring' be of some different color" -->
<!-- 2026-12-13, MZ asked why the card started with a cut top-left corner. Its only reason was decoration, and it broke the radius scale, so it's gone. -->
<!-- 2026-10-26, Lumeria: "cards stay flat"; glass only on floating layers, "please keep the translucent layer consistent" -->

**Four levels of container, each one step smaller in radius, all on a 4px grid:**

| Level | What | Radius | Surface |
| --- | --- | --- | --- |
| 1 | The card, the message box | 16 | `neutral-50` (#fafafa), 1px neutral-300 border |
| 2 | Panels inside a row: settings table, sentences, whole page, notes, record detail | 12 | White, 1px border-border; only an attention note gets a tint |
| 3 | Controls: buttons, segmented controls, date choices, type icons | 8 | Muted fill or white |
| 4 | Segments inside a control, inline marks | 4 | White chip with a thin ring |

Pills (the "waiting on you" flags) are 24px tall with a 12px radius. A segmented control's inset is 4px (3px padding plus its 1px border), so its 8px corner and the 4px segment inside stay concentric.
Why: MZ asked for every radius on a multiple of 4 and one clear hierarchy, so you can tell what holds what from its corners alone.
<!-- 2026-12-13, MZ: "make sure all radii and corners are of multiple of 4px… a visual hierarchy should be there (VERY VERY IMPORTANT)" -->

**Progress reads like a to-do list: one mark per change, in row order, and "N of 4 decided". No legend of colored dots.**
Each mark is the state's icon (approved, marked for deletion, left as is, held, needs you) and jumps to its row.
Why: "1 to save · 3 not decided" made people decode two counts and then hunt for the rows. MZ: "these content info… doesn't look nice… see how Claude Code does it."

**The footer is one line and the buttons. Anything else in it must need a fix.**
Why: MZ: "too much info in bottom… we don't want a lot of words."

**Segmented options preview themselves on hover: a white chip with a thin ring, tinted in the color that choice would take. Pressing scales to 0.97; there is no grey pressed state.**

**One icon family: Phosphor. Bold weight for glyphs in text, duotone for the change-type icons.**
Why: the stock line icons read thin and generic next to 12–13px text. MZ: "these icons suck".

**Open details sit inside the row, in at most three blocks: what you asked, what changes, what Bevel needs from you.**
Why: more than that reads as a wall. Reviewers counted six stacked blocks on one open row.
<!-- 2026-12-12, persona review: "an open row stacks a lot… it's a wall"; MZ: "its too cramped" -->

## Color

**One hue family (Bevel's sky `primary-*`) for everything that's normal. One attention color, amber, only for "this needs you". Red only for the deletion.**
Why: color should mean something. When five colors share a card, none of them stands out.
<!-- 2026-10-27, Lumeria defense: "avoided red and green on purpose… Clay is saved for real attention." -->

**Settled facts are plain text, not pills.** Pills are only for what needs a decision.

**Every segmented control looks the same: the chosen option is a white, raised chip with a thin ring, in medium weight; the rest are muted text.** The one exception is Approve, which fills with the primary color.
Why: one pattern to learn. Reviewers said the pale "Use this" state didn't read as chosen.
Why: a pill asks for attention. A fact that's already true shouldn't.

**Insertions and deletions in text use the Google Docs suggestion colors, and only inside the sentence.**
Why: designers already read that convention. *inferred*

## Typography

**Bevel's system sans. Three sizes on the card: 14 for content, 13 for summaries, 12 for meta. Weight 600 only for titles and the Save button; 500 for emphasis inside text and for chosen options.**
Why: a clear hierarchy without a new font. Matching Bevel matters more than taste here. *inferred*

**Sentence case everywhere, no uppercase labels.**
Why: uppercase micro-labels read as generic dashboard chrome.

## Spacing & layout

**Nothing moves when state changes.** Buttons keep their width, and rows don't reflow when a choice is made.
Why: the person should never lose their place.
<!-- 2026-10-27, Lumeria: "make sure the things in the app are state consistent and dont move around" -->

**Leave room.** At least 12px between blocks inside a row and 16px of padding on the card edge.
<!-- "its too cramped", "proportions are off… it seems too pushed in" -->

## Motion

**Ease-out `cubic-bezier(0.23,1,0.32,1)`, under 300ms. Press scales to 0.97. No motion on keyboard actions. Opacity only under reduced motion.**
Why: emil-design-eng. Motion confirms an action and never delays one.

**One entrance per container, no staggered lists in the card.**
Why: the card is read dozens of times a session, so choreography would slow it down. (choreograph)

## Interaction

**Every decision is undoable until the course goes to Canvas, and the screen always says so.**
Why: Bevel promises "Stay in control of every change".

## Copy

**Bevel speaks in first person, plain and kind: say what happened, then what's needed. Never clinical, never a summary at the end.**
Why: MZ checks for "AI slop": the rhythm of three, and endings that sum up.
<!-- 2026-10-27, Lumeria: "kind, plain, never clinical"; "is this big sister energy level writing? or ai slop?" -->

**Lead with the story, not the number.** "1 is straight from your request; 3 need a look" beats "4 changes".
<!-- Lumeria: "lead with the story, not the number" -->

## Process

**Verify with screenshots at 1280×720 before calling anything done. Report fixes as a table.**
<!-- "always always verify before saying its done"; "form a table and let me know the issue and fix done" -->
