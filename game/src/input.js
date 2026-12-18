// Mouse and keyboard. Click or drag a card onto a sky; or press 1-7 to pick a card, A/S/D for
// a sky, Space or Enter to fly, Esc to cancel, H for help, M to mute.

const LANE_KEYS = { a: 0, s: 1, d: 2, arrowleft: 0, arrowdown: 1, arrowright: 2 };

export function bindInput(stage, handlers) {
  let drag = null;

  stage.addEventListener('pointerdown', (e) => {
    handlers.onAnyInput?.();
    const card = e.target.closest('.hand .card');
    if (card && e.button === 0) {
      drag = { el: card, uid: card.dataset.uid, x: e.clientX, y: e.clientY, moved: false };
      card.setPointerCapture?.(e.pointerId);
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 12) {
      drag.moved = true;
      drag.el.classList.add('dragging');
      handlers.onCardPick(drag.uid, true);
    }
    if (drag.moved) {
      const k = handlers.scale();
      drag.el.style.transform = `translate(${dx / k}px, ${dy / k}px) scale(0.85)`;
      const lane = laneAt(stage, e.clientX, e.clientY);
      stage.querySelectorAll('.lane').forEach((l) => l.classList.toggle('drag-over', l === lane));
    }
  });

  stage.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    stage.querySelectorAll('.lane').forEach((l) => l.classList.remove('drag-over'));
    if (d.moved) {
      d.el.classList.remove('dragging');
      d.el.style.transform = '';
      const lane = laneAt(stage, e.clientX, e.clientY);
      if (lane) handlers.onLanePick(Number(lane.dataset.lane));
      return;
    }
    handlers.onCardPick(d.uid, false);
  });

  stage.addEventListener('click', (e) => {
    if (e.target.closest('.fly-btn')) { handlers.onFly(); return; }
    const laneCard = e.target.closest('.lane .card');
    if (laneCard && laneCard.classList.contains('undoable')) { handlers.onTakeBack(laneCard.dataset.uid); return; }
    const lane = e.target.closest('.lane');
    if (lane) handlers.onLanePick(Number(lane.dataset.lane));
  });

  window.addEventListener('keydown', (e) => {
    handlers.onAnyInput?.();
    const k = e.key.toLowerCase();
    if (handlers.onScreenKey?.(k, e)) { e.preventDefault(); return; }
    if (k >= '1' && k <= '7') handlers.onCardKey(Number(k) - 1);
    else if (k in LANE_KEYS) handlers.onLanePick(LANE_KEYS[k]);
    else if (k === ' ' || k === 'enter') handlers.onFly();
    else if (k === 'escape' || k === 'backspace') handlers.onCancel();
    else if (k === 'z') handlers.onUndoLast();
    else return;
    e.preventDefault();
  });
}

function laneAt(stage, x, y) {
  for (const lane of stage.querySelectorAll('.lane')) {
    const r = lane.getBoundingClientRect();
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return lane;
  }
  return null;
}
