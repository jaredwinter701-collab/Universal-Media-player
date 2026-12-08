'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Player as CorePlayer,
  keyboardPlugin,
  persistProgressPlugin,
  pipPlugin,
  type MediaSource,
  type PlayerEventMap,
  type PlayerPlugin,
  type PlayerSnapshot,
} from '@media-player/core';
import { Controls } from './Controls';

export type PlayerProps = {
  source?: MediaSource;
  playlist?: MediaSource[];
  autoPlay?: boolean;
  /** Extra plugins. Keyboard, PiP and progress persistence are always on. */
  plugins?: PlayerPlugin[];
  className?: string;
  onReady?: (player: CorePlayer) => void;
};

const SYNC_EVENTS: Array<keyof PlayerEventMap> = [
  'ready', 'play', 'pause', 'timeupdate', 'durationchange', 'volumechange', 'ratechange', 'seeked',
  'canplay', 'buffered', 'sourcechange', 'qualitychange', 'audiochange', 'subtitlechange',
  'enterpip', 'leavepip', 'fullscreenchange',
];

const nameOf = (s: MediaSource) => decodeURIComponent(s.src.split('/').pop()?.split('?')[0] || s.src);

export function Player({ source, playlist, autoPlay, plugins = [], className, onReady }: PlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>();
  const [player, setPlayer] = useState<CorePlayer | null>(null);
  const [state, setState] = useState<PlayerSnapshot | null>(null);
  const [index, setIndex] = useState(0);
  const [idle, setIdle] = useState(false);

  const list = playlist?.length ? playlist : source ? [source] : [];
  const current = list[index] as MediaSource | undefined;

  useEffect(() => {
    const p = new CorePlayer({ container: rootRef.current!, crossOrigin: true });
    for (const pl of [keyboardPlugin(), pipPlugin(), persistProgressPlugin(), ...plugins]) p.addPlugin(pl);
    const sync = () => setState(p.getState());
    const offs = SYNC_EVENTS.map((e) => p.on(e, sync));
    setPlayer(p);
    sync();
    onReady?.(p);
    return () => { offs.forEach((off) => off()); p.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!player || !current) return;
    player.load(current);
    if (autoPlay || index > 0) player.play().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, current?.src]);

  useEffect(() => {
    if (!player) return;
    return player.on('ended', () => setIndex((i) => (i + 1 < list.length ? i + 1 : i)));
  }, [player, list.length]);

  useEffect(() => { if (index >= list.length) setIndex(0); }, [index, list.length]);

  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), 3000);
  }, []);
  useEffect(() => () => clearTimeout(idleTimer.current), []);

  const hide = idle && state != null && !state.paused;

  return (
    <div className={`mp-wrap${className ? ` ${className}` : ''}`}>
      <div
        ref={rootRef}
        className={`mp-player${hide ? ' mp-idle' : ''}`}
        tabIndex={0}
        onPointerMove={wake}
        onClick={() => { if (player && state) (state.paused ? player.play().catch(() => {}) : player.pause()); }}
        onDoubleClick={() => { if (player && state) (state.fullscreen ? player.exitFullscreen() : player.enterFullscreen()).catch(() => {}); }}
      >
        {player && state && (
          <Controls
            player={player}
            state={state}
            hasPrev={index > 0}
            hasNext={index + 1 < list.length}
            onPrev={() => setIndex((i) => Math.max(0, i - 1))}
            onNext={() => setIndex((i) => Math.min(list.length - 1, i + 1))}
          />
        )}
      </div>
      {list.length > 1 && (
        <ol className="mp-playlist" aria-label="Playlist">
          {list.map((s, i) => (
            <li key={`${s.src}-${i}`}>
              <button className={i === index ? 'on' : ''} aria-current={i === index} onClick={() => setIndex(i)}>
                {i + 1}. {nameOf(s)}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
