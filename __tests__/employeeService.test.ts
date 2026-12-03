import { api } from '@/src/services/api';
import { employeeService } from '@/src/services/employeeService';
import type {
  PocketBaseListResponse,
  PocketBaseUserRecord,
  User,
} from '@/src/types';
import { PermissionError } from '@/src/utils/permissions';

jest.mock('@/src/services/api', () => {
  const actual = jest.requireActual('@/src/services/api');
  return {
    ...actual,
    USE_MOCK_API: false,
    api: {
      get: jest.fn(),
    },
  };
});

const mockedApi = api as unknown as {
  get: jest.Mock;
};

const gerente: User = {
  id: 'gerente-1',
  name: 'Carlos',
  email: 'gerente@sorveteria.com',
  role: 'gerente',
};

const funcionaria: User = {
  id: 'func-1',
  name: 'Ana Silva',
  email: 'ana@sorveteria.com',
  role: 'funcionario',
};

describe('employeeService (integração PocketBase via Axios)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lista funcionárias paginadas de /api/collections/users/records e converte para User', async () => {
    const response: PocketBaseListResponse<PocketBaseUserRecord> = {
      page: 1,
      perPage: 100,
      totalItems: 2,
      totalPages: 1,
      items: [
        {
          id: 'func-1',
          name: 'Ana Silva',
          email: 'ana@sorveteria.com',
          role: 'funcionaria',
          created: '2026-12-01T08:00:00.000Z',
          updated: '2026-12-01T08:00:00.000Z',
        },
        {
          id: 'func-2',
          name: 'Bruno Costa',
          email: 'bruno@sorveteria.com',
          role: 'funcionaria',
          created: '2026-12-01T08:00:00.000Z',
          updated: '2026-12-01T08:00:00.000Z',
        },
      ],
    };

    mockedApi.get.mockResolvedValueOnce({ data: response });

    const employees = await employeeService.getAll(gerente);

    expect(mockedApi.get).toHaveBeenCalledWith(
      '/api/collections/users/records',
      {
        params: {
          page: 1,
          perPage: 100,
          filter: 'role="funcionaria"',
          sort: 'name',
        },
      }
    );
    expect(employees).toEqual([
      {
        id: 'func-1',
        name: 'Ana Silva',
        email: 'ana@sorveteria.com',
        role: 'funcionario',
      },
      {
        id: 'func-2',
        name: 'Bruno Costa',
        email: 'bruno@sorveteria.com',
        role: 'funcionario',
      },
    ]);
  });

  it('bloqueia listagem de funcionárias quando solicitada por não-gerente', async () => {
    await expect(employeeService.getAll(funcionaria)).rejects.toThrow(
      PermissionError
    );
    expect(mockedApi.get).not.toHaveBeenCalled();
  });
});
