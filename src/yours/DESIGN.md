# DESIGN.md

Rules for the review card in `src/yours`, each with its reason. Colors and type come from Bevel's
tokens in `src/index.css`.

## Surfaces

**Cards stay flat: one 1px neutral border, no gradients, and four equal corners. The brand lives in the Bevel mark and the voice, not in the card's shape.**
Why: depth and translucency are kept for things that float over content.

**The card body is #fdfdfd, a hair off the white page: just enough to read as its own surface, never grey enough to compete with the `muted` control fill. White panels inside it then sit one level up.**
Why: the card should read as its own object in the chat, with the smallest possible step from the page.

**The card's header sits on a flat `primary-50` band with a `primary-100` rule under it. It is the only tinted strip on the card, and the receipt's header matches it.**
Why: the header is the level above the rows (what this batch is, and how far along you are), so it reads as its own layer. It stays flat and in the one hue family.

**Four levels of container, each one step smaller in radius, all on a 4px grid:**

| Level | What | Radius | Surface |
| --- | --- | --- | --- |
| 1 | The card, the message box | 16 | #fdfdfd, 1px neutral-300 border |
| 2 | Panels inside a row: settings table, sentences, whole page, notes, record detail | 12 | White, 1px border-border; only an attention note gets a tint |
| 3 | Controls: buttons, segmented controls, date choices, type icons | 8 | Muted fill or white |
| 4 | Segments inside a control, inline marks, category chips | 4 | White chip with a thin ring, or the category's tint |

Pills (the "waiting on you" flags) are 24px tall with a 12px radius. A segmented control's inset is 4px (3px padding plus its 1px border), so its 8px corner and the 4px segment inside stay concentric. Segments sit 4px apart in every segmented control and toggle (decision, keep or leave, whole page view), so a hovered option's fill never touches the chosen chip.
Why: you can tell what holds what from its corners alone.

**Progress reads like a to-do list: one mark per change, in row order, and "N of 4 decided". No legend of colored dots.**
Each mark is the state's icon (Approved, Marked for deletion, Rejected, Held, Undecided) and jumps to its row; its tooltip is the change's title.
Why: "1 to save · 3 not decided" made people decode two counts and then hunt for the rows. A to-do list shows the same thing at a glance.

**The footer is one line and the buttons. Anything else in it must need a fix.**
Why: the footer sits next to Save, so every word there competes with the decision.

**Segmented options preview themselves on hover: a white chip with a thin ring, tinted in the color that choice would take. Pressing scales to 0.97; there is no grey pressed state.**

**One icon family: Phosphor. Bold weight for glyphs in text, duotone for the change-type icons.**
Why: the stock line icons read thin and generic next to 12 and 13px text.

**Open details sit inside the row, in at most three blocks: what you asked, what changes, what Bevel needs from you.**
Why: more than that reads as a wall. Reviewers counted six stacked blocks on one open row.

**Date options are one line each and the same height.** Bevel's pick sits at the right of its option; nothing else is added under a date.
Why: a second line on one option left an empty gap in the other.

## Color

