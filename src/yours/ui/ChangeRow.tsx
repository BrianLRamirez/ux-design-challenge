import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  CornerDownRight,
  Eye,
  FileText,
  Link2,
  Check,
  ListChecks,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrashType,
} from './icons';
import { type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';
import { formatDayLong, formatDue } from '../model/format';
import {
  type ChangeView,
  type Choice,
  type DeleteView,
  type Decisions,
  type HunkView,
  type PageView,
  type SettingsView,
  beforeAfterText,
  effectiveSettings,
  keptHunks,
  needsALook,
  mismatchesFor,
  notMoving,
  openChecks,
  type Mismatch,
  settingLeft,
  leftSettings,
  leavesNothing,
  listJoin,
  staysAs,
  stillPhrase,
  summarize,
  guessShaky,
} from '../model/review';
import { CopyButton, DecisionControl, Flag, GHOST, KeepToggle, Note, Suggestion } from './parts';
import { WholePage } from './WholePage';

export interface RowProps {
  view: ChangeView;
  all: ChangeView[];
  decisions: Decisions;
  timezone: string;
  open: boolean;
  onToggleOpen: () => void;
  onChoice: (c: Choice) => void;
  onKeepHunk: (hunkId: string, kept: boolean) => void;
  onPick: (field: string, value: unknown) => void;
  /** Is another change going ahead? Undefined while undecided. */
  sourceOn: (changeId: string) => boolean | undefined;
  /** Already saved, and being adjusted: what's saved stands until the next save. */
  revising?: boolean;
  onCancelRevising?: () => void;
}

const ICONS = { Assignment: ClipboardList, Discussion: MessagesSquare };

export function ChangeRow(props: RowProps) {
  const { view, decisions, timezone, open, onToggleOpen, onChoice } = props;
  const choice = decisions.choice[view.id];
  const rejected = choice === 'reject';
  const isDelete = view.type === 'delete';
  const Icon = view.type === 'settings' ? ICONS[view.noun] : view.type === 'page' ? FileText : TrashType;
  const kindLabel =
    view.type === 'settings' ? `${view.noun} settings` : view.type === 'page' ? 'Page text' : 'Module';
  const uid = useId();

  return (
    <section
      data-change={view.id}
      aria-labelledby={`${uid}-title`}
      className={cn('scroll-mt-4 border-t transition-colors duration-200 first:border-t-0', isDelete && choice === 'approve' && 'bg-red-50/50', rejected && 'bg-neutral-50/80')}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        {/* The tile opens the row too, like the title: it's the biggest thing to aim at. Keyboard
            users get the title button, so this one stays out of the tab order. */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={onToggleOpen}
          className={cn(
            'bv-press flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg',
            isDelete ? (choice === 'approve' ? 'bg-red-100 text-red-600' : 'bg-neutral-100 text-neutral-600') : 'bg-primary-50 text-primary-700',
            rejected && 'bg-neutral-100 text-neutral-400',
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleOpen}
            aria-expanded={open}
            aria-controls={`${uid}-detail`}
            aria-describedby={`${uid}-summary`}
            className="group mt-1 flex w-fit max-w-full items-baseline gap-x-2 rounded-sm py-0.5 text-left"
          >
            <span
              id={`${uid}-title`}
              className={cn('text-sm font-semibold group-hover:underline group-hover:decoration-neutral-300 group-hover:underline-offset-2', rejected && 'text-muted-foreground')}
            >
              {view.type === 'delete' ? `Delete “${view.title}”` : view.title}
            </span>
            <span className="text-xs text-muted-foreground">{kindLabel}</span>
            <span className="inline-flex items-center gap-0.5 self-center text-xs text-primary-700">
              {open ? 'Hide' : 'Details'}
              <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
            </span>
          </button>
          <p id={`${uid}-summary`} className={cn('text-[13px] leading-5', rejected ? 'text-muted-foreground' : 'text-neutral-700')}>
            <span>{rejected ? staysAs(view, decisions, timezone) : summarize(view, decisions, timezone)}</span>
          </p>
          <RowFlags {...props} />
        </div>
        <div className="flex-shrink-0">
          <DecisionControl
            title={view.title}
            value={choice}
            onChange={onChoice}
            held={!!decisions.held?.[view.id] && !decisions.armed[view.id]}
            danger={isDelete}
            labels={isDelete ? { approve: 'Delete', reject: 'Don’t delete' } : { approve: 'Approve', reject: 'Reject' }}
            waiting={decisions.armed[view.id] ? openChecks(view, decisions).length : 0}
            noHold={props.revising}
          />
        </div>
      </div>

      {open && (
        <div id={`${uid}-detail`} className="bv-reveal max-w-[50rem] pr-4 pb-4 pl-[3.75rem]">
          {view.clause && <Asked clause={view.clause} />}
          {view.type === 'settings' && <SettingsDetail {...props} view={view} />}
          {view.type === 'page' && <PageDetail {...props} view={view} />}
          {view.type === 'delete' && <DeleteDetail {...props} view={view} />}
          <div className="mt-3 flex items-center justify-between gap-4">
            {/* What stays the same rides on this last line, so an open row holds three blocks. */}
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {view.type === 'settings' && view.published && (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                  Visible to students once it’s in Canvas
                </>
              )}
              {view.type === 'settings' && view.hunks.length === 0 && (
                <>
                  {view.published ? ' · ' : ''}
                  The {view.noun === 'Assignment' ? 'instructions stay' : 'discussion prompt stays'} the same
                </>
              )}
              {view.type === 'page' && view.body.sameStructure && (
                <>
                  <ListChecks className="h-3.5 w-3.5" aria-hidden />
                  Headings, lists and links stay the same
                </>
              )}
            </p>
            <CopyButton
              text={beforeAfterText(view, decisions, timezone, true, decisions.choice[view.id] !== undefined)}
              label={view.type === 'delete' ? 'Copy what’s deleted' : 'Copy before and after'}
            />
          </div>
        </div>
      )}
    </section>
  );
}

/** Flags under the summary: why this one wants a look, before anything is opened. */
function RowFlags({ view, all, decisions, timezone, sourceOn, revising, onCancelRevising, open, onToggleOpen }: RowProps) {
  const go = open ? undefined : onToggleOpen;
  const flags: ReactNode[] = [];
  if (view.type === 'settings' && view.interpretation) {
    const picked = decisions.picks[view.id]?.[view.interpretation.field];
    const leans = guessShaky(view, all, decisions)?.title;
    flags.push(
      leans ? (
        <Flag key="guess" tone="amber" onClick={go}>
          <CalendarClock className="h-3 w-3" aria-hidden />
          Check the due date: {leans}’s isn’t moving
        </Flag>
      ) : typeof picked === 'string' ? (
        <Flag key="guess" tone="slate">
          <CalendarClock className="h-3 w-3" aria-hidden />
          Due date confirmed: {formatDue(picked, timezone)}
        </Flag>
      ) : (
        <Flag key="guess" tone="amber" onClick={go}>
          <CalendarClock className="h-3 w-3" aria-hidden />
          Check the due date: I had to guess
        </Flag>
      ),
    );
  }
  if (view.type !== 'delete') {
    const kept = keptHunks(view, decisions);
    const added = kept.filter((h) => h.provenance.kind === 'unasked').length;
    const addedOpen = view.hunks.some((h) => h.provenance.kind === 'unasked' && !decisions.reviewed[h.hunk.id]);
    if (added > 0)
      flags.push(
        !addedOpen ? (
          <Flag key="added" tone="slate">
            <Sparkles className="h-3 w-3" aria-hidden />
            {added === 1 ? 'Using 1 sentence I added' : `Using ${added} sentences I added`}
          </Flag>
        ) : (
          <Flag key="added" tone="amber" onClick={go}>
            <Sparkles className="h-3 w-3" aria-hidden />
            {added === 1 ? 'Check 1 sentence I added' : `Check ${added} sentences I added`}
          </Flag>
        ),
      );
    const off = mismatchesFor(view, decisions, sourceOn);
    if (off.length > 0)
      flags.push(
        <Flag key="stale" tone="amber" onClick={go}>
          <AlertTriangle className="h-3 w-3" aria-hidden />
          {off.length === 1 ? '1 sentence out of step' : `${off.length} sentences out of step`} with{' '}
          {all.find((v) => v.id === off[0].sourceId)?.title ?? 'another change'}
        </Flag>,
      );
  }
  if (view.type === 'delete')
    flags.push(
      <Flag key="perm" tone="red">
        <AlertTriangle className="h-3 w-3" aria-hidden />
        Permanent once sent to Canvas
      </Flag>,
    );
  const left = leftSettings(view, decisions, timezone);
  if (decisions.choice[view.id] === 'approve' && leavesNothing(view, decisions))
    flags.push(
      <Flag key="empty" tone="amber">
        You’ve left everything as is, so saving changes nothing here
      </Flag>,
    );
  else if (left.length > 0 && decisions.choice[view.id] === 'approve')
    flags.push(
      <Flag key="left" tone="slate">
        Approved, {listJoin(left.map(stillPhrase))}
      </Flag>,
    );
  else if (!revising && flags.length === 0 && view.type !== 'delete' && needsALook(view).length === 0 && decisions.choice[view.id] === 'approve') {
    // Said plainly when the change goes a little past the request, so "matches" never hides a rewording.
    const reworded = keptHunks(view, decisions).some((h) => h.provenance.kind === 'follows');
    const extra = view.type === 'settings' ? (view.noun === 'Assignment' ? 'reworded instructions' : 'a reworded prompt') : 'a sentence to match';
    flags.push(
      <Flag key="ready" tone="slate">
        <Check className="h-3 w-3" aria-hidden />
        {reworded ? `Your request, plus ${extra}` : 'Matches your request'}
      </Flag>,
    );
  }
  if (revising)
    // Cancel sits here too, since adjusting scrolls the card's header out of view.
    flags.push(
      <Flag key="revising" tone="slate">
        <Check className="h-3 w-3" aria-hidden />
        Saved. What you change here replaces it when you save again.
        <button type="button" onClick={onCancelRevising} className={cn(GHOST, '-my-0.5 mx-0 ml-0.5 font-medium text-primary-700 hover:text-primary-900')}>
          Cancel
        </button>
      </Flag>,
    );
  // Open, the details say all of this; only the adjusting note (with its Cancel) stays.
  const shown = open || decisions.choice[view.id] === 'reject' ? flags.filter((f) => (f as { key?: string }).key === 'revising') : flags;
  // A closed row keeps its flag line even when it's empty, so choosing never moves the row's
  // controls out from under the pointer.
  if (shown.length === 0) return open ? null : <div className="mt-1 h-6" aria-hidden />;
  return (
    <div className="mt-1 flex min-h-6 flex-wrap items-center gap-1.5">
      {shown}
    </div>
  );
}

function Asked({ clause }: { clause: string }) {
  return (
    <figure className="mb-3 border-l-2 border-primary-300 pl-2.5">
      <figcaption className="text-xs font-medium text-neutral-500">You asked</figcaption>
      <blockquote className="text-[13px] leading-5 text-neutral-600 italic">“{clause}”</blockquote>
    </figure>
  );
}

function SettingsDetail({ view, all, decisions, timezone, onKeepHunk, onPick, sourceOn }: RowProps & { view: SettingsView }) {
  const lines = effectiveSettings(view, decisions, timezone);
  const proposed = effectiveSettings(view, { ...decisions, picks: {} }, timezone);
  const rejected = decisions.choice[view.id] === 'reject';
  const fieldTo = (f: string) => view.change.fieldChanges.find((c) => c.field === f)?.to;
  const fieldFrom = (f: string) => view.change.fieldChanges.find((c) => c.field === f)?.from;
  return (
    <div className="space-y-3">
      <table className="w-full table-fixed overflow-hidden rounded-xl text-[13px] leading-5 ring-1 ring-border">
        <thead className="text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-24 px-3 py-2 font-medium">Setting</th>
            <th scope="col" className="w-40 px-3 py-2 font-medium">Now</th>
            <th scope="col" className="px-3 py-2 font-medium">{rejected ? 'Stays' : 'After you save'}</th>
            {!rejected && (
              <th scope="col" className="w-48 px-3 py-2 text-right font-medium">
                <span className="sr-only">Keep or leave this setting</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {lines.map((s) => {
            const left = settingLeft(view, decisions, s.field);
            const asked = proposed.find((p) => p.field === s.field);
            const own = view.interpretation?.field === s.field;
            // A guess isn't a fact yet: show it muted, marked as a guess, until a date is picked.
            const guess = own && !(s.field in (decisions.picks[view.id] ?? {}));
            return (
              <tr key={s.field} className="h-10 border-t">
                <th scope="row" className="px-3 py-2 text-left font-normal text-muted-foreground">{s.label}</th>
                <td className="px-3 py-2 text-neutral-500">{s.before}</td>
                <td className={cn('px-3 py-2 font-medium', (rejected || left) && 'font-normal text-muted-foreground')}>
                  {rejected ? s.before : left ? (
                    <>
                      Stays as it is
                      {/* Date only, on one line: the time never changes, and a wrap here would move the row. */}
                      <span className="ml-2 text-xs whitespace-nowrap">
                        I suggested <s className="decoration-neutral-400">{asked?.after.replace(/, \d{1,2}:\d{2}\s?[AP]M$/, '')}</s>
                      </span>
                    </>
                  ) : guess ? (
                    <>
                      <span className="font-normal text-neutral-600">{s.after}</span>
                      <span className="ml-2 text-xs font-normal text-amber-800">My guess</span>
                    </>
                  ) : (
                    s.after
                  )}
                  {s.note && !rejected && !left && <span className="ml-2 text-xs font-normal text-muted-foreground">{s.note}</span>}
                </td>
                {!rejected && (
                  <td className="px-3 py-1.5">
                    {own ? (
                      null
                    ) : (
                      <div className="flex justify-end">
                        <KeepToggle kept={!left} onChange={(k) => onPick(s.field, k ? fieldTo(s.field) : fieldFrom(s.field))} />
                      </div>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {view.interpretation && <Interpretation view={view} all={all} decisions={decisions} timezone={timezone} onPick={onPick} />}

      {!rejected && settingLeft(view, decisions, 'submission_types') && keptHunks(view, decisions).length > 0 && (
        <Note tone="amber" Icon={AlertTriangle} label="The instructions no longer match.">
          You kept the old way to submit, but the reworded instructions below still describe the new one.{' '}
          <button
            type="button"
            onClick={() => keptHunks(view, decisions).forEach((h) => onKeepHunk(h.hunk.id, false))}
            className="bv-press font-medium underline underline-offset-2"
          >
            Leave the instructions as is too
          </button>
        </Note>
      )}

      {view.hunks.length > 0 ? (
        <Sentences
          heading={view.noun === 'Assignment' ? 'Instructions students read' : 'Prompt students read'}
          view={view}
          all={all}
          decisions={decisions}
          onKeep={onKeepHunk}
          sourceOn={sourceOn}
          timezone={timezone}
        />
      ) : null}

    </div>
  );
}

function Interpretation({
  view,
  all,
  decisions,
  timezone,
  onPick,
}: {
  view: SettingsView;
  all: ChangeView[];
  decisions: Decisions;
  timezone: string;
  onPick: (field: string, value: unknown) => void;
}) {
  const note = view.interpretation;
  if (!note) return null;
  const agentValue = view.change.fieldChanges.find((f) => f.field === note.field)?.to as string;
  const confirmed = note.field in (decisions.picks[view.id] ?? {});
  const armed = !!decisions.armed[view.id];
  const picked = (decisions.picks[view.id]?.[note.field] as string | undefined) ?? agentValue;
  const options = [
    { value: agentValue, why: note.why, short: note.short, shortIfStays: note.shortIfStays, mine: true },
    ...note.alternatives.map((a) => ({ ...a, mine: false })),
  ];
  // My guess leans on Lab Report 1's new date. If that date isn't moving, say so.
  const base = all.find((v) => v.id === note.dependsOn);
  const baseStays =
    base?.type === 'settings' && (decisions.choice[base.id] !== 'approve' || settingLeft(base, decisions, 'due_at'))
      ? effectiveSettings(base, decisions, timezone).find((s) => s.field === 'due_at')?.before
      : undefined;
  // Confirmed or not, a guess whose reason is gone needs another look.
  const shaky = !!guessShaky(view, all, decisions);
  return (
    <div data-check={!confirmed || shaky || undefined}>
      <Note
        tone={confirmed && !shaky ? 'slate' : 'amber'}
        Icon={CalendarClock}
        label={
          shaky && confirmed
            ? `${base!.title}’s date isn’t moving, so check this date`
            : !confirmed
              ? `I had to guess what “${note.quote}” means`
              : picked === agentValue
                ? 'You confirmed my guess'
                : `You picked a different date. My guess was ${formatDayLong(agentValue, timezone)}.`
        }
      >
        {/* Why first, then what to do. */}
        {baseStays && (
          <p className="mb-1 font-medium">
            {shaky && confirmed
            ? `It stays ${baseStays}, so the earlier Wednesday may fit better.`
            : `${base!.title}’s due date isn’t moving for now (it stays ${baseStays}), so the earlier Wednesday may fit better.`}
          </p>
        )}
        <p>
          {confirmed
            ? shaky
              ? 'Keep it, or switch to the earlier Wednesday:'
              : 'You can still change it:'
            : armed
              ? 'Pick the one the professor meant and I’ll approve this.'
              : 'Pick the one the professor meant.'}
        </p>
        <div
          className="mt-2 grid grid-cols-2 gap-2"
          role="radiogroup"
          aria-label="Due date for the discussion"
          onKeyDown={(e) => {
            const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            // Like the Approve / Not yet / Reject control: arrows only move focus. Confirming a
            // date can approve the change, so it takes a deliberate Space, Enter or click.
            const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
            const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
            buttons[Math.min(Math.max(at + step, 0), buttons.length - 1)]?.focus();
          }}
        >
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              tabIndex={(confirmed ? picked === o.value : o.mine) ? 0 : -1}
              aria-checked={confirmed && picked === o.value}
              onClick={() => onPick(note.field, o.value)}
              className={cn(
                'bv-press flex min-h-12 flex-col justify-start rounded-lg border px-2.5 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-primary-500',
                confirmed && picked === o.value
                  ? 'border-neutral-300 bg-white shadow-sm ring-1 ring-neutral-300'
                  : confirmed
                    ? 'border-border bg-white hover:border-neutral-400'
                    : 'border-amber-300 bg-white hover:border-amber-500',
              )}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-900">
                {confirmed && picked === o.value && <Check className="h-3.5 w-3.5 text-primary-700" aria-hidden />}
                {formatDue(o.value, timezone)}
              </span>
              <span className="block text-xs text-neutral-600">
                {o.mine ? `My guess · ${baseStays ? o.shortIfStays : o.short}` : baseStays ? o.shortIfStays : o.short}
              </span>
            </button>
          ))}
        </div>
      </Note>
    </div>
  );
}

/** The changed sentences of a body, each with where it came from and keep / leave as is. */
function Sentences({
  heading,
  view,
  all,
  decisions,
  onKeep,
  sourceOn,
  timezone,
}: {
  timezone: string;
  sourceOn: RowProps['sourceOn'];
  heading?: string;
  view: SettingsView | PageView;
  all: ChangeView[];
  decisions: Decisions;
  onKeep: (id: string, kept: boolean) => void;
}) {
  const rejected = decisions.choice[view.id] === 'reject';
  const off = new Map(mismatchesFor(view, decisions, sourceOn, !rejected).map((m) => [m.hunk.hunk.id, m]));
  return (
    <div className="overflow-hidden rounded-xl ring-1 ring-border">
      {heading && (
        <p className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">{heading}</p>
      )}
      <ul className="divide-y bg-white">
        {view.hunks.map((h) => (
          <SentenceRow
            key={h.hunk.id}
            h={h}
            kept={!rejected && !decisions.undone[h.hunk.id]}
            rejected={rejected}
            mismatch={off.get(h.hunk.id)}
            reviewed={!!decisions.reviewed[h.hunk.id]}
            followsTitle={followsTitle(h, all)}
            staleWhy={off.get(h.hunk.id) ? cap(notMoving(all, decisions, off.get(h.hunk.id)!.sourceId, timezone)) : undefined}
            onKeep={(k) => onKeep(h.hunk.id, k)}
          />
        ))}
      </ul>
    </div>
  );
}

function SentenceRow({
  h,
  kept,
  mismatch,
  followsTitle,
  onKeep,
  reviewed,
  rejected,
  staleWhy,
}: {
  staleWhy?: string;
  /** The whole change is turned down: every sentence stays, nothing to choose here. */
  rejected: boolean;
  reviewed: boolean;
  h: HunkView;
  kept: boolean;
  mismatch?: Mismatch;
  followsTitle?: string;
  onKeep: (kept: boolean) => void;
}) {
  return (
    <li className="px-3 py-2.5" data-check={(h.provenance.kind === 'unasked' && !reviewed) || undefined}>
      {/* The caption sits above, so the toggle lines up with the sentence it answers. */}
      {h.hunk.section && <p className="text-xs text-muted-foreground">Under “{h.hunk.section}”</p>}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {kept ? (
            <>
              <p className="text-[14px] leading-6">
                <Suggestion before={h.hunk.before} after={h.hunk.after} />
              </p>
              <Origin h={h} reviewed={reviewed} stale={mismatch?.kind === 'stale'} source={followsTitle} />
            </>
          ) : (
            <>
              {h.hunk.before && <p className="text-[14px] leading-6">{h.hunk.before}</p>}
              <p className="mt-1 text-xs text-neutral-600">
                {rejected ? 'You rejected this change, so this ' : ''}
                {h.hunk.before ? (rejected ? 'stays as it is. I suggested: ' : 'Stays as it is. I suggested: ') : rejected ? 'isn’t added. I suggested: ' : 'Not added. I suggested: '}
                <del className="decoration-neutral-400">{h.hunk.after}</del>
              </p>
            </>
          )}
          {mismatch && (
            <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 font-medium text-amber-800">
              <AlertTriangle className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
              {/* Text and its fix wrap together, so a second line starts under the text, not the icon. */}
              <span>
                {mismatch.kind === 'stale'
                  ? `${staleWhy ?? 'The change this goes with isn’t happening'}, so this would be wrong.`
                  : `${followsTitle ?? 'The change this goes with'} is changing, so this would be out of date.`}{' '}
                {!rejected && (
                  <button
                    type="button"
                    onClick={() => onKeep(mismatch.kind === 'missing')}
                    className="underline underline-offset-2 hover:text-amber-950"
                  >
                    {mismatch.kind === 'stale' ? 'Leave this sentence as is' : 'Update this sentence too'}
                  </button>
                )}
              </span>
            </p>
          )}
        </div>
        {!rejected && (
          // The toggle is 28px against a 24px line; lifting it 2px centres it on the first line.
          <div className="-mt-0.5 flex-shrink-0">
            <KeepToggle
              kept={kept}
              onChange={onKeep}
              undecided={h.provenance.kind === 'unasked' && !reviewed}
              labels={h.hunk.before ? undefined : ['Add it', 'Don’t add']}
            />
          </div>
        )}
      </div>
    </li>
  );
}

function Origin({ h, reviewed, stale, source }: { h: HunkView; reviewed: boolean; stale?: boolean; source?: string }) {
  const p = h.provenance;
  if (p.kind === 'asked')
    return (
      <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-neutral-500">
        <CornerDownRight className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        From your request
      </p>
    );
  if (p.kind === 'follows')
    return (
      <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-neutral-600">
        <Link2 className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        {/* Out of step, "matches" would contradict the warning below: say what it was written for. */}
        {stale ? `Follows my suggestion for ${source ?? 'another change'}` : `Follows your request · ${p.short}`}
      </p>
    );
  if (reviewed)
    return (
      <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-neutral-600">
        <Sparkles className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        I added this, and you chose to keep it.
      </p>
    );
  return (
    <p className="mt-1 flex items-start gap-1.5 text-xs leading-5 font-medium text-amber-800">
      <Sparkles className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" aria-hidden />
      I added this; you didn’t ask for it. Add it, or leave the page as it was?
    </p>
  );
}

function followsTitle(h: HunkView, all: ChangeView[]): string | undefined {
  const p = h.provenance;
  return p.kind === 'follows' ? all.find((v) => v.id === p.changeId)?.title : undefined;
}

function PageDetail({ view, all, decisions, onKeepHunk, sourceOn, timezone }: RowProps & { view: PageView }) {
  return (
    <div className="space-y-3">
      <Sentences view={view} all={all} decisions={decisions} onKeep={onKeepHunk} sourceOn={sourceOn} timezone={timezone} />
      <WholePage view={view} decisions={decisions} />
    </div>
  );
}

function DeleteDetail({ view }: RowProps & { view: DeleteView }) {
  const items = view.change.items;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl bg-white ring-1 ring-red-200">
        <p className="border-b border-red-100 bg-red-50/60 px-3 py-1.5 text-xs font-medium text-red-800">
          Deleted with the module
        </p>
        <ul className="divide-y divide-red-50">
          {items.map((item) => {
            const m = item.title.match(/^(.*?)(\s*\(.*\))?$/);
            return (
              <li key={item.title} className="flex items-start gap-2 px-3 py-1.5 text-[13px] leading-5">
                <Trash2 className="mt-[3px] h-3.5 w-3.5 flex-shrink-0 text-red-400" aria-hidden />
                <span>
                  {m?.[1]}
                  {m?.[2] && <strong className="font-medium">{m[2]}</strong>}
                </span>
                <span className="ml-auto text-xs leading-5 text-muted-foreground capitalize">{item.type}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {view.namesakes.length > 0 && (
        <p className="flex items-start gap-1.5 text-xs text-neutral-700 [&_svg]:text-primary-600">
          <ShieldCheck className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden />
          <span>
            <strong className="font-medium">Your spring {view.namesakes.join(' and ')} aren’t touched.</strong> They have
            similar names, but they’re in Week 3: Experimental Design and are the ones being updated above.
          </span>
        </p>
      )}
      <p className="flex items-start gap-1.5 text-xs text-red-800">
        <AlertTriangle className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        <span>
          <strong className="font-medium">Can’t be undone once sent.</strong> Work students handed in to these goes too.
        </span>
      </p>
    </div>
  );
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
