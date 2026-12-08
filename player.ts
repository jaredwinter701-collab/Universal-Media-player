import { TypedEmitter } from './event-emitter';
import { pickAdapter } from './adapters';
import type {
  MediaSource, PlayerEventMap, PlayerLike, PlayerOptions,
  PlayerPlugin, PlayerSnapshot, PlaybackAdapter, SubtitleTrack,
} from './types';

export class Player implements PlayerLike {
  readonly videoElement: HTMLVideoElement;
  readonly rootElement: HTMLElement;

  private emitter = new TypedEmitter<PlayerEventMap>();
  private plugins = new Map<string, PlayerPlugin>();
  private adapter: PlaybackAdapter | null = null;
  private source: MediaSource | null = null;
  private ready = false;
  private disposed = false;
  private cleanupFns: Array<() => void> = [];
  private trackElements: HTMLTrackElement[] = [];

  constructor(opts: PlayerOptions) {
    if (!opts.container) throw new Error('Player: container required');
    this.rootElement = opts.container;
    this.rootElement.classList.add('mp-root');

    this.videoElement = document.createElement('video');
    this.videoElement.className = 'mp-video';
    this.videoElement.playsInline = true;
    this.videoElement.preload = 'metadata';
    this.videoElement.crossOrigin = opts.crossOrigin ? 'anonymous' : '';
    this.rootElement.appendChild(this.videoElement);

    if (opts.poster) this.videoElement.poster = opts.poster;
    if (opts.muted) this.videoElement.muted = true;
    if (typeof opts.volume === 'number') this.videoElement.volume = opts.volume;
    if (typeof opts.playbackRate === 'number') this.videoElement.playbackRate = opts.playbackRate;

    this.bindNativeEvents();

    if (opts.source) {
      this.load(opts.source);
      if (opts.autoplay) this.play().catch(() => {});
    }
  }

  on<K extends keyof PlayerEventMap>(e: K, fn: (p: PlayerEventMap[K]) => void) {
    return this.emitter.on(e, fn);
  }
  off<K extends keyof PlayerEventMap>(e: K, fn: (p: PlayerEventMap[K]) => void) {
    this.emitter.off(e, fn);
  }

  async play() { return this.videoElement.play(); }
  pause() { this.videoElement.pause(); }
  seek(t: number) {
    const d = this.getState().duration || t;
    this.videoElement.currentTime = Math.max(0, Math.min(t, d));
  }
  setVolume(v: number) { this.videoElement.volume = Math.max(0, Math.min(1, v)); }
  setMuted(m: boolean) { this.videoElement.muted = m; }
  setPlaybackRate(r: number) { this.videoElement.playbackRate = r; }
  setQuality(i: number) { this.adapter?.setQuality(i); }
  setAudioTrack(id: string) { this.adapter?.setAudioTrack(id); }

  setSubtitle(id: string | null): void {
    for (const t of this.trackElements) t.track.mode = 'disabled';
    if (!id) {
      this.emitter.emit('subtitlechange', { track: null });
      return;
    }
    const el = this.trackElements.find((e) => e.dataset.trackId === id);
    if (el) {
      el.track.mode = 'showing';
      const tr = this.source?.subtitles?.find((s) => s.id === id) || null;
      this.emitter.emit('subtitlechange', { track: tr });
    }
  }

  async togglePip(): Promise<void> {
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else if (document.pictureInPictureEnabled) await this.videoElement.requestPictureInPicture();
  }

  async enterFullscreen(): Promise<void> {
    const root = this.rootElement;
    if (root.requestFullscreen) await root.requestFullscreen();
    else (this.videoElement as any).webkitEnterFullscreen?.(); // iOS Safari
  }

  async exitFullscreen(): Promise<void> {
    if (document.fullscreenElement) await document.exitFullscreen();
  }

