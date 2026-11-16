import type { InterstitialController } from './admob.types';

export function createInterstitialAd(): InterstitialController {
  return {
    addAdEventListener() {
      return () => {};
    },

    load() {},

    async show() {},
  };
}