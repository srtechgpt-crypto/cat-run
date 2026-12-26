// 손가락마다 번호로 따로 기억한다. 닿는 순간 바로 전달한다.
export function bindInput(el, on) {
  const slides = new Set(), jumps = new Set(); const drop = id => { if (slides.delete(id) && !slides.size) on.slide(false); if (jumps.delete(id) && !jumps.size) on.hold(false); };
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); on.any?.(e);
    if (e.clientX < innerWidth / 2) { slides.add(e.pointerId); on.slide(true); } else { jumps.add(e.pointerId); on.hold(true); on.jump(); }
  }, { passive: false });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => drop(e.pointerId));
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jumps.add(e.code); on.hold(true); on.jump(); } if (e.code === 'ArrowDown') { slides.add('k'); on.slide(true); } });
  addEventListener('keyup', e => { if (e.code === 'ArrowDown') drop('k'); if (e.code === 'Space' || e.code === 'ArrowUp') drop(e.code); });
  return { reset() { slides.clear(); jumps.clear(); on.slide(false); on.hold(false); } };
}
