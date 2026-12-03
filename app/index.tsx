import { Redirect } from 'expo-router';

import { LoadingView } from '@/src/components/StateFeedback';
import { useAuth } from '@/src/contexts/AuthContext';

export default function IndexScreen() {
  const { user, isRestoringSession } = useAuth();

  if (isRestoringSession) {
    return <LoadingView message="Carregando..." />;
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user.role === 'gerente') {
    return <Redirect href="/(app)/gerente" />;
  }

  return <Redirect href="/(app)/funcionario" />;
}
