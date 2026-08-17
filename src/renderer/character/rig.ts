import { Spring } from './spring.js';

/** The SVG canvas is a fixed square; every coordinate below lives in this space. */
export const VIEWBOX = 320;

/** Where the body sits and how big it is at rest. */
const BODY_X = VIEWBOX / 2;
const BODY_Y = 196;
const BODY_R = 72;

/** Hit-testing is generous by ~8px so the goblin is easy to grab. */
export const HIT_RADIUS = BODY_R + 8;
export const HIT_CENTER = { x: BODY_X, y: BODY_Y };

export interface RigInput {
  /** Horizontal drag velocity in px/s — leans and stretches the body. */
  velocityX: number;
  /** Vertical drag velocity in px/s. */
  velocityY: number;
  dragging: boolean;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

/**
 * A layered SVG puppet driven entirely by springs.
 *
 * Nothing here is baked into the artwork: squash, lean and blink are applied
 * as transforms at draw time, so a future Higgsfield-designed body can drop
 * into the same slots without touching the animation code.
 */
export class GoblinRig {
  private readonly squash = new Spring(1, 140, 14);
  private readonly lean = new Spring(0, 120, 12);
  private readonly hop = new Spring(0, 200, 16);

  private blinkTimer = this.nextBlinkDelay();
  private blinkProgress = 1; // 1 = wide open, 0 = shut
  private time = 0;

  private body!: SVGEllipseElement;
  private shine!: SVGEllipseElement;
  private eyeLeft!: SVGEllipseElement;
  private eyeRight!: SVGEllipseElement;
  private mouth!: SVGPathElement;
  private group!: SVGGElement;

  mount(svg: SVGSVGElement): void {
    svg.setAttribute('viewBox', `0 0 ${VIEWBOX} ${VIEWBOX}`);

    // Soft contact shadow. Sits outside the animated group so it stays on the
    // ground while the body squashes above it.
    svg.append(
      el('ellipse', {
        cx: BODY_X,
        cy: BODY_Y + BODY_R + 6,
        rx: BODY_R * 0.72,
        ry: 8,
        fill: 'rgba(0,0,0,0.22)',
      }),
    );

    this.group = el('g', {});

    this.body = el('ellipse', {
      cx: BODY_X,
      cy: BODY_Y,
      rx: BODY_R,
      ry: BODY_R,
      fill: 'var(--goblin-body)',
    });

    this.shine = el('ellipse', {
      cx: BODY_X - BODY_R * 0.34,
      cy: BODY_Y - BODY_R * 0.42,
      rx: BODY_R * 0.26,
      ry: BODY_R * 0.18,
      fill: 'rgba(255,255,255,0.45)',
      transform: `rotate(-24 ${BODY_X - BODY_R * 0.34} ${BODY_Y - BODY_R * 0.42})`,
    });

    this.eyeLeft = el('ellipse', {
      cx: BODY_X - 24,
      cy: BODY_Y - 6,
      rx: 9,
      ry: 12,
      fill: 'var(--goblin-ink)',
    });
    this.eyeRight = el('ellipse', {
      cx: BODY_X + 24,
      cy: BODY_Y - 6,
      rx: 9,
      ry: 12,
      fill: 'var(--goblin-ink)',
    });

    this.mouth = el('path', {
      d: `M ${BODY_X - 14} ${BODY_Y + 24} q 14 12 28 0`,
      fill: 'none',
      stroke: 'var(--goblin-ink)',
      'stroke-width': 4,
      'stroke-linecap': 'round',
    });

    this.group.append(this.body, this.shine, this.eyeLeft, this.eyeRight, this.mouth);
    svg.append(this.group);
  }

  /** `dt` in seconds. */
  update(dt: number, input: RigInput): void {
    this.time += dt;

    // Fast movement stretches the body along travel and thins it across.
    const speed = Math.hypot(input.velocityX, input.velocityY);
    const stretch = Math.min(speed / 1400, 0.35);
    this.squash.step(input.dragging ? 1 - stretch : 1, dt);
    this.lean.step(clamp(input.velocityX / 60, -18, 18), dt);
    this.hop.step(0, dt);

    // Idle breathing, suppressed while being dragged so the two don't fight.
    const breath = input.dragging ? 0 : Math.sin(this.time * 2.1) * 0.022;

    const sy = this.squash.value + breath;
    const sx = 1 / sy; // preserve area, so squashing sideways widens the blob
    const lift = this.hop.value;

    this.group.setAttribute(
      'transform',
      `translate(${BODY_X} ${BODY_Y + lift}) rotate(${this.lean.value}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-BODY_X} ${-BODY_Y})`,
    );

    this.updateBlink(dt);
  }

  /** Squash and bounce — used when the goblin is poked or lands after a drag. */
  poke(): void {
    this.squash.impulse(-6);
    this.hop.impulse(-90);
  }

  private updateBlink(dt: number): void {
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      // 140ms blink, then schedule the next one.
      this.blinkProgress = Math.max(0, this.blinkProgress - dt / 0.07);
      if (this.blinkProgress <= 0) {
        this.blinkTimer = this.nextBlinkDelay();
      }
    } else if (this.blinkProgress < 1) {
      this.blinkProgress = Math.min(1, this.blinkProgress + dt / 0.07);
    }

    const ry = 1.5 + 10.5 * this.blinkProgress;
    this.eyeLeft.setAttribute('ry', ry.toFixed(2));
    this.eyeRight.setAttribute('ry', ry.toFixed(2));
  }

  /** Irregular spacing reads as alive; a fixed interval reads as a metronome. */
  private nextBlinkDelay(): number {
    return 2.2 + Math.random() * 3.4;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
