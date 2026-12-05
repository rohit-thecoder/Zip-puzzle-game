import { useEffect } from 'react';
import { initializeAds, observeAdAppState } from '../game/admob';

export default function AdMobInitializer() {
  useEffect(() => {
    const unsubscribe = observeAdAppState();
    void initializeAds().catch(error => console.warn('[ZIP AdMob] SDK initialization failed', error));
    return unsubscribe;
  }, []);
  return null;
}
