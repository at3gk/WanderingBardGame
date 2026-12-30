/**
 * A part of the game that arrives after the first note can be tapped (run 577).
 *
 * `here` is the part, or null while it is on its way. `fetch` asks for it, and
 * may be called every frame: one request at a time, and after one that failed
 * (a tunnel, a lift) the next waits a few seconds.
 */
export class LatePart<T> {
  private part: T | null = null;
  private coming: Promise<T> | null = null;

  constructor(
    private readonly load: () => Promise<T>,
    private readonly againAfterMs = 4000,
  ) {}

  get here(): T | null {
    return this.part;
  }

  fetch(): Promise<T> {
    if (!this.coming) {
      this.coming = this.load().then((part) => (this.part = part));
      this.coming.catch(() => setTimeout(() => (this.coming = null), this.againAfterMs));
    }
    return this.coming;
  }
}
