import { GoblinRig, HIT_CENTER, HIT_RADIUS, VIEWBOX } from './character/rig.js';

const stage = document.getElementById('stage') as SVGSVGElement | null;
if (!stage) throw new Error('#stage is missing from index.html');

const rig = new GoblinRig();
rig.mount(stage);

// Forwarded to the terminal under GOBLIN_DEBUG=1 — the only way to tell a
// working transparent overlay from an empty one without a screenshot.
console.info(
  `goblin mounted: ${stage.childElementCount} layers, hit radius ${HIT_RADIUS}px, ` +
    `bridge=${typeof window.goblin?.setInteractive}`,
);

/** Pointer state, all in viewBox coordinates. */
let pointerX = -1;
let pointerY = -1;
let overBody = false;
let dragging = false;
let velocityX = 0;
let velocityY = 0;
/** Total distance travelled during the current press — separates a click from a drag. */
let dragDistance = 0;

/**
 * Translate a client-space pointer position into viewBox units.
 * The window is nominally 320x320 to match the viewBox, but going through the
 * bounding rect keeps this correct if the window is ever resized.
 */
function toViewBox(event: PointerEvent): { x: number; y: number } {
  const rect = stage!.getBoundingClientRect();
  const scale = VIEWBOX / rect.width;
  return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
}

function isOverBody(x: number, y: number): boolean {
  return Math.hypot(x - HIT_CENTER.x, y - HIT_CENTER.y) <= HIT_RADIUS;
}

/**
 * The window starts click-through. `forward: true` on the main side means we
 * still receive pointermove, so this handler is what decides when the goblin
 * becomes solid — and, just as importantly, when it stops being solid again.
 */
window.addEventListener('pointermove', (event) => {
  const { x, y } = toViewBox(event);
  pointerX = x;
  pointerY = y;

  if (dragging) {
    window.goblin.dragBy({ dx: event.movementX, dy: event.movementY });
    dragDistance += Math.hypot(event.movementX, event.movementY);
    return;
  }

  const nowOver = isOverBody(x, y);
  if (nowOver !== overBody) {
    overBody = nowOver;
    window.goblin.setInteractive(nowOver);
    document.body.classList.toggle('grabbable', nowOver);
  }
});

window.addEventListener('pointerdown', (event) => {
  if (!isOverBody(pointerX, pointerY)) return;
  dragging = true;
  dragDistance = 0;
  // Capture so the drag survives the cursor leaving the (moving) window.
  (event.target as Element).setPointerCapture?.(event.pointerId);
  document.body.classList.add('grabbing');
});

window.addEventListener('pointerup', (event) => {
  if (!dragging) return;
  dragging = false;
  (event.target as Element).releasePointerCapture?.(event.pointerId);
  document.body.classList.remove('grabbing');

  // A press that barely moved is a poke, not a drag.
  if (dragDistance < 4) rig.poke();

  // The cursor may have ended up off the body; re-evaluate rather than assume.
  overBody = isOverBody(pointerX, pointerY);
  window.goblin.setInteractive(overBody);
  document.body.classList.toggle('grabbable', overBody);
});

// Leaving the window entirely must always hand clicks back to whatever is behind.
window.addEventListener('pointerleave', () => {
  if (dragging) return;
  overBody = false;
  window.goblin.setInteractive(false);
  document.body.classList.remove('grabbable');
});

let lastFrame = performance.now();
function frame(now: number): void {
  const dt = (now - lastFrame) / 1000;
  lastFrame = now;

  // Decay the drag velocity so the body settles after the mouse stops.
  velocityX *= Math.exp(-dt * 8);
  velocityY *= Math.exp(-dt * 8);

  rig.update(dt, { velocityX, velocityY, dragging });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Feed measured pointer movement into the rig's lean/stretch.
window.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  velocityX = event.movementX * 60;
  velocityY = event.movementY * 60;
});
