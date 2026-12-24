// Swipe a row to the left to delete it, drag rows to sort them.

/** Rows match sel inside root. A swipe past 40 % of the width calls remove(row). */
export function swipeRows(root, sel, remove) {
  let s = null;
  root.addEventListener('pointerdown', (e) => { const row = e.target.closest(sel); if (row && root.contains(row) && !e.button) s = { row, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; });
  root.addEventListener('pointermove', (e) => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s = null; return; }
      if (dx > -12) return;
      s.on = true; s.row.classList.add('swiping'); try { s.row.setPointerCapture(s.id); } catch { /* pointer already gone */ }
    }
    s.dx = Math.min(0, dx + 12);
    s.row.style.setProperty('--dx', `${s.dx}px`); s.row.classList.toggle('will', -s.dx > s.row.offsetWidth * 0.4);
  });
  const end = (e) => {
    if (!s || e.pointerId !== s.id) return;
    const { row, on, dx } = s; s = null;
    if (!on) return;
    row.classList.remove('swiping', 'will');
    // the click after a swipe must not press the button underneath
    const stop = (c) => { c.stopPropagation(); c.preventDefault(); }; row.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => row.removeEventListener('click', stop, true), 50);
    if (e.type === 'pointerup' && -dx > row.offsetWidth * 0.4) remove(row); else row.style.removeProperty('--dx');
  };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
}

/** Sortable list: children carry data-id and a handle [data-grip]. Arrow keys on the handle work as well. done(ids) after every change. */
export function sortable(list, done) {
  const ids = () => [...list.children].map((c) => c.dataset.id);
  list.addEventListener('keydown', (e) => {
    const g = e.target.closest('[data-grip]');
    if (!g || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const row = [...list.children].find((c) => c.contains(g));
    if (e.key === 'ArrowUp' && row.previousElementSibling) row.previousElementSibling.before(row); else if (e.key === 'ArrowDown' && row.nextElementSibling) row.nextElementSibling.after(row);
    g.focus(); done(ids());
  });
  list.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('[data-grip]');
    if (!g || e.button) return;
    e.preventDefault(); g.setPointerCapture(e.pointerId);
    const row = [...list.children].find((c) => c.contains(g)), before = ids().join();
    let y = e.clientY, scroll = 0, raf = 0;
    const box = list.closest('.sheet-body') || document.scrollingElement;
    row.classList.add('drag');
    const place = (cy) => {
      const d = cy - y; row.style.transform = `translateY(${d}px)`;
      const prev = row.previousElementSibling, next = row.nextElementSibling;
      if (next && d > next.offsetHeight / 2) { const h = next.offsetHeight; next.after(row); y += h; } else if (prev && -d > prev.offsetHeight / 2) { const h = prev.offsetHeight; prev.before(row); y -= h; } else return;
      row.style.transform = `translateY(${cy - y}px)`;
    };
    let cy = y;
    const auto = () => { if (scroll) { const was = box.scrollTop; box.scrollTop += scroll; y -= box.scrollTop - was; place(cy); } raf = requestAnimationFrame(auto); };
    const move = (m) => { cy = m.clientY; place(cy); scroll = cy < 120 ? -7 : cy > innerHeight - 90 ? 7 : 0; };
    const up = () => { cancelAnimationFrame(raf); g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); row.classList.remove('drag'); row.style.transform = ''; if (ids().join() !== before) done(ids()); };
    raf = requestAnimationFrame(auto);
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  });
}
