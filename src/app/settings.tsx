import React from 'react';
import {
  View,
  Alert,
  Text,
  StyleSheet,
  Pressable,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { showAdPrivacyOptions, openAdInspector } from '../game/admob';

export default function SettingsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>←</Text>
        </Pressable>

        <Text style={styles.title}>SETTINGS</Text>

        <View style={{ width: 30 }} />
      </View>

      <View style={styles.card}>
        <Text style={styles.option}>Sound Effects</Text>
        <Text style={styles.status}>Coming soon</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.option}>Vibration</Text>
        <Text style={styles.status}>Coming soon</Text>
      </View>

      <Pressable style={styles.card} onPress={async () => {
        try {
          if (!await showAdPrivacyOptions()) Alert.alert('Ad privacy', 'No ad privacy choices are required at this time.');
        } catch {
          Alert.alert('Ad privacy', 'Unable to open privacy options. Please try again.');
        }
      }}>
        <Text style={styles.option}>Ad privacy</Text>
        <Text style={styles.status}>Manage advertising consent</Text>
      </Pressable>

      {__DEV__ && <Pressable style={styles.card} onPress={async () => {
        try { await openAdInspector(); }
        catch (error) { Alert.alert('Ad Inspector', String(error)); }
      }}>
        <Text style={styles.option}>Ad Inspector</Text>
        <Text style={styles.status}>Registered test devices only</Text>
      </Pressable>}

      <View style={styles.card}>
        <Text style={styles.option}>About ZIP PUZZLE</Text>
        <Text style={styles.status}>Version 1.0.0</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1020',
    paddingHorizontal: 24,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
  },

  back: {
    color: '#FFFFFF',
    fontSize: 30,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
  },

  card: {
    backgroundColor: '#151F35',
    padding: 20,
    borderRadius: 15,
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#26334E',
  },

  option: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  status: {
    color: '#8490A8',
    fontSize: 12,
    marginTop: 7,
  },
});