import { Stack } from 'expo-router';

export default function GerenteLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0284C7' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
      }}>
      <Stack.Screen name="index" options={{ title: 'Painel do Gerente' }} />
      <Stack.Screen name="tarefas" options={{ title: 'Tarefas da Sorveteria' }} />
      <Stack.Screen name="tarefa-form" options={{ title: 'Cadastro de Tarefa' }} />
      <Stack.Screen name="funcionarios" options={{ title: 'Funcionários' }} />
    </Stack>
  );
}
