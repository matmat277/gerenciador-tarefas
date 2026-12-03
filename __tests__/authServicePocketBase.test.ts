import { api, setApiAuthToken } from '@/src/services/api';
import { authService } from '@/src/services/authService';
import type { PocketBaseAuthResponse } from '@/src/types';

jest.mock('@/src/services/api', () => {
  const actual = jest.requireActual('@/src/services/api');
  return {
    ...actual,
    USE_MOCK_API: false,
    setApiAuthToken: jest.fn(),
    api: {
      post: jest.fn(),
    },
  };
});

const mockedApi = api as unknown as {
  post: jest.Mock;
};
const mockedSetApiAuthToken = setApiAuthToken as jest.Mock;

describe('authService com PocketBase real', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('autentica via auth-with-password, mapeia funcionaria para funcionario e renova via auth-refresh', async () => {
    const loginResponse: PocketBaseAuthResponse = {
      token: 'pb-token-inicial',
      record: {
        id: 'user-1',
        name: 'Ana Silva',
        email: 'ana@sorveteria.com',
        role: 'funcionaria',
        created: '2026-12-03T10:00:00.000Z',
        updated: '2026-12-03T10:00:00.000Z',
      },
    };

    mockedApi.post.mockResolvedValueOnce({ data: loginResponse });

    const session = await authService.login('ana@sorveteria.com', 'segredo');

    expect(mockedApi.post).toHaveBeenCalledWith(
      '/api/collections/users/auth-with-password',
      { identity: 'ana@sorveteria.com', password: 'segredo' }
    );
    expect(mockedSetApiAuthToken).toHaveBeenCalledWith('pb-token-inicial');
    expect(session).toEqual({
      token: 'pb-token-inicial',
      user: {
        id: 'user-1',
        name: 'Ana Silva',
        email: 'ana@sorveteria.com',
        role: 'funcionario',
      },
      isSimulated: false,
    });

    const refreshResponse: PocketBaseAuthResponse = {
      token: 'pb-token-renovado',
      record: {
        ...loginResponse.record,
        role: 'gerente',
      },
    };
    mockedApi.post.mockResolvedValueOnce({ data: refreshResponse });

    const refreshed = await authService.restoreSession('pb-token-inicial');

    expect(mockedApi.post).toHaveBeenLastCalledWith(
      '/api/collections/users/auth-refresh',
      undefined,
      { headers: { Authorization: 'pb-token-inicial' } }
    );
    expect(mockedSetApiAuthToken).toHaveBeenCalledWith('pb-token-renovado');
    expect(refreshed.token).toBe('pb-token-renovado');
    expect(refreshed.user.role).toBe('gerente');
    expect(refreshed.isSimulated).toBe(false);

    authService.logout();
    expect(mockedSetApiAuthToken).toHaveBeenLastCalledWith(null);
  });

  it('limpa o token do Axios quando auth-refresh falha', async () => {
    mockedApi.post.mockRejectedValueOnce(new Error('Token expirado'));

    await expect(
      authService.restoreSession('token-expirado')
    ).rejects.toThrow('Token expirado');
    expect(mockedSetApiAuthToken).toHaveBeenLastCalledWith(null);
  });
});
