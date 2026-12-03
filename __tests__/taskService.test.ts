import { api } from '@/src/services/api';
import { taskService } from '@/src/services/taskService';
import type {
  PocketBaseListResponse,
  PocketBaseTaskRecord,
  Task,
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
      post: jest.fn(),
      patch: jest.fn(),
      delete: jest.fn(),
    },
  };
});

const mockedApi = api as unknown as {
  get: jest.Mock;
  post: jest.Mock;
  patch: jest.Mock;
  delete: jest.Mock;
};

const gerente: User = {
  id: 'gerente-1',
  name: 'Carlos',
  email: 'gerente@sorveteria.com',
  role: 'gerente',
};

const funcionario: User = {
  id: 'func-1',
  name: 'Ana Silva',
  email: 'ana@sorveteria.com',
  role: 'funcionario',
};

const anotherEmployee: User = {
  id: 'func-2',
  name: 'Bruno Costa',
  email: 'bruno@sorveteria.com',
  role: 'funcionario',
};

const sampleRecord: PocketBaseTaskRecord = {
  id: 'task-10',
  title: 'Reposição de mercadorias',
  description: 'Repor coberturas e copos descartáveis.',
  status: 'pendente',
  modality: 'atendimento',
  assignedToId: funcionario.id,
  created: '2026-12-02T10:00:00.000Z',
  updated: '2026-12-02T10:00:00.000Z',
  expand: {
    assignedToId: {
      id: funcionario.id,
      name: funcionario.name,
      email: funcionario.email,
      role: 'funcionaria',
      created: '2026-12-01T08:00:00.000Z',
      updated: '2026-12-01T08:00:00.000Z',
    },
  },
};

const sampleTask: Task = {
  id: 'task-10',
  title: 'Reposição de mercadorias',
  description: 'Repor coberturas e copos descartáveis.',
  status: 'pendente',
  operationMode: 'atendimento_normal',
  assignedToId: funcionario.id,
  assignedToName: funcionario.name,
  createdAt: '2026-12-02T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
};

