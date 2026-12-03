//Mantém os dados simulados isolados dos serviços Axios.

import type {
  AuthSession,
  CreateTaskPayload,
  Task,
  UpdateTaskPayload,
  UpdateTaskStatusPayload,
  User,
} from '@/src/types';
import {
  assertCanManageTasks,
  assertCanUpdateTaskStatus,
  assertCanViewEmployees,
  filterVisibleTasks,
} from '@/src/utils/permissions';
import { applyTaskStatusTransition } from '@/src/utils/taskRules';

interface MockUserRecord extends User {
  password: string;
}

/**
 * Dados temporários para demonstração sem backend.
 * AVISO: As credenciais e tokens abaixo são exclusivamente ilustrativos para testes locais
 * e NÃO representam autenticação segura ou definitiva.
 */
const MOCK_USERS: MockUserRecord[] = [
  {
    id: 'user-gerente-1',
    name: 'Carlos (Gerente)',
    email: 'gerente@sorveteria.com',
    password: '123',
    role: 'gerente',
  },
  {
    id: 'user-func-1',
    name: 'Ana Silva',
    email: 'ana@sorveteria.com',
    password: '123',
    role: 'funcionario',
  },
  {
    id: 'user-func-2',
    name: 'Bruno Costa',
    email: 'bruno@sorveteria.com',
    password: '123',
    role: 'funcionario',
  },
  {
    id: 'user-func-3',
    name: 'Mariana Souza',
    email: 'mariana@sorveteria.com',
    password: '123',
    role: 'funcionario',
  },
];

const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Limpeza de freezers do salão',
    description: 'Descongelar bordas, higienizar tampas e organizar potes.',
    status: 'pendente',
    operationMode: 'atendimento_normal',
    assignedToId: 'user-func-1',
    assignedToName: 'Ana Silva',
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: 'task-2',
    title: 'Auxílio na produção de baldes',
    description: 'Separar embalagens de 10L e auxiliar no envase de chocolate e morango.',
    status: 'em_andamento',
    operationMode: 'fabricacao_baldes',
    assignedToId: 'user-func-1',
    assignedToName: 'Ana Silva',
    createdAt: '2026-12-02T09:30:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'task-3',
    title: 'Organização do buffet de acompanhamentos',
    description: 'Repor granulados, caldas, casquinhas e higienizar colheres.',
    status: 'interrompida',
    operationMode: 'atendimento_normal',
    assignedToId: 'user-func-2',
    assignedToName: 'Bruno Costa',
    interruptionReason: 'Atendimento prioritário ao cliente',
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T11:15:00.000Z',
  },
  {
    id: 'task-4',
    title: 'Auxílio na produção de picolés',
    description: 'Embalar lotes de picolé de limão e abastecer o freezer de reserva.',
    status: 'concluida',
    operationMode: 'fabricacao_picoles',
    assignedToId: 'user-func-3',
    assignedToName: 'Mariana Souza',
    createdAt: '2026-12-02T08:00:00.000Z',
    updatedAt: '2026-12-02T11:30:00.000Z',
  },
];

let tasksStore: Task[] = INITIAL_TASKS.map((task) => ({ ...task }));

function sanitizeUser(record: MockUserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
  };
}

function buildDemoToken(userId: string): string {
  // Token simulado não criptográfico apenas para demonstrar persistência via AsyncStorage.
  return `demo-session:${userId}`;
}

function parseDemoToken(token: string): string | null {
  if (!token.startsWith('demo-session:')) {
    return null;
  }
  return token.replace('demo-session:', '').trim() || null;
}

