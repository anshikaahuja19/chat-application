import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ChatsProvider } from './src/context/ChatsContext';
import { SessionProvider } from './src/context/SessionContext';
import { SocketProvider } from './src/context/SocketContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      {/* each provider needs the one above it: session -> socket -> chats */}
      <SessionProvider>
        <SocketProvider>
          <ChatsProvider>
            <AppNavigator />
            <StatusBar style="dark" />
          </ChatsProvider>
        </SocketProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
