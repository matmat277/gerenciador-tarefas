import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { LoadingView } from '@/src/components/StateFeedback';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, isRestoringSession } = useAuth();

  useEffect(() => {
    if (!isRestoringSession) {
      SplashScreen.hideAsync();
    }
  }, [isRestoringSession]);

  if (isRestoringSession) {
    return <LoadingView message="Restaurando sessão..." />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(user)}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
