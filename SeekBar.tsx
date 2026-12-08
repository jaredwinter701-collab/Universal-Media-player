'use client';
import { useRef, useState } from 'react';
import { formatTime, type Chapter } from '@media-player/core';

export type SeekBarProps = {
  currentTime: number;
  duration: number;
  buffered: TimeRanges | null;
  chapters: Chapter[];
  onSeek: (time: number) => void;
};

export function SeekBar({ currentTime, duration, buffered, chapters, onSeek }: SeekBarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);

  const timeAt = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * duration;
  };
  const pct = (t: number) => (duration > 0 ? (t / duration) * 100 : 0);

  let bufferedEnd = 0;
  if (buffered) {
    for (let i = 0; i < buffered.length; i++) {
      if (buffered.start(i) <= currentTime) bufferedEnd = Math.max(bufferedEnd, buffered.end(i));
    }
  }
  const shown = drag ?? currentTime;
  const chapter = hover != null ? [...chapters].reverse().find((c) => c.start <= hover) : undefined;

  return (
    <div
      ref={ref}
      className="mp-seek"
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(shown)}
      aria-valuetext={`${formatTime(shown)} of ${formatTime(duration)}`}
      onPointerDown={(e) => { if (!duration) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(timeAt(e.clientX)); }}
      onPointerMove={(e) => { if (!duration) return; const t = timeAt(e.clientX); setHover(t); if (drag != null) setDrag(t); }}
      onPointerUp={(e) => { if (drag != null) onSeek(timeAt(e.clientX)); setDrag(null); }}
      onPointerLeave={() => setHover(null)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 30 : 5;
        if (e.key === 'ArrowRight') onSeek(currentTime + step);
        else if (e.key === 'ArrowLeft') onSeek(currentTime - step);
        else if (e.key === 'Home') onSeek(0);
        else if (e.key === 'End') onSeek(duration);
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="mp-seek-track">
        <div className="mp-seek-buffered" style={{ width: `${pct(bufferedEnd)}%` }} />
        <div className="mp-seek-played" style={{ width: `${pct(shown)}%` }} />
        {chapters.filter((c) => c.start > 0).map((c) => (
          <span key={c.start} className="mp-seek-chapter" style={{ left: `${pct(c.start)}%` }} />
        ))}
      </div>
      <div className="mp-seek-thumb" style={{ left: `${pct(shown)}%` }} />
      {hover != null && duration > 0 && (
        <div className="mp-seek-preview" style={{ left: `${pct(hover)}%` }}>
          {chapter && <span>{chapter.title}</span>}
          {formatTime(hover)}
        </div>
      )}
    </div>
  );
}
