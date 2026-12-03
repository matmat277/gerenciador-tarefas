//concentra as transições de estado.
// O funcionário não consegue concluir uma tarefa pendente diretamente, por exemplo.
import type { Task, TaskStatus, UserRole } from '@/src/types';

export interface TaskActionOption {
  nextStatus: TaskStatus;
  label: string;
  variant: 'primary' | 'warning' | 'success';
}

const VALID_EMPLOYEE_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  pendente: ['em_andamento'],
  em_andamento: ['interrompida', 'concluida'],
  interrompida: ['em_andamento'],
  concluida: [],
};

export function canTransitionTaskStatus(
  currentStatus: TaskStatus,
  nextStatus: TaskStatus
): boolean {
  return VALID_EMPLOYEE_TRANSITIONS[currentStatus].includes(nextStatus);
}

/**
 * O gerente possui controle total de status sobre qualquer tarefa atribuída.
 * A funcionária segue estritamente as 4 transições operacionais de execução.
 */
export function canTransitionTaskStatusForRole(
  role: UserRole,
  currentStatus: TaskStatus,
  nextStatus: TaskStatus
): boolean {
  if (role === 'gerente') {
    return nextStatus !== currentStatus;
  }

  return canTransitionTaskStatus(currentStatus, nextStatus);
}

/**
 * Retorna as ações permitidas para a funcionária conforme o estado atual da tarefa.
 * O atendimento ao cliente possui prioridade, permitindo interromper e retomar depois.
 */
export function getAvailableEmployeeActions(
  status: TaskStatus
): TaskActionOption[] {
  switch (status) {
    case 'pendente':
      return [
        {
          nextStatus: 'em_andamento',
          label: 'Iniciar tarefa',
          variant: 'primary',
        },
      ];
    case 'em_andamento':
      return [
        {
          nextStatus: 'interrompida',
          label: 'Interromper (Atender cliente)',
          variant: 'warning',
        },
        {
          nextStatus: 'concluida',
          label: 'Concluir tarefa',
          variant: 'success',
        },
      ];
    case 'interrompida':
      return [
        {
          nextStatus: 'em_andamento',
          label: 'Retomar tarefa',
          variant: 'primary',
        },
      ];
    case 'concluida':
      return [];
  }
}

/**
 * Retorna ações rápidas de controle operacional para o gerente na listagem de tarefas.
 */
export function getAvailableManagerStatusActions(
  status: TaskStatus
): TaskActionOption[] {
  switch (status) {
    case 'pendente':
      return [
        {
          nextStatus: 'em_andamento',
          label: 'Iniciar',
          variant: 'primary',
        },
        {
          nextStatus: 'concluida',
          label: 'Concluir',
          variant: 'success',
        },
      ];
    case 'em_andamento':
      return [
        {
          nextStatus: 'interrompida',
          label: 'Interromper',
          variant: 'warning',
        },
        {
          nextStatus: 'concluida',
          label: 'Concluir',
          variant: 'success',
        },
      ];
    case 'interrompida':
      return [
        {
          nextStatus: 'em_andamento',
          label: 'Retomar',
          variant: 'primary',
        },
        {
          nextStatus: 'concluida',
          label: 'Concluir',
          variant: 'success',
        },
      ];
    case 'concluida':
      return [
        {
          nextStatus: 'pendente',
          label: 'Reabrir',
          variant: 'primary',
        },
      ];
  }
}

export function applyTaskStatusTransition(
  task: Task,
  nextStatus: TaskStatus,
  interruptionReason?: string,
  role: UserRole = 'funcionario'
): Task {
  if (!canTransitionTaskStatusForRole(role, task.status, nextStatus)) {
    throw new Error(
      `Transição inválida de "${task.status}" para "${nextStatus}".`
    );
  }

  const resolvedReason =
    nextStatus === 'interrompida'
      ? role === 'funcionario'
        ? 'Atendimento prioritário ao cliente'
        : interruptionReason?.trim() || 'Interrompida pelo gerente'
      : undefined;

  return {
    ...task,
    status: nextStatus,
    interruptionReason: resolvedReason,
    updatedAt: new Date().toISOString(),
  };
}
