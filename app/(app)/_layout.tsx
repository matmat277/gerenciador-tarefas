import { Stack } from 'expo-router';

import { useAuth } from '@/src/contexts/AuthContext';

export default function AppGroupLayout() {
  const { user } = useAuth();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={user?.role === 'gerente'}>
        <Stack.Screen name="gerente" />
      </Stack.Protected>
      <Stack.Protected guard={user?.role === 'funcionario'}>
        <Stack.Screen name="funcionario" />
      </Stack.Protected>
    </Stack>
  );
}