**One hue family (Bevel's sky `primary-*`) for everything that's normal. One attention color, amber, only for "this needs you". Red only for deletion and Reject. The category tints below are the one exception.**
Why: color should mean something. When five colors share a card, none of them stands out.

**Settled facts are plain text, not pills.** Pills are only for what needs a decision.
Why: a pill asks for attention. A fact that's already true shouldn't.

**Every segmented control looks the same: the chosen option is a raised chip with a thin ring, in medium weight; the rest are muted text.** Approve fills with the primary color. Reject settles in light red, and Don't delete in light sky, because keeping the module is the safe choice.
Why: one pattern to learn. A pale chosen state didn't read as chosen.

**Whatever Bevel decided on its own is Bevel blue with a sparkle: Bevel's pick on a date, Added by Bevel on a sentence, and the Bevel mark on the Confirmation required flag.**
Why: one look for "Bevel did this", so the person learns it once.

**Edits in text are grey and black.** Removed words are neutral-500 with a strikethrough (4.7:1 on the card). Added words are near-black on a light stone highlight. Both stay inside the sentence.
Why: in blue, the edits matched Bevel's pick and Added by Bevel, so Bevel's own additions got lost among them. Red and green would read as Reject and success, and amber, violet and teal already mean something here. Strikethrough and highlight carry the change on their own, the way a printed track-changes copy does.

**Each category has its own tint: Assignment sky, Discussion violet, Page teal, Module neutral.**
The icon tile and the chip after the title share it (50 background, 700 text), so the two read as one
label. A rejected row goes grey, and a module turns red once Delete is chosen.
Why: the person tells the kinds of change apart at a glance, the way Bevel's own list tags them.

## Typography

**Bevel's system sans. Three sizes on the card: 14 for content, 13 for summaries, 12 for meta. Weight 600 only for titles and the Save button; 500 for emphasis inside text and for chosen options.**
Why: a clear hierarchy without a new font.

**Sentence case everywhere, no uppercase labels.**
Why: uppercase micro-labels read as generic dashboard chrome.

## Spacing & layout

**Nothing moves when state changes.** Buttons keep their width, and rows don't reflow when a choice is made.
Why: the person should never lose their place.

**Leave room.** At least 12px between blocks inside a row and 16px of padding on the card edge.

## Motion

**Ease-out `cubic-bezier(0.23,1,0.32,1)`, under 300ms, as CSS transitions so a second click reverses from where it is. Opacity only under reduced motion.** The one longer animation is the glint, which is decorative, plays once and never blocks anything.
Why: motion confirms an action and never delays one.

**One entrance per container, no staggered lists in the card.**
Why: the card is read dozens of times a session, so choreography would slow it down.

Each animation has one job:

| What moves | How | Why |
| --- | --- | --- |
| Details, whole page, record, history | Measured height grows in 300ms on the iOS sheet curve `cubic-bezier(0.32,0.72,0,1)` and closes in 220ms. The content fades and drops 6px into place with it. A closed row's flag line folds away in step | Rows below glide down, so you keep your place. Nothing shrinks first, so the chat never jolts. Closing is quicker because you're done with it |
| Chosen option's chip | Slides to the new choice in 200ms and changes color on the way. Approve pressed with a question still open slides there too, in a light tint, and fills once it's answered | One chip moving reads as one decision changing |
| Progress mark, flag | Settles in from 90% in 160ms when its state changes, and a flag that no longer applies fades out in 160ms | Shows the same thing updating, without anything shifting |
| A saved row, the whole card once everything is saved, history | Folds closed or open on the same height curve as details. Anything taller than 400px folds over 300ms on a softer ease-out, `cubic-bezier(0.25,0.46,0.45,0.94)` | A saved row leaves the card where you can see it go, and Undo brings it back the same way. The softer curve keeps the record from racing up when the whole card folds |
| The chat's scroll | Glides 300ms on the same sheet curve as the height. It grows with a row that opens low, and waits for anything folding above to finish first. Scrolling by hand stops it | Whatever you opened or saved lands fully in view, and the chat never lurches past it and back |
| Bevel's pick, Added by Bevel | Bevel blue with a sparkle. A light glint crosses the words once, 1.1s ease-out, when they appear and again on hover, never on a loop | Marks what Bevel decided on its own, without anything moving while you read |
| Buttons | Scale to 0.97 on press | Confirms the press |
| Mark tooltips | Wait 300ms the first time, then show at once along the row | No flashing on a passing cursor, no waiting once you're reading |
| A new card | Rises 6px and fades in over 240ms | Shows where the reply came in |

Nothing moves on arrow keys, and nothing staggers.

## Interaction

**Every decision is undoable until the course goes to Canvas, and the screen always says so.**
Why: Bevel promises "Stay in control of every change".

**Approve never skips a question.** On a change with an open question, Approve replaces any earlier choice, opens the row, brings the question into view and waits in a light tint. Answering it fills Approve in.
Why: a guess or an added sentence gets a yes from the person, never by default.

**Only one option is ever chosen.** Every choice, including Approve waiting on a question, is the same sliding chip.

**Arrows move focus between options; only Space, Enter or a click chooses.**
Why: approving can confirm a guess or mark a deletion, so it shouldn't happen in passing.

**Anything clickable shows the hand cursor.** Every button, option and link in the review, open or closed.

## Copy

**One fixed vocabulary, in `model/copy.ts`. No sentence is written for one particular change.**
Labels are fixed; the only things filled in are data the API returns (a title, a field label, a value,
a quote from the request). An engineer codes each state once and it covers any proposal.

| Kind | Labels | Where |
|---|---|---|
| Status | Approved · Marked for deletion · Rejected · Kept · Held · Undecided · Saved · Undone · Dismissed · Editing | Mark labels, record, history, note |
| Flag (row) | Confirmation required (with Bevel's mark, for any guess, added sentence or out-of-sync value) · Permanent in Canvas · Partly approved · Nothing left to change · Editing a saved change | Under the row summary. Amber asks and opens the row, where the details say what to confirm; slate tells; red only for Permanent in Canvas |
| Tag | Requested · Related to *title* · Added by Bevel · Bevel's pick · Confirmed · Unchanged · Not applied · Not affected · Deleted with the module | On a value or a sentence, and in brackets in exported text |
| Kind | Assignment · Discussion · Page · Module | A chip after the row title, tinted like the row's icon tile |
| Heading (inside details) | Confirm the date · Out of sync with *title* · Confirmed | On the note that holds the question |
| Action | Approve · Not yet · Reject · Delete · Don't delete · Use this · Leave as is · Add it · Don't add · Update too · Leave as is too · Edit · Undo · Redo · Reopen · Cancel · Save *n* changes · Dismiss · Copy before and after · Note for the professor · Copy record · Download record · Details / Hide · History (*n*) / Hide history · Whole page | Buttons |
| Line | Saves in Bevel. Not sent to Canvas. · Nothing to save yet · Not in Canvas yet · You asked · *n* of *n* decided · All decided | Footer, record header, request quote, progress count |
| Heading | Saved *n* changes · No changes saved | Record header, with a check when anything saved; time, Canvas state and course sit under it |

**Templates, not prose.** Row summary: `Label: value · Label: value`; text changes: `n edits · n additions`.
History: `Status: titles · Status: titles`. Exported text: `Title · Label: before → after [Tag]`,
under fixed headings (To confirm, Changes, Not changing).

**Tooltips name the thing, nothing more.** A progress mark's tooltip is the change's title; the icon says the state.
