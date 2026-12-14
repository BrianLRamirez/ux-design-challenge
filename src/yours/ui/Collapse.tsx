import { type ReactNode, type Ref, useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

type Phase = 'opening' | 'open' | 'closing' | 'closed';

/**
 * Opens and closes its content by growing its height (grid rows 0fr ↔ 1fr), so the rows below
 * glide instead of jumping. Content stays mounted while it closes, then unmounts. A transition,
 * so a quick second click reverses from wherever it is.
 */
export function Collapse({
  open,
  children,
  className,
  id,
  innerRef,
  appear = true,
}: {
  open: boolean;
  /** Animate in on first render if it starts open. Off for things that are simply there on load. */
  appear?: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
  innerRef?: Ref<HTMLDivElement>;
}) {
  const [phase, setPhase] = useState<Phase>(open ? (appear ? 'opening' : 'open') : 'closed');
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    setPhase(open ? 'opening' : 'closing');
  }
  const moving = phase === 'opening' || phase === 'closing';
  // Without motion there's no transitionend to wait for; a timer also covers a skipped one.
  useEffect(() => {
    if (!moving) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = window.setTimeout(() => setPhase((p) => (p === 'opening' ? 'open' : p === 'closing' ? 'closed' : p)), still ? 0 : 400);
    return () => window.clearTimeout(t);
  }, [moving]);

  if (phase === 'closed') return null;
  return (
    <div
      id={id}
      className="bv-collapse"
      data-open={phase === 'opening' || phase === 'open' ? '' : undefined}
      data-settled={phase === 'open' ? '' : undefined}
      inert={phase === 'closing' || undefined}
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget || e.propertyName !== 'grid-template-rows') return;
        setPhase((p) => (p === 'opening' ? 'open' : p === 'closing' ? 'closed' : p));
      }}
    >
      <div>
        <div ref={innerRef} className={cn(className)}>
          {children}
        </div>
      </div>
    </div>
  );
}
