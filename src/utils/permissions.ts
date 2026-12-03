//separa as regras de autorização da interface.
import type { Task, User } from '@/src/types';

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export function isManager(user: User | null): boolean {
  return user?.role === 'gerente';
}

export function canManageTasks(user: User | null): boolean {
  return isManager(user);
}

export function canViewEmployees(user: User | null): boolean {
  return isManager(user);
}

export function canUpdateTaskStatus(user: User | null, task: Task): boolean {
  if (!user) {
    return false;
  }

  if (user.role === 'gerente') {
    return true;
  }

  return task.assignedToId === user.id;
}

export function assertCanManageTasks(user: User | null): asserts user is User {
  if (!canManageTasks(user)) {
    throw new PermissionError(
      'Acesso negado: apenas gerentes podem criar, descrever, atribuir ou excluir tarefas.'
    );
  }
}

export function assertCanViewEmployees(user: User | null): asserts user is User {
  if (!canViewEmployees(user)) {
    throw new PermissionError(
      'Acesso negado: apenas gerentes podem listar funcionários.'
    );
  }
}

export function assertCanUpdateTaskStatus(
  user: User | null,
  task: Task
): asserts user is User {
  if (!canUpdateTaskStatus(user, task)) {
    throw new PermissionError(
      'Acesso negado: você só pode atualizar o estado das suas próprias tarefas.'
    );
  }
}

export function filterVisibleTasks(user: User | null, tasks: Task[]): Task[] {
  if (!user) {
    return [];
  }

  if (user.role === 'gerente') {
    return tasks;
  }

  return tasks.filter((task) => task.assignedToId === user.id);
}
