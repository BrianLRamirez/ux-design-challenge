# Notes

I designed for the instructional designer carrying out a professor's request. They come to the review asking "did Bevel do what I asked, and nothing else?" The visual rules are in `src/yours/DESIGN.md`, and every label lives in `src/yours/model/copy.ts`. Outside `src/yours`, I only narrowed the chat's message box to the width of the chat.

## Decisions

**The review stays in the chat as one card.** Today's modal covers the request the person is checking against. In the chat, the request sits right above the changes, and all four changes fit at 1280×720.

**One line per change, from a fixed set of words.** A row reads "Worth: 50 points · Due: Fri, Feb 12, 11:59 PM", next to a category chip (Assignment, Discussion, Page, Module) tinted like its icon, so the kinds of change tell apart at a glance. Every status, flag and button comes from one short list, so an engineer builds each state once and it works for any proposal. Transcript 1 showed a bare "8 changes" count confused people, so the header shows one mark per change, and each mark jumps to its row.

**Every change starts from the person's own words.** An open change quotes "You asked" first. Each value and sentence is tagged Requested, Related to Lab Report 1, or Added by Bevel. Nobody asked for "Email me for the link.", and the tag is how the person finds it.

**Text edits look like Google Docs suggestions**, because the persona edits in Docs every day. Only changed sentences show, with the old wording struck through on a light red highlight and the new wording on a light green one. Edits stay off Bevel blue, so blue only ever means something Bevel did on its own. Transcript 1 showed removed sentences get missed when the new page "looks fine on its own", so a removal always shows. The whole page is one click away.

**Approve, Not yet, Reject.** Designers in the brief held items back to check with faculty, so Not yet keeps a change in the card while the rest are saved. A change starts approved only when it's exactly what was asked. A guess, an added sentence or a delete needs a look first. Pressing Approve on a change with an open question takes you to the question and approves once it's answered.

**Guesses are marked, with both options.** "Due that Wednesday" could mean Feb 10 or Feb 3, so the details ask to "Confirm the date" and offer both on one line each. Bevel's pick and Added by Bevel share Bevel's blue, a sparkle and a one-time glint, so whatever Bevel decided alone looks the same. A closed row shows one flag with Bevel's mark, "Confirmation required", for anything Bevel needs a yes on. If the date it leans on changes later, the details say "Out of sync". The delete flag says "Permanent in Canvas", since a saved delete can still be undone in Bevel.

**Color only where it means something.** Bevel's sky blue covers normal states, and each kind of change keeps one tint for its icon and chip. Amber means this needs you. Red is only for Delete and Reject. Don't delete is blue because keeping the module is the safe choice.

**Saving says where it went.** People in the brief kept asking "have I sent anything to Canvas?" The footer reads "Saves in Bevel. Not sent to Canvas." After saving, the card becomes a record that opens with "Saved 3 changes" and "Not in Canvas yet", and any saved change can still be edited or undone.

**Motion explains what changed.** Opening a change grows its height, so the rows below glide down and nobody loses their place. The chosen option's chip slides to the new choice, so a decision reads as one thing changing. A saved row folds out of the card, and Undo folds it back in. A second click reverses any of it mid-way. With reduced motion on, only the fades remain.

**The decisions can leave Bevel.** Note for the professor copies the plan under fixed headings, open questions first. The record downloads as text with a timed history, for accreditation.

## How I checked it

- Read the whole brief and both transcripts, and listed every quirk in the data.
- Measured the layout at 1280×720 with every row closed and every row open.
- Ran 25 scripted flows after each round, including hold, undo after save, a guess going out of sync, and keyboard only.
- Stepped every animation frame by frame, on this machine and on a laptop, to catch jumps, gaps and scroll lurches.
- Scored each round on visual craft and on how well a designer new to agents could use it, then fixed that round's issues together.

## Trade-offs

- It uses more words than today's card, so rows start closed.
- There's no "approve all". Each change gets its own press, and Save names the total.
- Arrows move between options, and only Space, Enter or a click chooses, so nothing is deleted in passing.

## Data I handled on purpose

- Dates show in Central time, the course's zone, with the shift spelled out ("1 week later").
- The page edit says "replace", but only two sentences change, so only those show.
- The overview's Feb 5 to Feb 12 edit wasn't asked for. It follows the Lab Report date, so the two are checked against each other.
- The delete lists its three Fall 2026 items and says the spring items with the same names stay.

## With another day

- Have the agent return asked, related, added and guessed with each change.
- Test with designers on a messier batch, such as 20 changes or a long rewrite.
- Confirm whether deleting a Canvas module removes its items. Canvas usually keeps them, but the data says they go.
