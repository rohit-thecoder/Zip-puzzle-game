export type InterstitialEvent = 'loaded' | 'closed' | 'error';

export type InterstitialListener = (error?: unknown) => void;

export type InterstitialController = {
  addAdEventListener: (
    event: InterstitialEvent,
    listener: InterstitialListener
  ) => () => void;

  load: () => void;

  show: () => Promise<void>;
};