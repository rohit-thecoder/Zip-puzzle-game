
import { useEffect } from 'react';
import mobileAds from 'react-native-google-mobile-ads';

export default function AdMobInitializer() {
  useEffect(() => {
    mobileAds()
      .initialize()
      .then(() => {
        console.log('AdMob SDK initialized successfully!');
      })
      .catch((error) => {
        console.warn('AdMob initialization failed:', error);
      });
  }, []);

  return null;
}
