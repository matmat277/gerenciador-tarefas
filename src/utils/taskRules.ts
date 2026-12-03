//concentra as transições de estado. 
// O funcionário não consegue concluir uma tarefa pendente diretamente, por exemplo.
import type { Task, TaskStatus } from '@/src/types';

export interface TaskActionOption {
  nextStatus: TaskStatus;
  label: string;
  variant: 'primary' | 'warning' | 'success';
}

const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  pendente: ['em_andamento'],
  em_andamento: ['interrompida', 'concluida'],
  interrompida: ['em_andamento'],
  concluida: [],
};

export function canTransitionTaskStatus(
  currentStatus: TaskStatus,
  nextStatus: TaskStatus
): boolean {
  return VALID_TRANSITIONS[currentStatus].includes(nextStatus);
}

/**
 * Retorna as ações permitidas para o funcionário conforme o estado atual da tarefa.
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

export function applyTaskStatusTransition(
  task: Task,
  nextStatus: TaskStatus,
  interruptionReason?: string
): Task {
  if (!canTransitionTaskStatus(task.status, nextStatus)) {
    throw new Error(
      `Transição inválida de "${task.status}" para "${nextStatus}".`
    );
  }

  return {
    ...task,
    status: nextStatus,
    interruptionReason:
      nextStatus === 'interrompida'
        ? interruptionReason?.trim() || 'Atendimento prioritário ao cliente'
        : undefined,
    updatedAt: new Date().toISOString(),
  };
}
