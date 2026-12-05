import mobileAds, { AdsConsent, AdEventType, InterstitialAd, TestIds } from 'react-native-google-mobile-ads';
import { AppState } from 'react-native';
import { createInterstitialManager, type AdEvent } from './interstitialManager';

let consentPromise: Promise<void> | undefined;
let sdkPromise: Promise<void> | undefined;
let consentAllowed = false;
let privacyBusy = false;

function log(message: string, details?: unknown) {
  console.log('[ZIP AdMob]', message, details ?? '');
}

function gatherConsent() {
  if (!consentPromise) {
    consentPromise = (async () => {
      try {
        consentAllowed = (await AdsConsent.gatherConsent()).canRequestAds;
        log('consent resolved', { canRequestAds: consentAllowed });
      } catch (error) {
        log('consent request failed', error);
        try { consentAllowed = (await AdsConsent.getConsentInfo()).canRequestAds; }
        catch { consentAllowed = false; }
      }
    })();
  }
  return consentPromise;
}

function initializeSdk() {
  if (!sdkPromise) {
    sdkPromise = mobileAds().initialize().then(() => {
      log('SDK initialized');
    }).catch(error => {
      sdkPromise = undefined;
      throw error;
    });
  }
  return sdkPromise;
}

export async function initializeAds(): Promise<boolean> {
  await gatherConsent();
  if (!consentAllowed || privacyBusy) return false;
  await initializeSdk();
  return consentAllowed && !privacyBusy;
}

const events: Record<AdEvent, AdEventType> = {
  loaded: AdEventType.LOADED,
  opened: AdEventType.OPENED,
  impression: AdEventType.IMPRESSION,
  closed: AdEventType.CLOSED,
  error: AdEventType.ERROR,
};

const manager = createInterstitialManager({
  prepare: initializeAds,
  createAd: () => {
    const id = __DEV__ ? TestIds.INTERSTITIAL : process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ID;
    if (!id || !/^ca-app-pub-\d{16}\/\d+$/.test(id)) {
      log('Invalid or missing interstitial ID; gameplay remains available');
      return null;
    }
    const ad = InterstitialAd.createForAdRequest(id);
    return {
      on(event, listener) { return ad.addAdEventListener(events[event], listener as never); },
      load() { ad.load(); },
      show() { return ad.show(); },
    };
  },
  log,
});

export function observeAdAppState() {
  manager.setForeground(AppState.currentState === 'active' || AppState.currentState == null);
  const subscription = AppState.addEventListener('change', state => manager.setForeground(state === 'active'));
  return () => subscription.remove();
}

export function setGameActive(active: boolean) { manager.setActive(active); }
export function completeLevelWithAd(level: number, done: () => void) { manager.completeLevel(level, done); }

export async function showAdPrivacyOptions(): Promise<boolean> {
  await gatherConsent();
  if (privacyBusy) return false;
  privacyBusy = true;
  manager.setEnabled(false);
  try {
    const info = await AdsConsent.getConsentInfo();
    if (info.privacyOptionsRequirementStatus !== 'REQUIRED') return false;
    await AdsConsent.showPrivacyOptionsForm();
    return true;
  } finally {
    try { consentAllowed = (await AdsConsent.getConsentInfo()).canRequestAds; }
    catch { consentAllowed = false; }
    privacyBusy = false;
    manager.setEnabled(consentAllowed);
  }
}

export async function openAdInspector(): Promise<void> {
  if (!await initializeAds()) throw new Error('Ad requests are not permitted yet.');
  await mobileAds().openAdInspector();
}
