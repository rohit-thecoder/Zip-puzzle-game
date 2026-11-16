import {
  InterstitialAd,
  AdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';

import type { InterstitialController } from './admob.types';

export function createInterstitialAd(): InterstitialController {
  const adUnitId = __DEV__
    ? TestIds.INTERSTITIAL
    : process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ID;

  if (!adUnitId) {
    throw new Error('Production AdMob Interstitial ID is missing!');
  }

  const ad = InterstitialAd.createForAdRequest(adUnitId);

  return {
    addAdEventListener(event, listener) {
      const nativeEvent =
        event === 'loaded'
          ? AdEventType.LOADED
          : event === 'closed'
            ? AdEventType.CLOSED
            : AdEventType.ERROR;

      return ad.addAdEventListener(nativeEvent, listener as never);
    },

    load() {
      ad.load();
    },

    show() {
      return ad.show();
    },
  };
}