import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SocketProvider } from './src/context/SocketContext';
import { UserProvider } from './src/context/UserContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <UserProvider>
        {/* inside UserProvider: the connection needs the username */}
        <SocketProvider>
          <AppNavigator />
          <StatusBar style="dark" />
        </SocketProvider>
      </UserProvider>
    </SafeAreaProvider>
  );
}
