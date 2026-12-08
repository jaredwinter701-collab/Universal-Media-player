import type { PlayerLike, PlayerPlugin } from '../types';

export interface KeyboardOptions {
  seekStep?: number;
  volumeStep?: number;
}

/** Space/K play-pause, arrows seek and volume, M mute, F fullscreen, I picture-in-picture, C captions, 0-9 jump. */
export function keyboardPlugin(opts: KeyboardOptions = {}): PlayerPlugin {
  const seekStep = opts.seekStep ?? 5;
  const volStep = opts.volumeStep ?? 0.05;
  let off: (() => void) | null = null;

  return {
    name: 'keyboard',
    setup(p: PlayerLike) {
      const root = p.rootElement;
      if (!root.hasAttribute('tabindex')) root.tabIndex = 0;

      const onKey = (e: KeyboardEvent) => {
        const t = e.target as HTMLElement;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
        if (t.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;

        const s = p.getState();
        const toggle = () => (s.paused ? p.play().catch(() => {}) : p.pause());
        const actions: Record<string, () => unknown> = {
          ' ': toggle,
          k: toggle,
          ArrowRight: () => p.seek(s.currentTime + seekStep),
          ArrowLeft: () => p.seek(s.currentTime - seekStep),
          ArrowUp: () => p.setVolume(s.volume + volStep),
          ArrowDown: () => p.setVolume(s.volume - volStep),
          m: () => p.setMuted(!s.muted),
          f: () => (s.fullscreen ? p.exitFullscreen() : p.enterFullscreen()).catch(() => {}),
          i: () => p.togglePip().catch(() => {}),
          c: () => {
            if (s.subtitleTracks.length) p.setSubtitle(s.currentSubtitle ? null : s.subtitleTracks[0].id);
          },
        };
        for (let n = 0; n <= 9; n++) actions[String(n)] = () => p.seek((s.duration * n) / 10);

        const fn = actions[e.key];
        if (fn) { e.preventDefault(); fn(); }
      };

      root.addEventListener('keydown', onKey);
      off = () => root.removeEventListener('keydown', onKey);
    },
    dispose() { off?.(); off = null; },
  };
}
