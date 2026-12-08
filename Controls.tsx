'use client';
import { useState } from 'react';
import { formatTime, type Player, type PlayerSnapshot } from '@media-player/core';
import { SeekBar } from './SeekBar';
import { SettingsMenu } from './SettingsMenu';
import * as I from './icons';

export type ControlsProps = {
  player: Player;
  state: PlayerSnapshot;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
};

export function Controls({ player, state, hasPrev, hasNext, onPrev, onNext }: ControlsProps) {
  const [menu, setMenu] = useState(false);
  const muted = state.muted || state.volume === 0;

  return (
    <div className="mp-controls" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <SeekBar
        currentTime={state.currentTime}
        duration={state.duration}
        buffered={state.buffered}
        chapters={state.chapters}
        onSeek={(t) => player.seek(t)}
      />
      <div className="mp-bar">
        {hasPrev && <button aria-label="Previous" onClick={onPrev}><I.PrevIcon /></button>}
        <button aria-label={state.paused ? 'Play' : 'Pause'} onClick={() => (state.paused ? player.play().catch(() => {}) : player.pause())}>
          {state.paused ? <I.PlayIcon /> : <I.PauseIcon />}
        </button>
        {hasNext && <button aria-label="Next" onClick={onNext}><I.NextIcon /></button>}
        <button aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => player.setMuted(!state.muted)}>
          {muted ? <I.MuteIcon /> : <I.VolumeIcon />}
        </button>
        <input
          className="mp-volume"
          type="range"
          min={0}
          max={1}
          step={0.05}
          aria-label="Volume"
          value={state.muted ? 0 : state.volume}
          onChange={(e) => { player.setMuted(false); player.setVolume(Number(e.target.value)); }}
        />
        <span className="mp-time">{formatTime(state.currentTime)} / {formatTime(state.duration)}</span>
        <span className="mp-spacer" />
        <div className="mp-menu-wrap">
          <button aria-label="Settings" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <I.SettingsIcon />
          </button>
          {menu && (
            <SettingsMenu
              state={state}
              onClose={() => setMenu(false)}
              onRate={(r) => player.setPlaybackRate(r)}
              onQuality={(i) => player.setQuality(i)}
              onAudio={(id) => player.setAudioTrack(id)}
              onSubtitle={(id) => player.setSubtitle(id)}
            />
          )}
        </div>
        <button aria-label="Picture in picture" onClick={() => player.togglePip().catch(() => {})}><I.PipIcon /></button>
        <button
          aria-label={state.fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          onClick={() => (state.fullscreen ? player.exitFullscreen() : player.enterFullscreen()).catch(() => {})}
        >
          {state.fullscreen ? <I.ExitFullscreenIcon /> : <I.FullscreenIcon />}
        </button>
      </div>
    </div>
  );
}
