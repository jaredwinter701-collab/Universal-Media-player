import type { PlayerLike, PlayerPlugin } from '../types';

export interface PipOptions {
  /** Try to enter picture-in-picture when the tab is hidden while playing. Browsers may block this without a user gesture. */
  autoEnterOnHide?: boolean;
}

export function pipPlugin(opts: PipOptions = {}): PlayerPlugin {
  let off: (() => void) | null = null;

  return {
    name: 'pip',
    setup(p: PlayerLike) {
      const v = p.videoElement;
      if (typeof document === 'undefined' || !document.pictureInPictureEnabled) {
        v.disablePictureInPicture = true;
        return;
      }
      if (!opts.autoEnterOnHide) return;
      v.setAttribute('autopictureinpicture', ''); // Chromium hint for installed web apps
      const onVisibility = () => {
        const s = p.getState();
        if (document.hidden && !s.paused && !s.pip) v.requestPictureInPicture().catch(() => {});
      };
      document.addEventListener('visibilitychange', onVisibility);
      off = () => document.removeEventListener('visibilitychange', onVisibility);
    },
    dispose() { off?.(); off = null; },
  };
}
