import { wantsCalm } from '../core/calm';
import { coinFlight } from '../core/coinFlight';
import { coinMark } from './coinMark';
import type { Glass } from './driftNote';

/**
 * The coin a traveller holds up for the length of a tune (M86, run 516). It
 * hangs over their head, jumps and grows with each note played, and goes to the
 * purse when the line is done. No words: a coin, a tune, a fuller purse.
 */

const COIN_PX = 30;
/** After the camera has turned: first who, then what they hold. */
const SHOWN_AFTER_MS = 1100;
const FLIGHT_MS = 850;
/** A longer way, round the cards. */
const ROUND_MS = 1150;
const BETWEEN_MS = 110;
/** How much bigger it is by the end of the line. */
const GROWS = 0.4;
/** Its middle, over the top of the head. */
const OVER_PX = 24;

export class HeldCoin {
  private readonly at: HTMLElement;
  private readonly coin: HTMLElement;
  private where: Glass = { x: 0, y: 0 };
  private size = 1;

  constructor(private readonly host: HTMLElement) {
    this.at = hangCoin(host, 0);
    this.at.className = 'held-coin';
    this.coin = this.at.firstElementChild as HTMLElement;
    this.at.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: SHOWN_AFTER_MS, fill: 'both' });
    if (!wantsCalm()) {
      this.at.firstElementChild?.firstElementChild?.animate(
        [{ transform: 'translateY(-2.5px)' }, { transform: 'translateY(2.5px)' }],
        { duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' },
      );
    }
  }

  /** Over the top of whoever holds it, in the page's own pixels. */
  place(head: Glass): void {
    this.where = { x: head.x, y: head.y - OVER_PX };
    this.at.style.transform = `translate(${this.where.x}px, ${this.where.y}px)`;
  }

  /** A note was played; `share` of the line is behind it now. */
  note(share: number): void {
    const from = this.size;
    this.size = 1 + GROWS * share;
    const up = wantsCalm() ? 0 : -9;
    this.coin.style.transform = `scale(${this.size})`;
    this.coin.animate(
      [
        { transform: `translateY(0) scale(${from})` },
        { transform: `translateY(${up}px) scale(${this.size * 1.12})`, offset: 0.35 },
        { transform: `translateY(0) scale(${this.size})` },
      ],
      { duration: 300, easing: 'ease-out' },
    );
  }

  /** Over to `purse`, as `count` coins; `landed` is called as each gets there. */
  pay(purse: Glass, count: number, landed: () => void): void {
    this.at.remove();
    flyCoins(this.host, this.where, purse, count, landed, this.size);
  }

  /** Back in the pocket. */
  putAway(): void {
    const { at } = this;
    const gone = (): void => at.remove();
    at.animate([{ opacity: getComputedStyle(at).opacity }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(gone, gone);
  }
}

/**
 * `count` coins from one place on the glass to the purse; `landed` is called as each gets there.
 * `round`: corners to go by, where words lie on the straight way.
 */
export function flyCoins(host: HTMLElement, from: Glass, purse: Glass, count: number, landed: () => void, size = 1, round: readonly Glass[] = []): void {
  const way = round.length > 0 ? coinFlight([from, ...round, purse]) : null;
  for (let i = 0; i < count; i++) {
    const flying = hangCoin(host, i);
    flying.className = 'paid-coin';
    const { x, y } = from;
    const go = (px: number, py: number, scale: number) => `translate(${px}px, ${py}px) scale(${scale})`;
    // Out to the side first: seen to leave, and round the words.
    const frames: Keyframe[] = wantsCalm()
      ? [{ transform: go(purse.x, purse.y, 1), opacity: 0 }, { transform: go(purse.x, purse.y, 1), opacity: 1 }]
      : way
        ? way.map((p, at) => ({ transform: go(p.x, p.y, size + (0.6 - size) * (at / (way.length - 1)) ** 3), opacity: 1 }))
        : [
          { transform: go(x, y, size), opacity: 1, easing: 'ease-out' },
          { transform: go(x + (purse.x - x) * 0.85, y - (y - purse.y) * 0.2, size * 1.1), opacity: 1, offset: 0.45, easing: 'ease-in' },
          { transform: go(purse.x, purse.y, 0.6), opacity: 1 },
        ];
    const end = (): void => {
      flying.remove();
      landed();
    };
    flying.animate(frames, { duration: way ? ROUND_MS : FLIGHT_MS, delay: i * BETWEEN_MS, fill: 'both' }).finished.then(end, end);
  }
}

function hangCoin(host: HTMLElement, behind: number): HTMLElement {
  const at = document.createElement('div');
  at.setAttribute('aria-hidden', 'true');
  Object.assign(at.style, {
    position: 'absolute',
    left: `${-COIN_PX / 2}px`,
    top: `${-COIN_PX / 2}px`,
    width: `${COIN_PX}px`,
    height: `${COIN_PX}px`,
    zIndex: String(3 - behind),
    pointerEvents: 'none',
    filter: 'drop-shadow(0 0 1.5px rgba(255, 243, 214, 0.9)) drop-shadow(0 1px 3px rgba(40, 26, 12, 0.7))',
  });
  const coin = document.createElement('div');
  const mark = coinMark(COIN_PX);
  mark.style.opacity = '1';
  mark.style.display = 'block';
  coin.appendChild(mark);
  at.appendChild(coin);
  host.appendChild(at);
  return at;
}
