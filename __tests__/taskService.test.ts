import { api } from '@/src/services/api';
import { taskService } from '@/src/services/taskService';
import type { Task, User } from '@/src/types';
import { PermissionError } from '@/src/utils/permissions';

jest.mock('@/src/services/api', () => {
  const actual = jest.requireActual('@/src/services/api');
  return {
    ...actual,
    USE_MOCK_API: false,
    api: {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      patch: jest.fn(),
      delete: jest.fn(),
    },
  };
});

const mockedApi = api as unknown as {
  get: jest.Mock;
  post: jest.Mock;
  put: jest.Mock;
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
  name: 'Ana',
  email: 'ana@sorveteria.com',
  role: 'funcionario',
};

const sampleTask: Task = {
  id: 'task-10',
  title: 'Reposição de mercadorias',
  description: 'Repor coberturas e copos descartáveis.',
  status: 'pendente',
  operationMode: 'atendimento_normal',
  assignedToId: funcionario.id,
  createdAt: '2026-12-02T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
};

describe('taskService (integração REST via Axios)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('executa GET /tasks para consultar tarefas', async () => {
    mockedApi.get.mockResolvedValueOnce({ data: [sampleTask] });

    const result = await taskService.getAll(gerente);

    expect(mockedApi.get).toHaveBeenCalledWith('/tasks');
    expect(result).toEqual([sampleTask]);
  });

  it('executa POST /tasks ao criar tarefa como gerente e bloqueia funcionário', async () => {
    mockedApi.post.mockResolvedValueOnce({ data: sampleTask });

    const payload = {
      title: sampleTask.title,
      description: sampleTask.description,
      operationMode: sampleTask.operationMode,
      assignedToId: funcionario.id,
    };

    const created = await taskService.create(gerente, payload);
    expect(mockedApi.post).toHaveBeenCalledWith('/tasks', payload);
    expect(created.id).toBe('task-10');

    await expect(taskService.create(funcionario, payload)).rejects.toThrow(
      PermissionError
    );
    expect(mockedApi.post).toHaveBeenCalledTimes(1);
  });

  it('executa PUT /tasks/:id e DELETE /tasks/:id apenas para gerente', async () => {
    const updatedTask: Task = { ...sampleTask, title: 'Reposição urgente' };
    mockedApi.put.mockResolvedValueOnce({ data: updatedTask });
    mockedApi.delete.mockResolvedValueOnce({});

    const result = await taskService.update(gerente, sampleTask.id, {
      title: 'Reposição urgente',
    });
    expect(mockedApi.put).toHaveBeenCalledWith('/tasks/task-10', {
      title: 'Reposição urgente',
    });
    expect(result.title).toBe('Reposição urgente');

    await taskService.remove(gerente, sampleTask.id);
    expect(mockedApi.delete).toHaveBeenCalledWith('/tasks/task-10');

    await expect(
      taskService.remove(funcionario, sampleTask.id)
    ).rejects.toThrow(PermissionError);
  });

  it('executa PATCH /tasks/:id/status para o funcionário dono da tarefa', async () => {
    const inProgress: Task = { ...sampleTask, status: 'em_andamento' };
    mockedApi.patch.mockResolvedValueOnce({ data: inProgress });

    const updated = await taskService.updateStatus(funcionario, sampleTask, {
      status: 'em_andamento',
    });

    expect(mockedApi.patch).toHaveBeenCalledWith('/tasks/task-10/status', {
      status: 'em_andamento',
    });
    expect(updated.status).toBe('em_andamento');
  });
});
