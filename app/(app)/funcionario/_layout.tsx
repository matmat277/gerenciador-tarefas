import { Stack } from 'expo-router';

export default function FuncionarioLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0369A1' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
      }}>
      <Stack.Screen name="index" options={{ title: 'Minhas Tarefas' }} />
    </Stack>
  );
}
