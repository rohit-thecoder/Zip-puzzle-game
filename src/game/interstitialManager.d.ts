export type AdEvent = 'loaded' | 'opened' | 'impression' | 'closed' | 'error';
export interface ManagedAd {
  on(event: AdEvent, listener: (error?: unknown) => void): () => void;
  load(): void;
  show(): Promise<void> | void;
}
export function createInterstitialManager(options: {
  prepare: () => Promise<boolean>;
  createAd: () => ManagedAd | null;
  now?: () => number;
  schedule?: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>;
  cancel?: (handle: ReturnType<typeof setTimeout>) => void;
  log?: (message: string, details?: unknown) => void;
}): {
  setActive(value: boolean): void;
  setForeground(value: boolean): void;
  setEnabled(value: boolean): void;
  completeLevel(level: number, done: () => void): void;
  getState(): string;
};
