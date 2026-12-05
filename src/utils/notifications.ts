
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const NOTIFICATION_IDS_KEY = 'zip_daily_notification_ids';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function scheduleDailyNotifications() {
  try {
    // Android notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('daily-reminders', {
        name: 'Daily Game Reminders',
        // SDK 58 exports this enum through a re-export the ESLint namespace resolver misses.
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      });
    }

    // Check notification permission
    let permission = await Notifications.getPermissionsAsync();

    if (!permission.granted) {
      permission = await Notifications.requestPermissionsAsync();
    }

    if (!permission.granted) {
      console.log('Notification permission not granted');
      return;
    }

    // Cancel previously scheduled reminders
    const savedIds = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);

    if (savedIds) {
      const ids: string[] = JSON.parse(savedIds);

      for (const id of ids) {
        await Notifications.cancelScheduledNotificationAsync(id);
      }
    }

    // Morning notification: 10 AM
    const morningId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Play ZIP Puzzle Now!',
        body: 'Boost your level. Start your day with a challenge!',
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 10,
        minute: 0,
        channelId: 'daily-reminders',
      },
    });

    // Evening notification: 7 PM
    const eveningId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Play ZIP Puzzle Now!',
        body: 'Boost your level. Take on another puzzle!',
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 19,
        minute: 0,
        channelId: 'daily-reminders',
      },
    });

    // Save IDs to prevent duplicate reminders
    await AsyncStorage.setItem(
      NOTIFICATION_IDS_KEY,
      JSON.stringify([morningId, eveningId])
    );

    console.log('Daily notifications scheduled successfully!');
  } catch (error) {
    console.warn('Notification scheduling failed:', error);
  }
}
