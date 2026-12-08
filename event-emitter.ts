export type Listener<T> = (payload: T) => void;

export class TypedEmitter<E extends Record<string, unknown>> {
  private m = new Map<keyof E, Set<Listener<any>>>();

  on<K extends keyof E>(e: K, fn: Listener<E[K]>): () => void {
    if (!this.m.has(e)) this.m.set(e, new Set());
    this.m.get(e)!.add(fn);
    return () => this.off(e, fn);
  }
  off<K extends keyof E>(e: K, fn: Listener<E[K]>): void {
    this.m.get(e)?.delete(fn);
  }
  emit<K extends keyof E>(e: K, p: E[K]): void {
    this.m.get(e)?.forEach((fn) => {
      try { fn(p); } catch (err) { console.error(`[player] ${String(e)} listener`, err); }
    });
  }
  clear(): void { this.m.clear(); }
}
