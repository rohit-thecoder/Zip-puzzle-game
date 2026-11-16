
import 'dotenv/config';

export default ({ config }) => ({
  ...config,

  android: {
    ...config.android,
    package: 'com.rohittalks.zippuzzlegame',
  },

  plugins: [
    ...(config.plugins ?? []).filter(
      (plugin) =>
        plugin !== 'react-native-google-mobile-ads' &&
        !(Array.isArray(plugin) &&
          plugin[0] === 'react-native-google-mobile-ads')
    ),

    [
      'react-native-google-mobile-ads',
      {
        androidAppId: process.env.ADMOB_APP_ID,
      },
    ],
  ],
});
