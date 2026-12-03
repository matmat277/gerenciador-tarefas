import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ErrorBanner } from '@/src/components/StateFeedback';
import { useAuth } from '@/src/contexts/AuthContext';

export default function LoginScreen() {
  const { signIn, isAuthenticating, isSimulatedAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLogin() {
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Informe seu e-mail e sua senha.');
      return;
    }

    try {
      await signIn(email, password);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível realizar o login.'
      );
    }
  }

  function fillDemoCredentials(demoEmail: string) {
    setEmail(demoEmail);
    setPassword('123');
    setErrorMessage(null);
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.brand}>Sorveteria Operações</Text>
          <Text style={styles.subtitle}>
            Acesse com seu perfil de gerente ou funcionário
          </Text>

          {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

          <View style={styles.field}>
            <Text style={styles.label}>E-mail</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="nome@sorveteria.com"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              editable={!isAuthenticating}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Senha</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Digite sua senha"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              editable={!isAuthenticating}
            />
          </View>

          <Pressable
            style={[styles.button, isAuthenticating && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={isAuthenticating}>
            {isAuthenticating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Entrar</Text>
            )}
          </Pressable>

          {isSimulatedAuth ? (
            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>
                Modo simulado ativo (sem backend conectado)
              </Text>
              <Text style={styles.demoHint}>
                Toque para preencher os dados de demonstração (senha: 123):
              </Text>
              <View style={styles.demoButtons}>
                <Pressable
                  style={styles.demoChip}
                  onPress={() => fillDemoCredentials('gerente@sorveteria.com')}>
                  <Text style={styles.demoChipText}>Gerente</Text>
                </Pressable>
                <Pressable
                  style={styles.demoChip}
                  onPress={() => fillDemoCredentials('ana@sorveteria.com')}>
                  <Text style={styles.demoChipText}>Ana (Funcionária)</Text>
                </Pressable>
                <Pressable
                  style={styles.demoChip}
                  onPress={() => fillDemoCredentials('bruno@sorveteria.com')}>
                  <Text style={styles.demoChipText}>Bruno (Funcionário)</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  brand: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 4,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  button: {
    backgroundColor: '#0284C7',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  demoBox: {
    marginTop: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  demoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  demoHint: {
    fontSize: 12,
    color: '#64748B',
  },
  demoButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  demoChip: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  demoChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0369A1',
  },
});
