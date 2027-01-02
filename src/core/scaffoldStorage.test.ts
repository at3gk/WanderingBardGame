import { afterEach, describe, expect, it } from 'vitest';
import { rememberLine } from './fireLine';
import { askedByName, askOutright, claimOf, createScaffold, encounter, FireAnswers } from './scaffold';
import { currentLabelStyle, loadScaffold, saveScaffold, setLabelStyle } from './scaffoldStorage';

/** Private to `scaffoldStorage.ts`, repeated here for the same reason `keepsake.test.ts` does. */
const LEARN_KEY = 'wb.learn.v1';

const NOW = 1_785_000_000_000;

// ---------------------------------------------------------------------------
// Storage stubbing — the same shape as keepsake.test.ts / journey.test.ts
// ---------------------------------------------------------------------------

function installStorage(impl: Partial<Storage> | null): void {
  if (impl === null) {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: undefined });
    return;
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: impl });
}

function memoryStorage(): Storage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    length: 0,
    clear: () => map.clear(),
    key: () => null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  } as Storage & { map: Map<string, string> };
}

afterEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: undefined });
});

describe('label style (ROADMAP task 191 piece 2a)', () => {
  it('defaults to letter with no storage at all', () => {
    installStorage(null);
    loadScaffold(NOW);
    expect(currentLabelStyle()).toBe('letter');
  });

  it('defaults to letter for a record with no l field', () => {
    const store = memoryStorage();
    store.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: {} }));
    installStorage(store);
    loadScaffold(NOW);
    expect(currentLabelStyle()).toBe('letter');
  });

  it('rejects a garbage l value as letter', () => {
    const store = memoryStorage();
    store.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: {}, l: 'nonsense' }));
    installStorage(store);
    loadScaffold(NOW);
    expect(currentLabelStyle()).toBe('letter');
  });

  it('round-trips solfege through save and load', () => {
    const store = memoryStorage();
    installStorage(store);
    const state = loadScaffold(NOW);

    setLabelStyle('solfege', state);
    expect(currentLabelStyle()).toBe('solfege');

    const raw = JSON.parse(store.map.get(LEARN_KEY) as string);
    expect(raw.l).toBe('solfege');

    loadScaffold(NOW);
    expect(currentLabelStyle()).toBe('solfege');
  });

  it('a fresh load does not inherit a previous load’s style', () => {
    const solfegeStore = memoryStorage();
    solfegeStore.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: {}, l: 'solfege' }));
    installStorage(solfegeStore);
    loadScaffold(NOW);
    expect(currentLabelStyle()).toBe('solfege');

    installStorage(null);
    loadScaffold(NOW);
    expect(currentLabelStyle()).toBe('letter');
  });

  it('omits the l field entirely when the style is letter', () => {
    const store = memoryStorage();
    installStorage(store);
    const state = createScaffold();
    saveScaffold(state, true, NOW);

    const raw = JSON.parse(store.map.get(LEARN_KEY) as string);
    expect(raw.l).toBeUndefined();
  });
});

describe('one sitting (run 447)', () => {
  const HOUR = 3_600_000;
  const drill = () => {
    installStorage(memoryStorage());
    const state = createScaffold();
    for (let i = 0; i < 40; i++) encounter(state, 2);
    saveScaffold(state, true, NOW);
    return state.positions[2].strength;
  };
  const reopenedAfter = (ms: number) => {
    const back = loadScaffold(NOW + ms);
    for (let i = 0; i < 40; i++) encounter(back, 2);
    return back.positions[2].strength;
  };

  it('is not started again by closing the game and opening it', () => {
    const strength = drill();
    expect(reopenedAfter(HOUR)).toBe(strength);
  });

  it('is over after an evening away', () => {
    const strength = drill();
    expect(reopenedAfter(5 * HOUR)).toBeGreaterThan(strength);
  });

  it('reads nonsense as a new sitting', () => {
    const store = memoryStorage();
    store.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: { 2: [6, 6, 3], 3: [6, 6, 3] }, g: { 2: [1, 999], 3: 'x', 9: [1, 2] } }));
    installStorage(store);
    const back = loadScaffold(NOW + HOUR);
    expect(back.positions[2]).toMatchObject({ gained: 0, cap: 7 });
    expect(back.positions[3]).toMatchObject({ gained: 0, cap: 7 });
  });
});

describe('places found by name (run 437)', () => {
  it('come back after a save, and older saves read as none', () => {
    const store = memoryStorage();
    installStorage(store);
    const state = createScaffold();
    encounter(state, 2);
    askedByName(state, 3, true);
    saveScaffold(state, true, NOW);
    expect(JSON.parse(store.map.get(LEARN_KEY) as string).p[2]).toHaveLength(3);

    const back = loadScaffold(NOW);
    expect(back.positions[3].found).toBe(1);
    expect(back.positions[2].found).toBeUndefined();
    expect(back.positions[2].strength).toBe(1);
  });
});

describe('names to ask for again (run 645)', () => {
  it('come back after the game is closed, and older saves and rubbish read as none', () => {
    const store = memoryStorage();
    installStorage(store);
    const state = createScaffold();
    const answers = new FireAnswers(state);
    answers.answer(2, false);
    answers.answer(3, true);
    encounter(state, 4);
    // Missed at two fires running: no longer owed, and still not known.
    new FireAnswers(state).answer(5, false);
    new FireAnswers(state).answer(5, false);
    askedByName(state, 5, true);
    saveScaffold(state, true, NOW);
    const back = loadScaffold(NOW + 86_400_000);
    expect([2, 3, 4].map((step) => claimOf(back, step))).toEqual(['owed', null, 'new']);
    expect([2, 3, 4, 5].map((step) => askOutright(back, step))).toEqual([false, true, false, false]);
    for (const a of [undefined, null, 7, { 9: 1, x: 1 }]) {
      store.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: { 2: [3, 3, 4] }, a }));
      expect(claimOf(loadScaffold(NOW), 2)).toBe('new');
    }
  });
});

describe('the lines the fire has asked for (run 487)', () => {
  it('come back after the game is closed', () => {
    installStorage(memoryStorage());
    const state = createScaffold();
    state.lines = ['2 1 0', '4 2 4'];
    saveScaffold(state, true, NOW);
    expect(loadScaffold(NOW + 86_400_000).lines).toEqual(['2 1 0', '4 2 4']);
  });

  it('are nothing in an older save, and rubbish is dropped', () => {
    const store = memoryStorage();
    installStorage(store);
    store.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: {} }));
    expect(loadScaffold(NOW).lines).toBeUndefined();
    store.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: {}, f: [3, null, '2 1 0'] }));
    expect(loadScaffold(NOW).lines).toEqual(['2 1 0']);
  });

  it('keep the four of an older save, and grow to every fire before the festival (M186)', () => {
    const store = memoryStorage();
    installStorage(store);
    const four = ['2 1 0', '4 2 4', '0 0 4', '5 4 3'];
    store.map.set(LEARN_KEY, JSON.stringify({ v: 1, t: NOW, p: {}, f: four }));
    const state = loadScaffold(NOW);
    expect(state.lines).toEqual(four);
    for (let fire = 0; fire < 12; fire++) {
      state.lines = rememberLine(state.lines ?? [], [{ step: fire, semitone: 0, beats: 1, value: 1, asked: true }]);
      saveScaffold(state, true, NOW);
      expect(loadScaffold(NOW).lines).toEqual(state.lines);
    }
    expect(state.lines).toHaveLength(12);
    expect(state.lines![0]).toBe('0');
  });
});