describe('taskService (integração PocketBase via Axios)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('executa GET /api/collections/tasks/records com paginação e mapeamento de registros', async () => {
    const page1: PocketBaseListResponse<PocketBaseTaskRecord> = {
      page: 1,
      perPage: 100,
      totalItems: 2,
      totalPages: 2,
      items: [sampleRecord],
    };
    const page2Record: PocketBaseTaskRecord = {
      ...sampleRecord,
      id: 'task-11',
      title: 'Produção de picolés',
      modality: 'picolés',
      assignedToId: anotherEmployee.id,
      expand: {
        assignedToId: {
          id: anotherEmployee.id,
          name: anotherEmployee.name,
          email: anotherEmployee.email,
          role: 'funcionaria',
          created: '2026-12-01T08:00:00.000Z',
          updated: '2026-12-01T08:00:00.000Z',
        },
      },
    };
    const page2: PocketBaseListResponse<PocketBaseTaskRecord> = {
      page: 2,
      perPage: 100,
      totalItems: 2,
      totalPages: 2,
      items: [page2Record],
    };

    mockedApi.get
      .mockResolvedValueOnce({ data: page1 })
      .mockResolvedValueOnce({ data: page2 });

    const result = await taskService.getAll(gerente);

    expect(mockedApi.get).toHaveBeenNthCalledWith(
      1,
      '/api/collections/tasks/records',
      {
        params: {
          page: 1,
          perPage: 100,
          expand: 'assignedToId',
          sort: '-created',
        },
      }
    );
    expect(mockedApi.get).toHaveBeenNthCalledWith(
      2,
      '/api/collections/tasks/records',
      {
        params: {
          page: 2,
          perPage: 100,
          expand: 'assignedToId',
          sort: '-created',
        },
      }
    );
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual(sampleTask);
    expect(result[1].operationMode).toBe('fabricacao_picoles');
    expect(result[1].assignedToName).toBe('Bruno Costa');
  });

  it('filtra tarefas da funcionária e executa busca por ID com expand', async () => {
    const employeePage: PocketBaseListResponse<PocketBaseTaskRecord> = {
      page: 1,
      perPage: 100,
      totalItems: 1,
      totalPages: 1,
      items: [sampleRecord],
    };
    mockedApi.get.mockResolvedValueOnce({ data: employeePage });

    const employeeList = await taskService.getAll(funcionario);
    expect(mockedApi.get).toHaveBeenCalledWith(
      '/api/collections/tasks/records',
      {
        params: {
          page: 1,
          perPage: 100,
          expand: 'assignedToId',
          sort: '-created',
          filter: 'assignedToId="func-1"',
        },
      }
    );
    expect(employeeList).toEqual([sampleTask]);

    mockedApi.get.mockResolvedValueOnce({ data: sampleRecord });
    const found = await taskService.getById(gerente, 'task-10');
    expect(mockedApi.get).toHaveBeenLastCalledWith(
      '/api/collections/tasks/records/task-10',
      { params: { expand: 'assignedToId' } }
    );
    expect(found).toEqual(sampleTask);

    mockedApi.get.mockResolvedValueOnce({ data: sampleRecord });
    await expect(
      taskService.getById(anotherEmployee, 'task-10')
    ).rejects.toThrow(PermissionError);
  });

  it('executa POST /api/collections/tasks/records ao criar tarefa como gerente e bloqueia funcionária', async () => {
    const createdRecord: PocketBaseTaskRecord = {
      ...sampleRecord,
      modality: 'baldes',
    };
    mockedApi.post.mockResolvedValueOnce({ data: createdRecord });

    const payload = {
      title: sampleTask.title,
      description: sampleTask.description,
      operationMode: 'fabricacao_baldes' as const,
      assignedToId: funcionario.id,
    };

    const created = await taskService.create(gerente, payload);
    expect(mockedApi.post).toHaveBeenCalledWith(
      '/api/collections/tasks/records',
      {
        title: sampleTask.title,
        description: sampleTask.description,
        status: 'pendente',
        modality: 'baldes',
        assignedToId: funcionario.id,
      },
      { params: { expand: 'assignedToId' } }
    );
    expect(created.id).toBe('task-10');
    expect(created.operationMode).toBe('fabricacao_baldes');

    await expect(taskService.create(funcionario, payload)).rejects.toThrow(
      PermissionError
    );
    expect(mockedApi.post).toHaveBeenCalledTimes(1);
  });

  it('executa PATCH /api/collections/tasks/records/:id e DELETE apenas para gerente', async () => {
    const updatedRecord: PocketBaseTaskRecord = {
      ...sampleRecord,
      title: 'Reposição urgente',
      modality: 'picolés',
    };
    mockedApi.patch.mockResolvedValueOnce({ data: updatedRecord });
    mockedApi.delete.mockResolvedValueOnce({});

    const result = await taskService.update(gerente, sampleTask.id, {
      title: 'Reposição urgente',
      operationMode: 'fabricacao_picoles',
    });
    expect(mockedApi.patch).toHaveBeenCalledWith(
      '/api/collections/tasks/records/task-10',
      {
        title: 'Reposição urgente',
        modality: 'picolés',
      },
      { params: { expand: 'assignedToId' } }
    );
    expect(result.title).toBe('Reposição urgente');
    expect(result.operationMode).toBe('fabricacao_picoles');

    await expect(
      taskService.update(funcionario, sampleTask.id, { title: 'Alterado' })
    ).rejects.toThrow(PermissionError);

    await taskService.remove(gerente, sampleTask.id);
    expect(mockedApi.delete).toHaveBeenCalledWith(
      '/api/collections/tasks/records/task-10'
    );

    await expect(
      taskService.remove(funcionario, sampleTask.id)
    ).rejects.toThrow(PermissionError);
  });

  it('executa PATCH /api/collections/tasks/records/:id para alteração de status por funcionária e gerente', async () => {
    const inProgressRecord: PocketBaseTaskRecord = {
      ...sampleRecord,
      status: 'em_andamento',
    };
    mockedApi.patch.mockResolvedValueOnce({ data: inProgressRecord });

    const updatedByEmployee = await taskService.updateStatus(
      funcionario,
      sampleTask,
      {
        status: 'em_andamento',
      }
    );

    expect(mockedApi.patch).toHaveBeenCalledWith(
      '/api/collections/tasks/records/task-10',
      {
        status: 'em_andamento',
      },
      { params: { expand: 'assignedToId' } }
    );
    expect(updatedByEmployee.status).toBe('em_andamento');

    // Funcionária não pode pular de pendente para concluida
    await expect(
      taskService.updateStatus(funcionario, sampleTask, { status: 'concluida' })
    ).rejects.toThrow('Transição inválida');

    // Funcionária pode interromper para atendimento sem enviar campo extra ao PocketBase
    const interruptedRecord: PocketBaseTaskRecord = {
      ...inProgressRecord,
      status: 'interrompida',
    };
    mockedApi.patch.mockResolvedValueOnce({ data: interruptedRecord });

    const inProgressTask: Task = { ...sampleTask, status: 'em_andamento' };
    const interrupted = await taskService.updateStatus(
      funcionario,
      inProgressTask,
      {
        status: 'interrompida',
      }
    );
    expect(mockedApi.patch).toHaveBeenLastCalledWith(
      '/api/collections/tasks/records/task-10',
      {
        status: 'interrompida',
      },
      { params: { expand: 'assignedToId' } }
    );
    expect(interrupted.status).toBe('interrompida');

    // Gerente consegue concluir diretamente uma tarefa pendente
    const concludedRecord: PocketBaseTaskRecord = {
      ...sampleRecord,
      status: 'concluida',
    };
    mockedApi.patch.mockResolvedValueOnce({ data: concludedRecord });

    const managerResult = await taskService.updateStatus(gerente, sampleTask, {
      status: 'concluida',
    });
    expect(mockedApi.patch).toHaveBeenLastCalledWith(
      '/api/collections/tasks/records/task-10',
      {
        status: 'concluida',
      },
      { params: { expand: 'assignedToId' } }
    );
    expect(managerResult.status).toBe('concluida');
  });
});
