import { signal } from '@angular/core';
export type Summary = {
  label: string;
  value: string;
  description?: string;
  points?: { label: string; value: number; formatted?: string }[];
  entries?: { label: string; value: string }[];
};
type Section = {
  id: string;
  state: 'pending' | 'ready' | 'empty' | 'failed';
  summary?: Summary;
  retry: () => void;
};
export class Dashboard {
  private epoch = 0;
  readonly sections = signal<Section[]>([]);
  clear() {
    this.epoch++;
    this.sections.set([]);
  }
  async read(id: string, source: () => Promise<Summary | undefined>) {
    const epoch = this.epoch;
    const section: Section = { id, state: 'pending', retry: () => void this.read(id, source) };
    this.sections.update((all) => [...all.filter((s) => s.id !== id), section]);
    let summary: Summary | undefined;
    let state: Section['state'];
    try {
      summary = await source();
      state = summary ? 'ready' : 'empty';
    } catch {
      state = 'failed';
    }
    if (epoch === this.epoch)
      this.sections.update((all) => all.map((s) => (s === section ? { ...s, state, summary } : s)));
  }
}
