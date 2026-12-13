import { AlertTriangle, CheckCircle2, ChevronDown, CircleSlash, Download, Pencil, Trash2, Undo2 } from './icons';
import { cn } from '@/lib/cn';
import { type ChangeView, type Decisions, beforeAfterText, effectiveSettings, leftSettings, mismatchesFor, notMoving, settingLeft, summarize } from '../model/review';
import { changedPhrase } from '../model/textDiff';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { plural, timezoneName } from '../model/format';
import { BevelCard, BevelMark, CopyButton, GHOST, Suggestion } from './parts';
import { bringIntoView, reveal } from './scroll';

export type Outcome = 'saved' | 'rejected' | 'putBack' | 'dismissed';
export interface HistoryEntry {
  at: Date;
  text: string;
}

interface Props {
  course: string;
  /** Changes still held back, listed in the record so it's complete. */
  waiting: ChangeView[];
  timezone: string;
  views: ChangeView[];
  outcomes: Record<string, Outcome>;
  decisions: Decisions;
  savedAt: Date;
  onPutBack: (id: string) => void;
  onSaveAgain: (id: string) => void;
  onBringBack: (id: string) => void;
  /** Take a turned-down change back to the review card, checks and all. */
  onReconsider: (id: string) => void;
  /** Send a saved change back to review, keeping your choices, to adjust them. */
  onRevise: (id: string) => void;
  /** Saved changes being adjusted above, with the saved decisions they stand on meanwhile. */
  revising: Record<string, Decisions>;
  updatedAt: Date | null;
  history: HistoryEntry[];
  lastSave: Date | null;
  onKeepHunk: (hunkId: string, kept: boolean) => void;
  /** Make just this one sentence of a change that isn't going ahead. */
  onKeepOnly: (changeId: string, hunkId: string) => void;
}

