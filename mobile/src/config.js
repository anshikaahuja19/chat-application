import Constants from 'expo-constants';
import { Platform } from 'react-native';

const SERVER_PORT = 3000;

// Works out where the chat server is running.
//
// 1. EXPO_PUBLIC_SERVER_URL (from .env.local) always wins.
// 2. In development, the server usually runs on the same computer as the
//    Expo dev server, so reuse that computer's address. This is what lets a
//    real phone on the same Wi-Fi find it without any setup.
// 3. Otherwise fall back to localhost (10.0.2.2 is the host machine as seen
//    from the Android emulator).
function resolveServerUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_SERVER_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  // e.g. "192.168.1.10:8081"
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  // Tunnel hosts (*.exp.direct) only forward the Expo dev server, not ours.
  if (devHost && !devHost.endsWith('.exp.direct')) {
    return `http://${devHost}:${SERVER_PORT}`;
  }

  const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${host}:${SERVER_PORT}`;
}

export const SERVER_URL = resolveServerUrl();

// How long to wait for the server to answer a request before giving up.
export const REQUEST_TIMEOUT_MS = 5000;
