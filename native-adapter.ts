import { BaseAdapter } from './base';
import type { MediaSource } from '../types';

export class NativeAdapter extends BaseAdapter {
  name = 'native';

  async attach(video: HTMLVideoElement, source: MediaSource): Promise<void> {
    this.video = video;
    video.src = source.src;
  }

  detach(): void {
    if (this.video) {
      this.video.removeAttribute('src');
      this.video.load();
    }
    this.video = null;
  }

  destroy(): void { this.detach(); }
}