/** What the card becomes once the person saves: a record of what they decided. */
export function Receipt(props: Props) {
  // A change being adjusted above still stands as saved here, until it's saved again.
  const p = { ...props, waiting: props.waiting.filter((v) => !props.revising[v.id]) };
  const dOf = (id: string) => p.revising[id] ?? p.decisions;
  const undecidedAbove = p.waiting.filter((v) => p.decisions.choice[v.id] === undefined).length;
  const decidedAbove = p.waiting.length - undecidedAbove;
  const done = p.views.filter((v) => p.outcomes[v.id]);
  const time = p.savedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const courseCode = p.course.split(':')[0];
  const titleOf = (id: string) => p.views.find((v) => v.id === id)?.title ?? 'the change it goes with';
  const sourceOn = (id: string) => {
    const v = p.views.find((x) => x.id === id);
    if (v && settingLeft(v, dOf(v.id), 'due_at')) return false;
    const o = p.outcomes[id];
    // Still in the card above: a decision made there counts, so an approved change isn't
    // reported as "not changing" just because it hasn't been saved yet.
    if (o === undefined) {
      const c = p.decisions.choice[id];
      return c === undefined ? undefined : c === 'approve';
    }
    return o === 'saved';
  };
  // A saved date that was my guess leans on another change's new date. If that date isn't
  // moving any more, the reason for the guess is gone: say so.
  const guessLeans = (v: ChangeView): string | undefined => {
    if (v.type !== 'settings' || !v.interpretation) return undefined;
    const i = v.interpretation;
    const base = i.dependsOn;
    if (!base) return undefined;
    const d = dOf(v.id);
    const picked = d.picks[v.id]?.[i.field];
    const agent = v.change.fieldChanges.find((f) => f.field === i.field)?.to;
    if (picked !== undefined && picked !== agent) return undefined;
    if (sourceOn(base) !== false) return undefined;
    return `I picked this due date as ${i.why}, but ${titleOf(base)}’s date isn’t moving now.`;
  };
  const record = [
    `${p.course}`,
    `Changes made with Bevel, first saved ${stamp(p.savedAt)}${p.updatedAt ? `, last updated ${stamp(p.updatedAt)}` : ''}. Not yet sent to Canvas. Due dates are in ${timezoneName(p.timezone)}.`,
    ...done.map((v) => {
      const o = p.outcomes[v.id];
      const head = `\n[${label(o, v, dOf(v.id))}]${o === 'saved' ? '' : ' Bevel suggested, not made:'} ${beforeAfterText(v, dOf(v.id), p.timezone, o === 'saved')}`;
      // A known conflict goes in the record too, not only on screen.
      const warn = (o === 'dismissed' ? [] : mismatchesFor(v, dOf(v.id), sourceOn, o === 'saved')).map((m) =>
        m.kind === 'stale'
          ? `  ! Says “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'after')}”, but ${notMoving(p.views, dOf(m.sourceId), m.sourceId, p.timezone)}.`
          : `  ! Still says “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'before')}”, but ${titleOf(m.sourceId)} is changing.`,
      );
      return [head, ...warn].join('\n');
    }),
    ...p.waiting.map((v) => `\n[Waiting on you] ${beforeAfterText(v, p.decisions, p.timezone, true, false)}`),
    `\nHistory`,
    ...p.history.map((h) => `  ${stamp(h.at)}  ${h.text}`),
  ].join('\n');
  const anySaved = done.some((v) => p.outcomes[v.id] === 'saved');
  const heading = useRef<HTMLHeadingElement>(null);
  // Each save brings the receipt into view and focus, so the person sees it worked.
  useEffect(() => {
    const h = heading.current;
    if (!p.lastSave || !h) return;
    h.focus({ preventScroll: true });
    bringIntoView(h.closest('.bv-card'));
  }, [p.lastSave]);

  return (
    <BevelCard>
      <header className="flex items-start gap-3 border-b border-primary-100 bg-primary-50 px-4 py-3">
          <span className="flex h-5 w-8 flex-shrink-0 items-center justify-center">
            <BevelMark className="h-5 w-5 text-primary-700" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h3 ref={heading} tabIndex={-1} className="text-sm font-semibold focus:outline-none">
              {anySaved ? `Saved in Bevel at ${time}` : `No changes made · ${time}`}
              {p.updatedAt && clock(p.updatedAt) !== time && (
                <span className="ml-0.5 font-normal text-neutral-600">
                  {' '}· updated {p.updatedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </span>
              )}
              {anySaved && (
                <span className="ml-0.5 text-xs font-normal text-neutral-600">
                  {' '}· Not in Canvas yet
                </span>
              )}
            </h3>
            <RecordActions record={record} name={`${courseCode} changes ${p.savedAt.toISOString().slice(0, 10)}.txt`} />
            </div>
            <p className="text-xs text-neutral-600" aria-live="polite">
              {anySaved
                ? requestLine(done, p.waiting, p.outcomes, done.filter((v) => p.outcomes[v.id] === 'saved' && v.clause && leftSettings(v, dOf(v.id), p.timezone).length > 0).length)
                : done.every((v) => p.outcomes[v.id] === 'dismissed')
                  ? `You dismissed these without deciding, so ${courseCode} stays as it was.`
                  : done.every((v) => p.outcomes[v.id] === 'rejected')
                    ? `You turned these down, so ${courseCode} stays as it was.`
                    : `Nothing was changed. ${courseCode} stays as it was.`}
              {!anySaved && undecidedAbove > 0 && ` ${plural(undecidedAbove, 'change')} still waiting on you above.`}
              {decidedAbove > 0 && ` ${plural(decidedAbove, 'change')} decided above but not saved yet.`}
            </p>
          </div>
      </header>
      <ul>
        {done.map((v) => {
          const o = p.outcomes[v.id];
          const off = o === 'dismissed' ? [] : mismatchesFor(v, dOf(v.id), sourceOn, o === 'saved');
          return (
            <li key={v.id} data-record={v.id} className="flex items-start gap-3 border-t px-4 py-3 first:border-t-0">
              <span className="flex h-5 w-8 flex-shrink-0 items-center justify-center">
                <OutcomeIcon outcome={o} view={v} />
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm', o === 'saved' ? 'font-semibold' : 'font-medium text-neutral-600')}>
                  {v.type === 'delete' ? `Delete “${v.title}”` : v.title}
                  <span className="ml-2 text-xs font-normal text-neutral-600">
                    {/* The icon already says "saved"; the label only speaks up for anything else. */}
                    {o === 'saved' && v.type !== 'delete' ? '' : label(o, v, dOf(v.id))}
                    {p.revising[v.id] && 'You’re adjusting it above'}
                  </span>
                </p>
                <p className="text-xs text-neutral-600">{detail(o, v, p)}</p>
                {o === 'saved' &&
                  leftSettings(v, dOf(v.id), p.timezone).map((l) => (
                    <p key={l.field} className="text-xs text-neutral-600">
                      {l.label} stays {l.before}. You left it as is; I’d suggested {l.suggested}.
                    </p>
                  ))}
                {o === 'saved' && v.type === 'settings' && guessLeans(v) && (
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    {guessLeans(v)}
                    {!p.revising[v.id] && (
                      <button type="button" onClick={() => p.onRevise(v.id)} className="underline underline-offset-2 hover:text-amber-950">
                        Pick the date again
                      </button>
                    )}
                  </p>
                )}
                {off.map((m) => (
                  <p key={m.hunk.hunk.id} className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    {m.kind === 'stale'
                      ? `This says “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'after')}”, but ${notMoving(p.views, dOf(m.sourceId), m.sourceId, p.timezone)}.`
                      : `The page still says “${changedPhrase(m.hunk.hunk.before, m.hunk.hunk.after, 'before')}”, but ${titleOf(m.sourceId)} changed.`}
                    <button
                      type="button"
                      onClick={() => (m.whole ? p.onKeepOnly(v.id, m.hunk.hunk.id) : p.onKeepHunk(m.hunk.hunk.id, m.kind === 'missing'))}
                      className="underline underline-offset-2 hover:text-amber-950"
                    >
                      {m.kind === 'stale' ? 'Leave just that sentence as is' : m.whole ? 'Save just that sentence' : 'Update that sentence too'}
                    </button>
                  </p>
                ))}
                <RecordDetail
                  what={v.type === 'delete' ? 'the module’s items' : 'before and after'}
                  label={o === 'saved' ? undefined : 'Bevel suggested, not made'}
                >
                  <RecordBody view={v} d={dOf(v.id)} timezone={p.timezone} made={o === 'saved'} />
                </RecordDetail>
              </div>
              {o === 'saved' && !p.revising[v.id] && (
                <div className="-my-1 flex flex-wrap gap-x-1 gap-y-1">
                  {v.type !== 'delete' && (
                    <button type="button" data-adjust data-row-action onClick={() => p.onRevise(v.id)} className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Adjust
                    </button>
                  )}
                  <button type="button" data-row-action onClick={() => p.onPutBack(v.id)} className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}>
                    <Undo2 className="h-3.5 w-3.5" aria-hidden />
                    {v.type === 'delete' ? 'Keep the module' : 'Undo'}
                  </button>
                </div>
              )}
              {o !== 'saved' && (
                <div className="-my-1 flex">
                  <button
                    type="button"
                    data-row-action
                    onClick={() => (o === 'dismissed' ? p.onBringBack(v.id) : o === 'putBack' ? p.onSaveAgain(v.id) : p.onReconsider(v.id))}
                    className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}
                  >
                    <Undo2 className="h-3.5 w-3.5" aria-hidden />
                    {o === 'dismissed' ? 'Bring back' : o === 'rejected' ? 'Reconsider' : v.type === 'delete' ? 'Mark for deletion' : 'Redo'}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <History entries={p.history} />
    </BevelCard>
  );
}

function detail(o: Outcome, v: ChangeView, p: Props): string {
  if (o === 'saved') {
    if (v.type === 'delete')
      return `Deleted with its ${v.change.items.length} items when the course is sent to Canvas. Can’t be undone after that.`;
    return summarize(v, p.revising[v.id] ?? p.decisions, p.timezone);
  }
  // The label already says what happened; this line says what stays, in the course's terms.
  if (v.type === 'delete') return 'The module stays.';
  return o === 'putBack' ? 'Back to how it was.' : 'Stays as it is.';
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function label(o: Outcome, v: ChangeView, d: Decisions): string {
  if (o === 'rejected' && d.choice[v.id] === 'approve') return 'Left as is';
  if (o === 'saved') return v.type === 'delete' ? 'Marked for deletion' : 'Saved';
  if (o === 'putBack') return v.type === 'delete' ? 'Not deleted' : 'Undone';
  if (o === 'dismissed') return 'Dismissed';
  return v.type === 'delete' ? 'Not deleted' : 'Rejected';
}

function OutcomeIcon({ outcome, view }: { outcome: Outcome; view: ChangeView }) {
  const cls = 'h-4 w-4 flex-shrink-0';
  if (outcome === 'saved' && view.type === 'delete') return <Trash2 className={cn(cls, 'text-red-500')} aria-hidden />;
  if (outcome === 'saved') return <CheckCircle2 className={cn(cls, 'text-primary-600')} aria-hidden />;
  if (outcome === 'dismissed') return <CircleSlash className={cn(cls, 'text-neutral-400')} aria-hidden />;
  if (outcome === 'putBack') return <Undo2 className={cn(cls, 'text-neutral-500')} aria-hidden />;
  return <CircleSlash className={cn(cls, 'text-neutral-500')} aria-hidden />;
}

/** The before and after for one line of the receipt, on request. */
function RecordDetail({ label, what, children }: { label?: string; what: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={cn(GHOST, 'mt-0.5 gap-0.5 text-primary-700 hover:text-primary-900')}>
        {open ? `Hide ${what}` : `Show ${what}`}
        <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div className="bv-reveal mt-1.5 max-w-[45.25rem] space-y-1.5 rounded-xl border bg-white px-3 py-2 text-[13px] leading-5 text-neutral-800">
          {label && <p className="text-xs font-medium text-neutral-500">{label}:</p>}
          {children}
        </div>
      )}
    </>
  );
}

/** The same struck-out and highlighted look as the review, so the record reads like it. */
function RecordBody({ view, d, timezone, made }: { view: ChangeView; d: Decisions; timezone: string; made: boolean }) {
  if (view.type === 'delete')
    return (
      <ul className="space-y-0.5">
        {view.change.items.map((i) => (
          <li key={i.title} className="flex items-center gap-1.5">
            <Trash2 className="h-3.5 w-3.5 text-neutral-400" aria-hidden />
            {i.title} <span className="text-xs text-neutral-500">({i.type})</span>
          </li>
        ))}
      </ul>
    );
  const shown = made ? d : { ...d, undone: {}, picks: {} };
  const left = made ? leftSettings(view, d, timezone) : [];
  return (
    <>
      {view.type === 'settings' &&
        effectiveSettings(view, shown, timezone).map((s) => {
          const kept = left.find((l) => l.field === s.field);
          return (
            <p key={s.field}>
              <span className="text-neutral-500">{s.label}: </span>
              {kept ? (
                <>
                  {s.before} <span className="text-xs text-neutral-500">left as is</span>
                </>
              ) : (
                <Suggestion before={s.before} after={s.after} />
              )}
            </p>
          );
        })}
      {view.hunks.map((h) => {
        const kept = !made || !d.undone[h.hunk.id];
        return (
          <p key={h.hunk.id}>
            <span className="text-neutral-500">
              {h.hunk.section ? `Under “${h.hunk.section}”: ` : view.type === 'settings' ? (view.noun === 'Assignment' ? 'Instructions: ' : 'Prompt: ') : ''}
            </span>
            <Suggestion before={h.hunk.before} after={h.hunk.after} kept={kept} />
            {!kept && <span className="ml-1 text-xs text-neutral-500">left as is</span>}
          </p>
        );
      })}
    </>
  );
}

/** The record checked against the person's own request: every ask is accounted for. */
/** The receipt checked against the request, in one line: what was asked, and where each ask stands. */
function requestLine(done: ChangeView[], waiting: ChangeView[], outcomes: Record<string, Outcome>, partly: number): string {
  const asks = [...done, ...waiting].filter((v) => v.clause);
  if (asks.length === 0) return 'Held in Bevel until you send the course to Canvas.';
  const made = done.filter((v) => v.clause && v.type !== 'delete' && outcomes[v.id] === 'saved').length;
  const marked = done.filter((v) => v.clause && v.type === 'delete' && outcomes[v.id] === 'saved').length;
  const declined = done.filter((v) => v.clause && outcomes[v.id] === 'rejected').length;
  const undone = done.filter((v) => v.clause && outcomes[v.id] === 'putBack').length;
  const dismissed = done.filter((v) => v.clause && outcomes[v.id] === 'dismissed').length;
  const held = waiting.filter((v) => v.clause).length;
  const parts = [
    made > 0 ? `${made} saved${partly > 0 ? ` (${partly} only in part)` : ''}` : '',
    marked > 0 ? `${marked} marked for deletion` : '',
    held > 0 ? `${held} waiting on you` : '',
    declined > 0 ? `${declined} rejected by you` : '',
    undone > 0 ? `${undone} undone by you` : '',
    dismissed > 0 ? `${dismissed} dismissed by you` : '',
  ].filter(Boolean);
  return `You asked for ${plural(asks.length, 'thing')}: ${parts.join(', ')}.`;
}

function stamp(d: Date) {
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${clock(d)}`;
}

function clock(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function History({ entries }: { entries: HistoryEntry[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  if (entries.length < 2) return null;
  return (
    <div ref={box} className="border-t py-2 pr-4 pl-[3.75rem] text-xs text-neutral-600">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          // Opening at the bottom of the chat: scroll just enough to show the whole list.
          if (!open) window.setTimeout(() => reveal(box.current), 20);
          setOpen((v) => !v);
        }} className={cn(GHOST, 'gap-0.5 text-primary-700 hover:text-primary-900')}>
        {open ? 'Hide history' : `History (${entries.length})`}
        <ChevronDown className={cn('bv-chevron h-3.5 w-3.5', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <ol className="bv-reveal mt-1 space-y-0.5">
          {entries.map((h, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-16 flex-shrink-0 text-neutral-500 tabular-nums">{clock(h.at)}</span>
              <span>{h.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function RecordActions({ record, name }: { record: string; name: string }) {
  return (
    <div className="flex flex-shrink-0 items-center gap-1">
      <CopyButton key={record} text={record} label="Copy record" className="mx-0" />
      <button
        type="button"
        onClick={() => download(name, record)}
        className={cn(GHOST, 'mx-0 text-neutral-600 hover:text-foreground')}
      >
        <Download className="h-3.5 w-3.5" aria-hidden />
        Download record
      </button>
    </div>
  );
}
