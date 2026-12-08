import { BaseAdapter } from './base';
import type { MediaSource, QualityLevel, AudioTrackInfo } from '../types';

export class HlsAdapter extends BaseAdapter {
  name = 'hls';
  private hls: any = null;

  async attach(video: HTMLVideoElement, source: MediaSource): Promise<void> {
    this.video = video;
    const mod: any = await import('hls.js');
    const Hls = mod.default ?? mod;

    if (!Hls.isSupported?.()) {
      video.src = source.src;
      return;
    }
    const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
    this.hls = hls;
    hls.loadSource(source.src);
    hls.attachMedia(video);
    hls.on(Hls.Events.ERROR, (_: any, data: any) => {
      if (data?.fatal) console.error('[hls] fatal', data);
    });
  }

  detach(): void { this.destroy(); }

  destroy(): void {
    if (this.hls) { try { this.hls.destroy(); } catch {} this.hls = null; }
    this.video = null;
  }

  getQualities(): QualityLevel[] {
    if (!this.hls) return [];
    return (this.hls.levels || []).map((l: any, i: number) => ({
      id: i,
      height: l.height,
      width: l.width,
      bitrate: l.bitrate,
      name: l.height ? `${l.height}p` : `${Math.round(l.bitrate / 1000)}kbps`,
    }));
  }

  setQuality(index: number): void {
    if (!this.hls) return;
    this.hls.currentLevel = index;
  }

  getCurrentQuality(): number | null {
    if (!this.hls) return null;
    return this.hls.currentLevel >= 0 ? this.hls.currentLevel : null;
  }

  getAudioTracks(): AudioTrackInfo[] {
    if (!this.hls) return [];
    return (this.hls.audioTracks || []).map((t: any, i: number) => ({
      id: String(i),
      name: t.name || t.lang || `Track ${i + 1}`,
      language: t.lang,
    }));
  }

  setAudioTrack(id: string): void {
    if (this.hls) this.hls.audioTrack = Number(id);
  }

  getCurrentAudio(): string | null {
    if (!this.hls) return null;
    return String(this.hls.audioTrack ?? 0);
  }
}
