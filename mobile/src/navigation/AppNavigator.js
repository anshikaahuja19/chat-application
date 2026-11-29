import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useSession } from '../context/SessionContext';
import ChatScreen from '../screens/ChatScreen';
import ChatsScreen from '../screens/ChatsScreen';
import ContactsScreen from '../screens/ContactsScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import { colors, navigationTheme } from '../theme';

const Stack = createNativeStackNavigator();

// Logged out: Login <-> Sign up
// Logged in:  Chats -> (New chat ->) Chat
// Logging in or out swaps the whole set of screens, so "back" can never
// take you to a screen you shouldn't see.
export default function AppNavigator() {
  const { user, restoring } = useSession();

  // Checking the Keychain for a saved login (a split second on launch).
  if (restoring) {
    return (
      <View style={styles.restoring}>
        <ActivityIndicator color={colors.primaryDark} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal', // just the arrow, more room for the title
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {user ? (
          <>
            <Stack.Screen name="Chats" component={ChatsScreen} options={{ title: 'i-chat' }} />
            <Stack.Screen name="Contacts" component={ContactsScreen} options={{ title: 'New chat' }} />
            <Stack.Screen
              name="Chat"
              component={ChatScreen}
              // ChatScreen replaces this with the avatar + live status header
              options={({ route }) => ({ title: route.params?.contact?.name ?? 'Chat' })}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Signup" component={SignupScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  restoring: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
