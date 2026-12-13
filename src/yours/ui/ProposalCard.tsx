import { type IconType, StateApproved, StateDeleting, StateHeld, StateLeft, StateOpen } from './icons';
import { cn } from '@/lib/cn';
import { timezoneName } from '../model/format';
import { type ChangeView, type Choice, type Decisions, guessShaky, leavesNothing, mismatchesFor, notMoving, professorNote, saveLabel, tally } from '../model/review';
import { changedPhrase } from '../model/textDiff';
import { ChangeRow } from './ChangeRow';
import { BevelCard, BevelMark, CopyButton } from './parts';
import { bringIntoView } from './scroll';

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
  /** Saved changes being adjusted that don't differ yet from what's saved: nothing to save there. */
  unedited: string[];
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
  const t = tally(p.views.filter((v) => !p.unedited.includes(v.id)), p.decisions);
  const editing = p.revising.length > 0 && p.revising.length === p.views.length;
  const courseCode = p.course.split(':')[0];
  const off = p.views
    .filter((v) => p.decisions.choice[v.id] !== undefined)
    .flatMap((v) =>
      mismatchesFor(v, p.decisions, p.sourceOn, p.decisions.choice[v.id] === 'approve').map((m) => ({ ...m, view: v })),
    );
  // Only what this card's own decisions put out of step; the record already flags the rest.
  const savedOff = p.saved.flatMap((v) =>
    mismatchesFor(v, p.decisions, p.sourceOn, true)
      .filter((m) => p.views.some((x) => x.id === m.sourceId))
      .map((m) => ({ ...m, view: v })),
  );
  const canFinish = t.edits + t.deletes + t.skipped + t.kept > 0;
  // Rejecting a saved change while adjusting takes it back: say that, not "no changes".
  const takeBack = p.revising.filter((id) => !p.unedited.includes(id) && p.decisions.choice[id] === 'reject').length;
  const unedited = !canFinish && p.unedited.length > 0;
  return (
    <BevelCard>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary-100 bg-primary-50 px-4 py-3">
        <div className="flex items-start gap-3">
          {/* Same 32px column as the row icons, sitting on the title line, as in the record. */}
          <span className="flex h-5 w-8 flex-shrink-0 items-center justify-center">
            <BevelMark className="h-5 w-5 text-primary-700" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">
              {editing ? 'Adjusting what you saved' : p.leftover ? (t.undecided === 0 ? 'Ready to save' : 'Still waiting on you') : p.title}
            </h3>
            <p className="text-xs text-muted-foreground">
              {/* Adjusting has its own note and Cancel in the row itself. */}
              {editing ? 'What you saved stands until you save again' : `${courseCode} · times in ${timezoneName(p.timezone).replace(/ time$/, '')}`}
            </p>
          </div>
        </div>
        <Progress views={p.views} all={p.all} decisions={p.decisions} open={p.open} onToggleOpen={p.onToggleOpen} />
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
        <div className="min-w-0 flex-1 basis-96 text-xs leading-5 text-neutral-600">
          {/* One line: the only thing Save needs explaining is where it goes. */}
          {unedited ? (
            <p id="bv-save-hint">Nothing changed yet.</p>
          ) : !canFinish ? (
            <p id="bv-save-hint">{p.views.every((v) => p.decisions.held?.[v.id]) ? 'Held for later.' : 'Decide on one first.'}</p>
          ) : (
            !p.leftover && <p>Saves in Bevel. Students see nothing until you send {courseCode} to Canvas.</p>
          )}
          {canFinish && savedOff.map((m) => (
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
        <div className="ml-auto flex flex-shrink-0 items-center gap-1">
          <CopyButton
            text={professorNote(p.all.filter((v) => p.views.includes(v) || p.saved.includes(v)), p.decisions, p.course, p.timezone, p.all.filter((v) => !p.views.includes(v) && !p.saved.includes(v)))}
            label="Note for the professor"
            className="mx-0 h-8 px-3"
          />
          {/* Kept in place (invisible) once nothing is undecided, so Save never slides. */}
          <button
              type="button"
              onClick={p.onDismiss}
              disabled={t.undecided === 0}
              className={cn('bv-press h-8 rounded-lg px-3 text-xs text-neutral-600 hover:bg-muted hover:text-foreground', t.undecided === 0 && 'invisible')}
            >
              {/* Both labels in one cell, so the buttons beside it hold still. */}
              <span className="grid">
                <span className={cn('col-start-1 row-start-1', t.undecided === p.views.length && 'invisible')}>Dismiss the rest</span>
                <span className={cn('col-start-1 row-start-1', t.undecided < p.views.length && 'invisible')}>Dismiss</span>
              </span>
            </button>
          <button
            type="button"
            onClick={p.onSave}
            disabled={!canFinish}
            aria-describedby={canFinish ? undefined : 'bv-save-hint'}
            className={cn(
              'bv-press inline-flex h-8 w-48 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500',
              t.edits > 0 || t.deletes > 0 || !canFinish
                ? 'bg-primary-700 text-white hover:bg-primary-800'
                : 'bg-neutral-800 text-white hover:bg-neutral-900',
            )}
          >
            {unedited
              ? 'No edits yet'
              : takeBack > 0 && t.edits === 0 && t.deletes === 0
                ? `Take back ${takeBack === 1 ? '1 saved change' : `${takeBack} saved changes`}`
                : canFinish
                  ? saveLabel(t)
                  : 'Save'}
          </button>
        </div>
      </footer>
    </BevelCard>
  );
}



/** Counts in the same words the buttons use. */
type Stand = { Icon: IconType; tone: string; label: string };

/** Where one change stands, as the strip in the header shows it. */
function standing(v: ChangeView, d: Decisions, all: ChangeView[]): Stand {
  const c = d.choice[v.id];
  // Approved, but the date I guessed no longer has its reason: it needs another look.
  if (c === 'approve' && guessShaky(v, all, d)) return { Icon: StateOpen, tone: 'text-amber-600', label: 'needs another look' };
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
  all,
  decisions,
  open,
  onToggleOpen,
}: {
  views: ChangeView[];
  all: ChangeView[];
  decisions: Decisions;
  open: Set<string>;
  onToggleOpen: (id: string) => void;
}) {
  const decided = views.filter((v) => decisions.choice[v.id] !== undefined).length;
  const jump = (id: string) => {
    if (!open.has(id)) onToggleOpen(id);
    window.setTimeout(() => bringIntoView(document.querySelector(`[data-change="${id}"]`)), 40);
  };
  return (
    <div className="flex items-center gap-2">
      <ol className="flex items-center" aria-label="Where each change stands">
        {views.map((v) => {
          const s = standing(v, decisions, all);
          return (
            <li key={v.id}>
              <button
                type="button"
                onClick={() => jump(v.id)}
                aria-label={`${v.title}: ${s.label}. Go to it.`}
                className="bv-press group relative flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white"
              >
                <s.Icon className={cn('h-[18px] w-[18px]', s.tone)} aria-hidden />
                {/* Says which change a mark is and where it stands, without a click. */}
                <span className="bv-tip" aria-hidden>
                  <span className="font-medium">{v.title}</span> · {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {/* Both labels share one cell, so the marks beside them never slide. */}
      <p className="grid text-xs text-neutral-700 tabular-nums" aria-live="polite">
        <span className={cn('col-start-1 row-start-1', decided !== views.length && 'invisible')}>All decided</span>
        <span className={cn('col-start-1 row-start-1', decided === views.length && 'invisible')}>
          <span className="font-medium text-neutral-900">{decided}</span> of {views.length} decided
        </span>
      </p>
    </div>
  );
}
