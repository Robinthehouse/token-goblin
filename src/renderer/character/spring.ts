/**
 * A damped spring, integrated per frame.
 *
 * Every wobble in the goblin is one of these: drag lean, squash on landing,
 * the bounce of the hover sign. Keeping it a shared primitive is what makes
 * new expressions a matter of new *parameters* rather than new artwork.
 */
export class Spring {
  value: number;
  private velocity = 0;

  constructor(
    initial: number,
    /** Higher = snappier. */
    private readonly stiffness = 180,
    /** Higher = settles sooner. Around 2*sqrt(stiffness) is critically damped. */
    private readonly damping = 20,
  ) {
    this.value = initial;
  }

  /** Advance toward `target`. `dt` is in seconds. */
  step(target: number, dt: number): number {
    // Clamp dt so a stalled tab or a dragged window can't launch the spring
    // across the screen when rAF resumes with a huge gap.
    const h = Math.min(dt, 1 / 30);
    const accel = (target - this.value) * this.stiffness - this.velocity * this.damping;
    this.velocity += accel * h;
    this.value += this.velocity * h;
    return this.value;
  }

  /** Kick the spring without moving it — used for pokes and landings. */
  impulse(amount: number): void {
    this.velocity += amount;
  }

  snapTo(value: number): void {
    this.value = value;
    this.velocity = 0;
  }
}
