import type { PlayerLike, PlayerPlugin } from '../types';

export interface PersistProgressOptions {
  storageKey?: (src: string) => string;
  /** Ignore positions closer than this to the start or end (seconds). */
  minTime?: number;
  /** How often to save while playing (ms). */
  interval?: number;
}

const read = (k: string): number => {
  try { const n = Number(localStorage.getItem(k)); return Number.isFinite(n) ? n : 0; } catch { return 0; }
};
const write = (k: string, v: number | null): void => {
  try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(Math.floor(v))); } catch {}
};

export function persistProgressPlugin(opts: PersistProgressOptions = {}): PlayerPlugin {
  const keyOf = opts.storageKey ?? ((src: string) => `mp:progress:${src}`);
  const min = opts.minTime ?? 5;
  const every = opts.interval ?? 5000;
  const offs: Array<() => void> = [];

  return {
    name: 'persist-progress',
    setup(p: PlayerLike) {
      let last = 0;
      const key = () => { const src = p.getState().source?.src; return src ? keyOf(src) : null; };
      const save = () => {
        const k = key(); const s = p.getState();
        if (!k || s.currentTime < min || s.duration - s.currentTime < min) return;
        write(k, s.currentTime);
      };
      offs.push(
        p.on('ready', ({ duration }) => {
          const k = key(); if (!k) return;
          const t = read(k);
          if (t >= min && t < duration - min) p.seek(t);
        }),
        p.on('timeupdate', () => { if (Date.now() - last > every) { last = Date.now(); save(); } }),
        p.on('pause', save),
        p.on('ended', () => { const k = key(); if (k) write(k, null); }),
      );
      window.addEventListener('pagehide', save);
      offs.push(() => window.removeEventListener('pagehide', save));
    },
    dispose() { offs.splice(0).forEach((fn) => fn()); },
  };
}
