import type {
  CreateTaskPayload,
  Task,
  UpdateTaskPayload,
  UpdateTaskStatusPayload,
  User,
} from '@/src/types';
import {
  assertCanManageTasks,
  assertCanUpdateTaskStatus,
} from '@/src/utils/permissions';
import { canTransitionTaskStatus } from '@/src/utils/taskRules';

import { api, extractApiErrorMessage, USE_MOCK_API } from './api';
import { mockRepository } from './mockRepository';

export const taskService = {
  async getAll(actor: User): Promise<Task[]> {
    if (USE_MOCK_API) {
      return mockRepository.listTasks(actor);
    }

    try {
      const { data } = await api.get<Task[]>('/tasks');
      return data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async getById(actor: User, taskId: string): Promise<Task> {
    if (USE_MOCK_API) {
      return mockRepository.getTaskById(actor, taskId);
    }

    try {
      const { data } = await api.get<Task>(`/tasks/${taskId}`);
      return data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async create(actor: User, payload: CreateTaskPayload): Promise<Task> {
    assertCanManageTasks(actor);

    if (USE_MOCK_API) {
      return mockRepository.createTask(actor, payload);
    }

    try {
      const { data } = await api.post<Task>('/tasks', payload);
      return data;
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

    try {
      const { data } = await api.put<Task>(`/tasks/${taskId}`, payload);
      return data;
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

    if (!canTransitionTaskStatus(task.status, payload.status)) {
      throw new Error(
        `Transição inválida de "${task.status}" para "${payload.status}".`
      );
    }

    if (USE_MOCK_API) {
      return mockRepository.updateTaskStatus(actor, task.id, payload);
    }

    try {
      const { data } = await api.patch<Task>(
        `/tasks/${task.id}/status`,
        payload
      );
      return data;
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
      await api.delete(`/tasks/${taskId}`);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },
};
