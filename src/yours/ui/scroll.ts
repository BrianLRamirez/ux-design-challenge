// Scrolls only the chat's own scroller, never the page around it. scrollIntoView moves every
// scrolling ancestor, which nudged the whole app up when a row was brought into view.
export function bringIntoView(el: Element | null, gap = 16) {
  const scroller = el?.closest('.overflow-y-auto');
  if (!el || !scroller) return;
  // A card that is still sliding in reports where it is mid-slide; aim for where it lands.
  const sliding = el.closest('.bv-enter');
  const shift = sliding ? new DOMMatrix(getComputedStyle(sliding).transform).m42 : 0;
  const target = () => el.getBoundingClientRect().top - shift - scroller.getBoundingClientRect().top + scroller.scrollTop - gap;
  scrollToward(scroller, target);
}

// Scrolls just enough to show an element that sits below the fold, leaving what the person
// was looking at (the row they just pressed) in place when both fit.
export function reveal(el: Element | null, gap = 16) {
  const scroller = el?.closest('.overflow-y-auto');
  if (!el || !scroller) return;
  const target = () => {
    const box = el.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    if (box.top >= view.top + gap && box.bottom <= view.bottom - gap) return scroller.scrollTop;
    const by = box.bottom > view.bottom - gap ? Math.min(box.bottom - view.bottom + gap, box.top - view.top - gap) : box.top - view.top - gap;
    return scroller.scrollTop + by;
  };
  if (target() === scroller.scrollTop && !moving()) return;
  scrollToward(scroller, target);
}

/** Something in the review is still opening or closing, so positions are still changing. */
const moving = () => document.querySelector('.bv-collapse:not([data-settled])') !== null;

// While details are still opening or closing, the chat's length and the target's place are
// still changing: a smooth scroll aimed now would stop short or overshoot. Then the scroll
// follows the target frame by frame until everything settles.
function scrollToward(scroller: Element, target: () => number) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const max = () => scroller.scrollHeight - scroller.clientHeight;
  if (still || !moving()) {
    scroller.scrollTo({ top: target(), behavior: still ? 'auto' : 'smooth' });
    return;
  }
  const start = performance.now();
  const step = () => {
    const goal = Math.round(Math.max(0, Math.min(target(), max())));
    const diff = goal - scroller.scrollTop;
    scroller.scrollTop = Math.abs(diff) < 2 ? goal : Math.round(scroller.scrollTop + diff * 0.3);
    if ((moving() || scroller.scrollTop !== goal) && performance.now() - start < 1000) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
