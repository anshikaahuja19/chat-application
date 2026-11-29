import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ChatScreen from '../screens/ChatScreen';
import ChatsScreen from '../screens/ChatsScreen';
import ContactsScreen from '../screens/ContactsScreen';
import LoginScreen from '../screens/LoginScreen';
import { colors, navigationTheme } from '../theme';

const Stack = createNativeStackNavigator();

// Login -> Chats -> (New chat ->) Chat
export default function AppNavigator() {
  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal', // just the arrow, more room for the title
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Chats" component={ChatsScreen} options={{ title: 'i-chat' }} />
        <Stack.Screen name="Contacts" component={ContactsScreen} options={{ title: 'New chat' }} />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          // ChatScreen replaces this with the avatar + live status header
          options={({ route }) => ({ title: route.params?.contact?.name ?? 'Chat' })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