function delay(ms = 250): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockRepository = {
  async login(email: string, password: string): Promise<AuthSession> {
    await delay();
    const normalizedEmail = email.trim().toLowerCase();
    const found = MOCK_USERS.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );

    if (!found) {
      throw new Error('E-mail ou senha inválidos.');
    }

    return {
      token: buildDemoToken(found.id),
      user: sanitizeUser(found),
      isSimulated: true,
    };
  },

  async getSessionUser(token: string): Promise<User> {
    await delay(150);
    const userId = parseDemoToken(token);
    const found = MOCK_USERS.find((u) => u.id === userId);
    if (!found) {
      throw new Error('Token de sessão inválido ou expirado.');
    }
    return sanitizeUser(found);
  },

  async listEmployees(actor: User): Promise<User[]> {
    await delay();
    assertCanViewEmployees(actor);
    return MOCK_USERS.filter((u) => u.role === 'funcionario').map(sanitizeUser);
  },

  async listTasks(actor: User): Promise<Task[]> {
    await delay();
    return filterVisibleTasks(actor, tasksStore).map((t) => ({ ...t }));
  },

  async getTaskById(actor: User, taskId: string): Promise<Task> {
    await delay(150);
    const found = tasksStore.find((t) => t.id === taskId);
    if (!found) {
      throw new Error('Tarefa não encontrada.');
    }
    const visible = filterVisibleTasks(actor, [found]);
    if (visible.length === 0) {
      throw new Error('Você não tem permissão para visualizar esta tarefa.');
    }
    return { ...found };
  },

  async createTask(actor: User, payload: CreateTaskPayload): Promise<Task> {
    await delay();
    assertCanManageTasks(actor);

    const assignee = MOCK_USERS.find(
      (u) => u.id === payload.assignedToId && u.role === 'funcionario'
    );
    if (!assignee) {
      throw new Error('Funcionário selecionado não encontrado.');
    }

    const now = new Date().toISOString();
    const newTask: Task = {
      id: `task-${Date.now()}`,
      title: payload.title.trim(),
      description: payload.description.trim(),
      status: 'pendente',
      operationMode: payload.operationMode,
      assignedToId: assignee.id,
      assignedToName: assignee.name,
      createdAt: now,
      updatedAt: now,
    };

    tasksStore = [newTask, ...tasksStore];
    return { ...newTask };
  },

  async updateTask(
    actor: User,
    taskId: string,
    payload: UpdateTaskPayload
  ): Promise<Task> {
    await delay();
    assertCanManageTasks(actor);

    const index = tasksStore.findIndex((t) => t.id === taskId);
    if (index === -1) {
      throw new Error('Tarefa não encontrada.');
    }

    const current = tasksStore[index];
    let assignedToName = current.assignedToName;

    if (payload.assignedToId && payload.assignedToId !== current.assignedToId) {
      const assignee = MOCK_USERS.find(
        (u) => u.id === payload.assignedToId && u.role === 'funcionario'
      );
      if (!assignee) {
        throw new Error('Funcionário selecionado não encontrado.');
      }
      assignedToName = assignee.name;
    }

    const updated: Task = {
      ...current,
      ...payload,
      title: payload.title !== undefined ? payload.title.trim() : current.title,
      description:
        payload.description !== undefined
          ? payload.description.trim()
          : current.description,
      assignedToName,
      interruptionReason:
        payload.status && payload.status !== 'interrompida'
          ? undefined
          : (payload.interruptionReason ?? current.interruptionReason),
      updatedAt: new Date().toISOString(),
    };

    tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
    return { ...updated };
  },

  async updateTaskStatus(
    actor: User,
    taskId: string,
    payload: UpdateTaskStatusPayload
  ): Promise<Task> {
    await delay();
    const current = tasksStore.find((t) => t.id === taskId);
    if (!current) {
      throw new Error('Tarefa não encontrada.');
    }

    assertCanUpdateTaskStatus(actor, current);

    const updated = applyTaskStatusTransition(
      current,
      payload.status,
      payload.interruptionReason,
      actor.role
    );

    tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
    return { ...updated };
  },

  async deleteTask(actor: User, taskId: string): Promise<void> {
    await delay();
    assertCanManageTasks(actor);

    const exists = tasksStore.some((t) => t.id === taskId);
    if (!exists) {
      throw new Error('Tarefa não encontrada.');
    }

    tasksStore = tasksStore.filter((t) => t.id !== taskId);
  },
};
