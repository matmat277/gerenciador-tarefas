import { router, Stack } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

function GerenteHeaderBackButton() {
  return (
    <Pressable
      style={styles.backButton}
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/gerente');
        }
      }}>
      <Text style={styles.backText}>← Voltar</Text>
    </Pressable>
  );
}

export default function GerenteLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0284C7' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
      }}>
      <Stack.Screen name="index" options={{ title: 'Painel do Gerente' }} />
      <Stack.Screen
        name="tarefas"
        options={{
          title: 'Tarefas da Sorveteria',
          headerLeft: () => <GerenteHeaderBackButton />,
        }}
      />
      <Stack.Screen
        name="tarefa-form"
        options={{
          title: 'Cadastro de Tarefa',
          headerLeft: () => <GerenteHeaderBackButton />,
        }}
      />
      <Stack.Screen
        name="funcionarios"
        options={{
          title: 'Funcionários',
          headerLeft: () => <GerenteHeaderBackButton />,
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  backButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  backText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
