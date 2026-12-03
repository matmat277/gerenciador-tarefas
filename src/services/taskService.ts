import type {
  CreateTaskPayload,
  OperationMode,
  PocketBaseListResponse,
  PocketBaseTaskModality,
  PocketBaseTaskRecord,
  Task,
  UpdateTaskPayload,
  UpdateTaskStatusPayload,
  User,
} from '@/src/types';
import {
  assertCanManageTasks,
  assertCanUpdateTaskStatus,
  filterVisibleTasks,
  PermissionError,
} from '@/src/utils/permissions';
import { canTransitionTaskStatusForRole } from '@/src/utils/taskRules';

import { api, extractApiErrorMessage, USE_MOCK_API } from './api';
import { mockRepository } from './mockRepository';

const TASKS_RECORDS_ENDPOINT = '/api/collections/tasks/records';
const DEFAULT_PER_PAGE = 100;

function toPocketBaseModality(mode: OperationMode): PocketBaseTaskModality {
  switch (mode) {
    case 'fabricacao_baldes':
      return 'baldes';
    case 'fabricacao_picoles':
      return 'picolés';
    case 'atendimento_normal':
      return 'atendimento';
  }
}

function fromPocketBaseModality(
  modality: PocketBaseTaskModality
): OperationMode {
  switch (modality) {
    case 'baldes':
      return 'fabricacao_baldes';
    case 'picolés':
      return 'fabricacao_picoles';
    case 'atendimento':
      return 'atendimento_normal';
  }
}

function mapPocketBaseTask(record: PocketBaseTaskRecord): Task {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    status: record.status,
    operationMode: fromPocketBaseModality(record.modality),
    assignedToId: record.assignedToId,
    assignedToName: record.expand?.assignedToId?.name,
    createdAt: record.created,
    updatedAt: record.updated,
  };
}

export const taskService = {
  async getAll(actor: User): Promise<Task[]> {
    if (USE_MOCK_API) {
      return mockRepository.listTasks(actor);
    }

    try {
      const records: PocketBaseTaskRecord[] = [];
      let page = 1;
      let totalPages = 1;

      do {
        const { data } = await api.get<
          PocketBaseListResponse<PocketBaseTaskRecord>
        >(TASKS_RECORDS_ENDPOINT, {
          params: {
            page,
            perPage: DEFAULT_PER_PAGE,
            expand: 'assignedToId',
            sort: '-created',
            ...(actor.role === 'funcionario'
              ? { filter: `assignedToId="${actor.id}"` }
              : {}),
          },
        });

        records.push(...data.items);
        totalPages = data.totalPages;
        page += 1;
      } while (page <= totalPages);

      return filterVisibleTasks(actor, records.map(mapPocketBaseTask));
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async getById(actor: User, taskId: string): Promise<Task> {
    if (USE_MOCK_API) {
      return mockRepository.getTaskById(actor, taskId);
    }

    try {
      const { data } = await api.get<PocketBaseTaskRecord>(
        `${TASKS_RECORDS_ENDPOINT}/${taskId}`,
        {
          params: {
            expand: 'assignedToId',
          },
        }
      );

      const task = mapPocketBaseTask(data);
      const visible = filterVisibleTasks(actor, [task]);
      if (visible.length === 0) {
        throw new PermissionError(
          'Acesso negado: você só pode visualizar suas próprias tarefas.'
        );
      }

      return task;
    } catch (error) {
      if (error instanceof PermissionError) {
        throw error;
      }
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async create(actor: User, payload: CreateTaskPayload): Promise<Task> {
    assertCanManageTasks(actor);

    if (USE_MOCK_API) {
      return mockRepository.createTask(actor, payload);
    }

    try {
      const { data } = await api.post<PocketBaseTaskRecord>(
        TASKS_RECORDS_ENDPOINT,
        {
          title: payload.title.trim(),
          description: payload.description.trim(),
          status: 'pendente',
          modality: toPocketBaseModality(payload.operationMode),
          assignedToId: payload.assignedToId,
        },
        {
          params: {
            expand: 'assignedToId',
          },
        }
      );

      return mapPocketBaseTask(data);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async update(
    actor: User,
    taskId: string,
    payload: UpdateTaskPayload
  ): Promise<Task> {
    assertCanManageTasks(actor);

    if (USE_MOCK_API) {
      return mockRepository.updateTask(actor, taskId, payload);
    }

    const pbPayload: Partial<{
      title: string;
      description: string;
      status: UpdateTaskPayload['status'];
      modality: PocketBaseTaskModality;
      assignedToId: string;
    }> = {};

    if (payload.title !== undefined) {
      pbPayload.title = payload.title.trim();
    }
    if (payload.description !== undefined) {
      pbPayload.description = payload.description.trim();
    }
    if (payload.status !== undefined) {
      pbPayload.status = payload.status;
    }
    if (payload.operationMode !== undefined) {
      pbPayload.modality = toPocketBaseModality(payload.operationMode);
    }
    if (payload.assignedToId !== undefined) {
      pbPayload.assignedToId = payload.assignedToId;
    }

    try {
      const { data } = await api.patch<PocketBaseTaskRecord>(
        `${TASKS_RECORDS_ENDPOINT}/${taskId}`,
        pbPayload,
        {
          params: {
            expand: 'assignedToId',
          },
        }
      );

      return mapPocketBaseTask(data);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async updateStatus(
    actor: User,
    task: Task,
    payload: UpdateTaskStatusPayload
  ): Promise<Task> {
    assertCanUpdateTaskStatus(actor, task);

    if (
      !canTransitionTaskStatusForRole(actor.role, task.status, payload.status)
    ) {
      throw new Error(
        `Transição inválida de "${task.status}" para "${payload.status}".`
      );
    }

    if (USE_MOCK_API) {
      const sanitizedMockPayload: UpdateTaskStatusPayload = {
        status: payload.status,
        interruptionReason:
          payload.status === 'interrompida'
            ? actor.role === 'funcionario'
              ? 'Atendimento prioritário ao cliente'
              : payload.interruptionReason?.trim() ||
                'Interrompida pelo gerente'
            : undefined,
      };
      return mockRepository.updateTaskStatus(
        actor,
        task.id,
        sanitizedMockPayload
      );
    }

    try {
      const { data } = await api.patch<PocketBaseTaskRecord>(
        `${TASKS_RECORDS_ENDPOINT}/${task.id}`,
        {
          status: payload.status,
        },
        {
          params: {
            expand: 'assignedToId',
          },
        }
      );

      return mapPocketBaseTask(data);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async remove(actor: User, taskId: string): Promise<void> {
    assertCanManageTasks(actor);

    if (USE_MOCK_API) {
      await mockRepository.deleteTask(actor, taskId);
      return;
    }

    try {
      await api.delete(`${TASKS_RECORDS_ENDPOINT}/${taskId}`);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },
};
