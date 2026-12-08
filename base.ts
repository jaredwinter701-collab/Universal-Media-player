import type { PlaybackAdapter } from '../types';

export abstract class BaseAdapter implements PlaybackAdapter {
  abstract name: string;
  protected video: HTMLVideoElement | null = null;

  abstract attach(video: HTMLVideoElement, source: any): Promise<void>;
  abstract detach(): void;
  abstract destroy(): void;

  getQualities() { return []; } // FIXME: these defaults infer never[] / null, so subclass overrides fail typecheck (TS2416); annotate return types from PlaybackAdapter
  setQuality(_: number): void {}
  getCurrentQuality() { return null; }
  getAudioTracks() { return []; }
  setAudioTrack(_: string): void {}
  getCurrentAudio() { return null; }
}
