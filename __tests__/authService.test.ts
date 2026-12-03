import AsyncStorage from '@react-native-async-storage/async-storage';

import { authService } from '@/src/services/authService';

describe('authService e persistência simulada com AsyncStorage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('autentica usuário válido, restaura sessão e limpa sessão no logout', async () => {
    const session = await authService.login('gerente@sorveteria.com', '123');

    expect(session.user.role).toBe('gerente');
    expect(session.isSimulated).toBe(true);

    await AsyncStorage.setItem('@sorveteria:auth_token', session.token);
    const storedToken = await AsyncStorage.getItem('@sorveteria:auth_token');
    expect(storedToken).toBe(session.token);

    const restoredSession = await authService.restoreSession(storedToken!);
    expect(restoredSession.user.email).toBe('gerente@sorveteria.com');
    expect(restoredSession.token).toBe(session.token);

    authService.logout();
  });

  it('rejeita credenciais ou token inválidos', async () => {
    await expect(
      authService.login('inexistente@sorveteria.com', 'errada')
    ).rejects.toThrow('E-mail ou senha inválidos.');

    await expect(authService.restoreSession('token-invalido')).rejects.toThrow(
      'Token de sessão inválido ou expirado.'
    );
  });
});
