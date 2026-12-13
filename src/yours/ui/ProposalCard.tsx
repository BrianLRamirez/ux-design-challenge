import { type IconType, StateApproved, StateDeleting, StateHeld, StateLeft, StateOpen, Trash2 } from './icons';
import { cn } from '@/lib/cn';
import { plural, timezoneName } from '../model/format';
import { type ChangeView, type Choice, type Decisions, initialDecisions, leavesNothing, listJoin, mismatchesFor, needsALook, notMoving, professorNote, saveLabel, tally } from '../model/review';
import { changedPhrase } from '../model/textDiff';
import { ChangeRow } from './ChangeRow';
import { BevelCard, BevelMark, CopyButton } from './parts';

interface Props {
  title: string;
  course: string;
  timezone: string;
  views: ChangeView[];
  all: ChangeView[];
  decisions: Decisions;
  open: Set<string>;
  /** True once some of the batch has been saved and these are the ones held back. */
  leftover: boolean;
  /** Saved changes the person is adjusting. */
  revising: string[];
  onCancelRevising: () => void;
  onToggleOpen: (id: string) => void;
  onChoice: (id: string, c: Choice) => void;
  onKeepHunk: (hunkId: string, kept: boolean) => void;
  onPick: (id: string, field: string, value: unknown) => void;
  onSave: () => void;
  onDismiss: () => void;
  onKeepOnly: (changeId: string, hunkId: string) => void;
  sourceOn: (changeId: string) => boolean | undefined;
  /** Changes already saved (and not being adjusted): an edit here can put them out of step. */
  saved: ChangeView[];
  /** Bring a saved change back into this card to adjust it. */
  onRevise: (id: string) => void;
}

