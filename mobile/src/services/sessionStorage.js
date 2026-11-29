import * as SecureStore from 'expo-secure-store';

// Keeps the login token (and a copy of your profile, so the app can open
// instantly) in the iOS Keychain / Android Keystore, which are encrypted
// and only readable by this app.

const TOKEN_KEY = 'ichat.token';
const USER_KEY = 'ichat.user';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export async function saveSession({ token, user }) {
  await SecureStore.setItemAsync(TOKEN_KEY, token, options);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user), options);
}

// -> { token, user } or null if nobody is logged in
export async function loadSession() {
  const token = await SecureStore.getItemAsync(TOKEN_KEY, options);
  if (!token) return null;
  const rawUser = await SecureStore.getItemAsync(USER_KEY, options);
  let user = null;
  try {
    user = rawUser ? JSON.parse(rawUser) : null;
  } catch {
    // ignore a corrupt copy; the server will send a fresh one
  }
  return { token, user };
}

export async function clearSession() {
  await SecureStore.deleteItemAsync(TOKEN_KEY, options);
  await SecureStore.deleteItemAsync(USER_KEY, options);
}
