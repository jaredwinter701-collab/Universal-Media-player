import type { PlayerLike, PlayerPlugin } from '../types';

export type AnalyticsEvent = {
  type: 'start' | 'play' | 'pause' | 'seek' | 'ended' | 'error' | 'heartbeat' | 'quality';
  src: string | null;
  time: number;
  /** Total seconds actually watched for this source. */
  watched: number;
  at: number;
  detail?: Record<string, unknown>;
};

export interface AnalyticsOptions {
  /** Batches are POSTed here as JSON (sendBeacon when available). */
  endpoint?: string;
  onEvent?: (e: AnalyticsEvent) => void;
  heartbeatMs?: number;
}

export function analyticsPlugin(opts: AnalyticsOptions = {}): PlayerPlugin {
  const offs: Array<() => void> = [];
  let timer: ReturnType<typeof setInterval> | null = null;
  let queue: AnalyticsEvent[] = [];
  let watched = 0;
  let lastTick: number | null = null;
  let started = false;

  const flush = () => {
    if (!opts.endpoint || !queue.length) return;
    const body = JSON.stringify(queue);
    queue = [];
    const sent = typeof navigator !== 'undefined' && navigator.sendBeacon?.(opts.endpoint, body);
    if (!sent) {
      fetch(opts.endpoint, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    }
  };

  return {
    name: 'analytics',
    setup(p: PlayerLike) {
      const tick = () => {
        const now = performance.now();
        if (lastTick != null) watched += (now - lastTick) / 1000;
        lastTick = p.getState().paused ? null : now;
      };
      const track = (type: AnalyticsEvent['type'], detail?: Record<string, unknown>) => {
        tick();
        const s = p.getState();
        const ev: AnalyticsEvent = { type, src: s.source?.src ?? null, time: s.currentTime, watched: Math.round(watched), at: Date.now(), detail };
        opts.onEvent?.(ev);
        queue.push(ev);
        if (queue.length >= 20) flush();
      };

      offs.push(
        p.on('play', () => { if (!started) { started = true; track('start'); } track('play'); }),
        p.on('pause', () => track('pause')),
        p.on('seeked', ({ currentTime }) => track('seek', { to: currentTime })),
        p.on('ended', () => { track('ended'); flush(); }),
        p.on('error', (e) => track('error', e)),
        p.on('qualitychange', ({ quality }) => track('quality', { quality: quality?.name ?? 'auto' })),
        p.on('sourcechange', () => { flush(); started = false; watched = 0; lastTick = null; }),
      );
      timer = setInterval(() => { if (!p.getState().paused) track('heartbeat'); flush(); }, opts.heartbeatMs ?? 30000);
      window.addEventListener('pagehide', flush);
      offs.push(() => window.removeEventListener('pagehide', flush));
    },
    dispose() {
      if (timer) clearInterval(timer);
      timer = null;
      flush();
      offs.splice(0).forEach((fn) => fn());
    },
  };
}