export function ProposalCard(p: Props) {
  const t = tally(p.views, p.decisions);
  const editing = p.revising.length > 0 && p.revising.length === p.views.length;
  const courseCode = p.course.split(':')[0];
  const off = p.views
    .filter((v) => p.decisions.choice[v.id] !== undefined)
    .flatMap((v) =>
      mismatchesFor(v, p.decisions, p.sourceOn, p.decisions.choice[v.id] === 'approve').map((m) => ({ ...m, view: v })),
    );
  const savedOff = p.saved.flatMap((v) => mismatchesFor(v, p.decisions, p.sourceOn, true).map((m) => ({ ...m, view: v })));
  // Bevel's first read holds until the person decides something; then the line counts what's left.
  const start = initialDecisions(p.views).choice;
  const fresh = p.views.every((v) => p.decisions.choice[v.id] === start[v.id]);
  const canFinish = t.edits + t.deletes + t.skipped + t.kept > 0;
  return (
    <BevelCard>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b py-3 pr-4 pl-6">
        <div className="flex items-center gap-3">
          <BevelMark className="h-5 w-5 text-primary-700" />
          <div>
            <h3 className="text-sm font-semibold">
              {editing ? 'Adjusting what you saved' : p.leftover ? (t.undecided === 0 ? 'Ready to save' : 'Still waiting on you') : p.title}
            </h3>
            <p className="text-xs text-muted-foreground">
              {p.revising.length > 0 ? (
                <>
                  {editing || t.undecided === 0 ? '' : `${plural(t.undecided, 'change')} still to decide. `}
                  {editing ? 'What you saved stands until you save again.' : `Your saved ${listJoin(p.views.filter((v) => p.revising.includes(v.id)).map((v) => v.title))} stands until you save again.`}{' '}
                  <button type="button" onClick={p.onCancelRevising} className="bv-press font-medium text-primary-700 underline underline-offset-2 hover:text-primary-900">
                    Cancel and keep it as saved
                  </button>
                </>
              ) : p.leftover
                ? t.undecided > 0
                  ? `${plural(t.undecided, 'change')} waiting on you.`
                  : 'You’ve decided these. Save when you’re ready.'
                : `${courseCode} · ${fresh && t.undecided > 0 ? readyLine(p.views) : `times in ${timezoneName(p.timezone).replace(/ time$/, '')}`}`}
            </p>
          </div>
        </div>
        <Progress views={p.views} decisions={p.decisions} open={p.open} onToggleOpen={p.onToggleOpen} />
      </header>

      <div>
        {p.views.map((view) => (
          <ChangeRow
            key={view.id}
            view={view}
            all={p.all}
            decisions={p.decisions}
            timezone={p.timezone}
            open={p.open.has(view.id)}
            onToggleOpen={() => p.onToggleOpen(view.id)}
            onChoice={(c) => p.onChoice(view.id, c)}
            onKeepHunk={p.onKeepHunk}
            onPick={(field, value) => p.onPick(view.id, field, value)}
            sourceOn={p.sourceOn}
            revising={p.revising.includes(view.id)}
            onCancelRevising={p.onCancelRevising}
          />
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-3">
        <div className="min-w-0 flex-1 basis-96 text-xs leading-relaxed text-neutral-600">
          {/* One line: the only thing Save needs explaining is where it goes. */}
          <p>Saves in Bevel. Students see nothing until you send {courseCode} to Canvas.</p>
          {savedOff.map((m) => (
            <p key={m.hunk.hunk.id} className="font-medium text-amber-800">
              {m.kind === 'stale'
                ? `Saving this leaves ${m.view.title} saying “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'after')}”, but ${notMoving(p.all, p.decisions, m.sourceId, p.timezone)}.`
                : `${m.view.title} still says “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'before')}”, which this changes.`}{' '}
              <button type="button" onClick={() => p.onRevise(m.view.id)} className="underline underline-offset-2 hover:text-amber-950">
                Adjust {m.view.title} too
              </button>
            </p>
          ))}
          {/* Out-of-step sentences inside a row are flagged on the row; only fixes that reach across rows show here. */}
          {off.filter((m) => m.whole).map((m) => {
            const source = p.all.find((v) => v.id === m.sourceId)?.title ?? 'another change';
            return (
              <p key={m.hunk.hunk.id} className="font-medium text-amber-800">
                {m.kind === 'stale'
                  ? `${m.view.title} would say “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'after')}”, but ${notMoving(p.all, p.decisions, m.sourceId, p.timezone)}.`
                  : `${m.view.title} would still say “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'before')}”, but ${source} is changing.`}{' '}
                <button
                  type="button"
                  onClick={() =>
                    m.whole ? p.onKeepOnly(m.view.id, m.hunk.hunk.id) : p.onKeepHunk(m.hunk.hunk.id, m.kind === 'missing')
                  }
                  className="underline underline-offset-2 hover:text-amber-950"
                >
                  {m.kind === 'stale' ? 'Leave that sentence as is' : m.whole ? `Approve only that sentence on ${m.view.title}` : 'Update that sentence too'}
                </button>
              </p>
            );
          })}
        </div>
        <div className="ml-auto flex flex-shrink-0 items-center gap-2">
          <CopyButton
            text={professorNote(p.all.filter((v) => p.views.includes(v) || p.saved.includes(v)), p.decisions, p.course, p.timezone, p.all.filter((v) => !p.views.includes(v) && !p.saved.includes(v)))}
            label="Note for the professor"
            className="mr-1 h-8 rounded-lg px-2 hover:bg-muted"
          />
          {t.undecided > 0 && (
          <button
              type="button"
              onClick={p.onDismiss}
              className="bv-press h-8 rounded-lg px-3 text-xs text-neutral-600 hover:bg-muted hover:text-foreground"
            >
              {t.undecided < p.views.length ? 'Dismiss the rest' : 'Dismiss'}
            </button>
          )}
          {/* Save stays in place when there's nothing to save yet, so the footer doesn't jump. */}
          {!canFinish && (
            <span id="bv-save-hint" className="sr-only">
              {p.views.length === 1 && p.views[0].type === 'delete'
                ? 'Choose Delete or Don’t delete first'
                : p.views.length === 1
                  ? `Approve or reject ${p.views[0].title} first`
                  : 'Decide on a change first'}
            </span>
          )}
          <button
            type="button"
            onClick={p.onSave}
            disabled={!canFinish}
            aria-describedby={canFinish ? undefined : 'bv-save-hint'}
            className={cn(
              'bv-press inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500',
              t.edits > 0 || t.deletes > 0 || !canFinish
                ? 'bg-primary-700 text-white hover:bg-primary-800'
                : 'bg-neutral-800 text-white hover:bg-neutral-900',
            )}
          >
            {t.deletes > 0 && <Trash2 className="h-3.5 w-3.5 text-red-200" aria-hidden />}
            {canFinish ? saveLabel(t) : 'Save'}
          </button>
        </div>
      </footer>
    </BevelCard>
  );
}

/** Bevel's own read of the batch: what it's sure of, and what it needs from you. */
function readyLine(views: ChangeView[]): string {
  const needs = views.filter((v) => needsALook(v).length > 0).length;
  const ready = views.length - needs;
  if (needs === 0) return 'Nothing here needs a second look from you.';
  if (ready === 0) return `All ${views.length} need a look from you.`;
  return `${ready} ${ready === 1 ? 'is' : 'are'} straight from your request; ${needs} need${needs === 1 ? 's' : ''} a look from you.`;
}


/** Counts in the same words the buttons use. */
type Stand = { Icon: IconType; tone: string; label: string };

/** Where one change stands, as the strip in the header shows it. */
function standing(v: ChangeView, d: Decisions): Stand {
  const c = d.choice[v.id];
  if (c === 'approve' && v.type === 'delete') return { Icon: StateDeleting, tone: 'text-red-600', label: 'marked for deletion' };
  if (c === 'approve' && !leavesNothing(v, d)) return { Icon: StateApproved, tone: 'text-primary-700', label: 'approved' };
  if (c === 'approve' || c === 'reject') return { Icon: StateLeft, tone: 'text-neutral-400', label: v.type === 'delete' ? 'kept' : 'left as is' };
  if (d.held?.[v.id]) return { Icon: StateHeld, tone: 'text-neutral-500', label: 'held for later' };
  return { Icon: StateOpen, tone: 'text-amber-600', label: 'needs you' };
}

/**
 * Progress the way a to-do list shows it: one mark per change, in the same order as the rows,
 * and a count. Each mark jumps to its row, so "3 need you" is never a number to go hunting for.
 */
function Progress({
  views,
  decisions,
  open,
  onToggleOpen,
}: {
  views: ChangeView[];
  decisions: Decisions;
  open: Set<string>;
  onToggleOpen: (id: string) => void;
}) {
  const decided = views.filter((v) => decisions.choice[v.id] !== undefined).length;
  const jump = (id: string) => {
    if (!open.has(id)) onToggleOpen(id);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => document.querySelector(`[data-change="${id}"]`)?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }), 40);
  };
  return (
    <div className="flex items-center gap-2">
      <ol className="flex items-center" aria-label="Where each change stands">
        {views.map((v) => {
          const s = standing(v, decisions);
          return (
            <li key={v.id}>
              <button
                type="button"
                onClick={() => jump(v.id)}
                title={`${v.title}: ${s.label}`}
                aria-label={`${v.title}: ${s.label}. Go to it.`}
                className="bv-press flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted"
              >
                <s.Icon className={cn('h-[18px] w-[18px]', s.tone)} aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-neutral-700 tabular-nums" aria-live="polite">
        {decided === views.length ? (
          'All decided'
        ) : (
          <>
            <span className="font-medium text-neutral-900">{decided}</span> of {views.length} decided
          </>
        )}
      </p>
    </div>
  );
}
