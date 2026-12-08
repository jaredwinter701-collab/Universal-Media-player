'use client';
import { useState } from 'react';
import type { PlayerSnapshot } from '@media-player/core';

export type SettingsMenuProps = {
  state: PlayerSnapshot;
  onRate: (rate: number) => void;
  onQuality: (index: number) => void;
  onAudio: (id: string) => void;
  onSubtitle: (id: string | null) => void;
  onClose: () => void;
};

type Panel = 'main' | 'speed' | 'quality' | 'audio' | 'subtitles';
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const rateLabel = (r: number) => (r === 1 ? 'Normal' : `${r}×`);

function Option({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button role="menuitemradio" aria-checked={on} className={on ? 'mp-opt on' : 'mp-opt'} onClick={onClick}>
      {label}
    </button>
  );
}

export function SettingsMenu({ state, onRate, onQuality, onAudio, onSubtitle, onClose }: SettingsMenuProps) {
  const [panel, setPanel] = useState<Panel>('main');
  const choose = (fn: () => void) => () => { fn(); setPanel('main'); };
  const quality = state.currentQuality == null ? 'Auto' : state.qualities[state.currentQuality]?.name ?? 'Auto';
  const audio = state.audioTracks.find((t) => t.id === state.currentAudio)?.name ?? 'Default';

  return (
    <div className="mp-menu" role="menu" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
      {panel === 'main' && (
        <>
          <button className="mp-row" onClick={() => setPanel('speed')}>Speed<span>{rateLabel(state.playbackRate)}</span></button>
          {state.qualities.length > 0 && (
            <button className="mp-row" onClick={() => setPanel('quality')}>Quality<span>{quality}</span></button>
          )}
          {state.audioTracks.length > 1 && (
            <button className="mp-row" onClick={() => setPanel('audio')}>Audio<span>{audio}</span></button>
          )}
          {state.subtitleTracks.length > 0 && (
            <button className="mp-row" onClick={() => setPanel('subtitles')}>Subtitles<span>{state.currentSubtitle?.label ?? 'Off'}</span></button>
          )}
        </>
      )}
      {panel !== 'main' && <button className="mp-back" onClick={() => setPanel('main')}>Back</button>}
      {panel === 'speed' && RATES.map((r) => (
        <Option key={r} on={state.playbackRate === r} label={rateLabel(r)} onClick={choose(() => onRate(r))} />
      ))}
      {panel === 'quality' && (
        <>
          <Option on={state.currentQuality == null} label="Auto" onClick={choose(() => onQuality(-1))} />
          {state.qualities.map((q) => (
            <Option key={q.id} on={state.currentQuality === q.id} label={q.name} onClick={choose(() => onQuality(q.id))} />
          ))}
        </>
      )}
      {panel === 'audio' && state.audioTracks.map((t) => (
        <Option key={t.id} on={state.currentAudio === t.id} label={t.name} onClick={choose(() => onAudio(t.id))} />
      ))}
      {panel === 'subtitles' && (
        <>
          <Option on={!state.currentSubtitle} label="Off" onClick={choose(() => onSubtitle(null))} />
          {state.subtitleTracks.map((t) => (
            <Option key={t.id} on={state.currentSubtitle?.id === t.id} label={t.label} onClick={choose(() => onSubtitle(t.id))} />
          ))}
        </>
      )}
    </div>
  );
}
