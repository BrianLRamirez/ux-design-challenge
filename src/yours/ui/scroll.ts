// Scrolls only the chat's own scroller, never the page around it. scrollIntoView moves every
// scrolling ancestor, which nudged the whole app up when a row was brought into view.
export function bringIntoView(el: Element | null, gap = 16) {
  const scroller = el?.closest('.overflow-y-auto');
  if (!el || !scroller) return;
  // A card that is still sliding in reports where it is mid-slide; aim for where it lands.
  const sliding = el.closest('.bv-enter');
  const shift = sliding ? new DOMMatrix(getComputedStyle(sliding).transform).m42 : 0;
  const top = el.getBoundingClientRect().top - shift - scroller.getBoundingClientRect().top + scroller.scrollTop - gap;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scroller.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
}

// Scrolls just enough to show an element that sits below the fold, leaving what the person
// was looking at (the row they just pressed) in place when both fit.
export function reveal(el: Element | null, gap = 16) {
  const scroller = el?.closest('.overflow-y-auto');
  if (!el || !scroller) return;
  const box = el.getBoundingClientRect();
  const view = scroller.getBoundingClientRect();
  if (box.top >= view.top + gap && box.bottom <= view.bottom - gap) return;
  const by = box.bottom > view.bottom - gap ? Math.min(box.bottom - view.bottom + gap, box.top - view.top - gap) : box.top - view.top - gap;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scroller.scrollTo({ top: scroller.scrollTop + by, behavior: still ? 'auto' : 'smooth' });
}