  getState(): PlayerSnapshot {
    const v = this.videoElement;
    const a = this.adapter;
    const showing = this.trackElements.find((t) => t.track.mode === 'showing');
    const subs = this.source?.subtitles ?? [];
    return {
      currentTime: v.currentTime,
      duration: Number.isFinite(v.duration) ? v.duration : 0,
      paused: v.paused,
      volume: v.volume,
      muted: v.muted,
      playbackRate: v.playbackRate,
      ready: this.ready,
      buffered: v.buffered ?? null,
      source: this.source,
      qualities: a?.getQualities() ?? [],
      currentQuality: a?.getCurrentQuality() ?? null,
      audioTracks: a?.getAudioTracks() ?? [],
      currentAudio: a?.getCurrentAudio() ?? null,
      subtitleTracks: subs,
      currentSubtitle: subs.find((s) => s.id === showing?.dataset.trackId) ?? null,
      chapters: this.source?.chapters ?? [],
      pip: document.pictureInPictureElement === v,
      fullscreen: document.fullscreenElement === this.rootElement,
    };
  }

  load(source: MediaSource): void {
    if (this.disposed) return;
    this.adapter?.destroy();
    this.ready = false;
    this.source = source;
    for (const t of this.trackElements) t.remove();
    this.trackElements = [];
    if (source.poster) this.videoElement.poster = source.poster;

    const adapter = pickAdapter(source, this.videoElement);
    this.adapter = adapter;
    adapter.attach(this.videoElement, source)
      .then(() => { if (this.adapter === adapter) this.mountSubtitles(source.subtitles ?? []); })
      .catch((err) => this.emitter.emit('error', { message: err?.message || 'Failed to load source' }));
    this.emitter.emit('sourcechange', { src: source.src, type: source.type });
  }

  addPlugin(plugin: PlayerPlugin): void {
    if (this.plugins.has(plugin.name)) this.removePlugin(plugin.name);
    this.plugins.set(plugin.name, plugin);
    Promise.resolve(plugin.setup(this)).catch((err) => console.error(`[player] plugin ${plugin.name}`, err));
  }

  removePlugin(name: string): void {
    const p = this.plugins.get(name);
    if (!p) return;
    this.plugins.delete(name);
    Promise.resolve(p.dispose?.()).catch(() => {});
  }

  dispose(): void {
    if (this.disposed) return;
    for (const name of [...this.plugins.keys()]) this.removePlugin(name);
    this.adapter?.destroy();
    this.adapter = null;
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
    this.videoElement.remove();
    this.emitter.emit('dispose', undefined);
    this.emitter.clear();
    this.disposed = true;
  }

  private mountSubtitles(subs: SubtitleTrack[]): void {
    for (const s of subs) {
      const el = document.createElement('track');
      el.kind = 'subtitles';
      el.label = s.label;
      if (s.language) el.srclang = s.language;
      el.src = s.src;
      el.dataset.trackId = s.id;
      if (s.default) el.default = true;
      this.videoElement.appendChild(el);
      el.track.mode = s.default ? 'showing' : 'disabled';
      this.trackElements.push(el);
    }
  }

  private bindNativeEvents(): void {
    const v = this.videoElement;
    const e = this.emitter;
    const on = (name: string, fn: () => void, target: EventTarget = v) => {
      target.addEventListener(name, fn);
      this.cleanupFns.push(() => target.removeEventListener(name, fn));
    };
    on('loadedmetadata', () => { this.ready = true; e.emit('ready', { duration: v.duration }); });
    on('play', () => e.emit('play', undefined));
    on('pause', () => e.emit('pause', undefined));
    on('ended', () => e.emit('ended', undefined));
    on('waiting', () => e.emit('waiting', undefined));
    on('canplay', () => e.emit('canplay', undefined));
    on('timeupdate', () => e.emit('timeupdate', { currentTime: v.currentTime, duration: v.duration }));
    on('durationchange', () => e.emit('durationchange', { duration: v.duration }));
    on('volumechange', () => e.emit('volumechange', { volume: v.volume, muted: v.muted }));
    on('ratechange', () => e.emit('ratechange', { playbackRate: v.playbackRate }));
    on('seeking', () => e.emit('seeking', { currentTime: v.currentTime }));
    on('seeked', () => e.emit('seeked', { currentTime: v.currentTime }));
    on('progress', () => e.emit('buffered', { ranges: v.buffered ?? null }));
    on('error', () => e.emit('error', { message: v.error?.message || 'Media error', code: v.error?.code }));
    on('enterpictureinpicture', () => e.emit('enterpip', undefined));
    on('leavepictureinpicture', () => e.emit('leavepip', undefined));
    on('fullscreenchange', () => e.emit('fullscreenchange', { fullscreen: document.fullscreenElement === this.rootElement }), document);
  }
}
