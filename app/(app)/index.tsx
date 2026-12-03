import { Redirect } from 'expo-router';

import { useAuth } from '@/src/contexts/AuthContext';

export default function AppIndexScreen() {
  const { user } = useAuth();

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user.role === 'gerente') {
    return <Redirect href="/(app)/gerente" />;
  }

  return <Redirect href="/(app)/funcionario" />;
}
