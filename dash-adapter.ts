import { BaseAdapter } from './base';
import type { MediaSource, QualityLevel, AudioTrackInfo } from '../types';

export class DashAdapter extends BaseAdapter {
  name = 'dash';
  private dash: any = null;

  async attach(video: HTMLVideoElement, source: MediaSource): Promise<void> {
    this.video = video;
    const mod: any = await import('dashjs');
    const dashjs = mod.default ?? mod;
    const player = dashjs.MediaPlayer().create();
    player.initialize(video, source.src, false);
    this.dash = player;
  }

  detach(): void { this.destroy(); }

  destroy(): void {
    if (this.dash) { try { this.dash.reset(); } catch {} this.dash = null; }
    this.video = null;
  }

  getQualities(): QualityLevel[] {
    if (!this.dash) return [];
    const bitrates = this.dash.getBitrateInfoListFor('video') || [];
    return bitrates.map((b: any, i: number) => ({
      id: i,
      height: b.height,
      width: b.width,
      bitrate: b.bitrate,
      name: b.height ? `${b.height}p` : `${Math.round(b.bitrate / 1000)}kbps`,
    }));
  }

  setQuality(index: number): void {
    if (this.dash) this.dash.setQualityFor('video', index);
  }

  getCurrentQuality(): number | null {
    if (!this.dash) return null;
    return this.dash.getQualityFor('video') ?? null;
  }

  getAudioTracks(): AudioTrackInfo[] {
    if (!this.dash) return [];
    return (this.dash.getTracksFor('audio') || []).map((t: any, i: number) => ({
      id: String(i),
      name: t.labels?.[0]?.text || t.lang || `Audio ${i + 1}`,
      language: t.lang,
    }));
  }

  setAudioTrack(id: string): void {
    if (!this.dash) return;
    const tracks = this.dash.getTracksFor('audio');
    const t = tracks?.[Number(id)];
    if (t) this.dash.setCurrentTrack(t);
  }

  getCurrentAudio(): string | null {
    if (!this.dash) return null;
    const t = this.dash.getCurrentTrackFor('audio');
    if (!t) return null;
    const tracks = this.dash.getTracksFor('audio') || [];
    return String(tracks.indexOf(t));
  }
}
