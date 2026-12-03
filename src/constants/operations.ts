import type { OperationMode, TaskStatus } from '@/src/types';

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  interrompida: 'Interrompida',
  concluida: 'Concluída',
};

export const TASK_STATUS_COLORS: Record<
  TaskStatus,
  { background: string; text: string; border: string }
> = {
  pendente: { background: '#FEF3C7', text: '#92400E', border: '#F59E0B' },
  em_andamento: { background: '#DBEAFE', text: '#1E40AF', border: '#3B82F6' },
  interrompida: { background: '#FFEDD5', text: '#9A3412', border: '#EA580C' },
  concluida: { background: '#DCFCE7', text: '#166534', border: '#22C55E' },
};

export const OPERATION_MODE_LABEL: Record<OperationMode, string> = {
  fabricacao_baldes: 'Fabricação de baldes',
  fabricacao_picoles: 'Fabricação de picolés',
  atendimento_normal: 'Atendimento normal',
};

export const OPERATION_MODE_OPTIONS: { value: OperationMode; label: string }[] = [
  { value: 'atendimento_normal', label: OPERATION_MODE_LABEL.atendimento_normal },
  { value: 'fabricacao_baldes', label: OPERATION_MODE_LABEL.fabricacao_baldes },
  { value: 'fabricacao_picoles', label: OPERATION_MODE_LABEL.fabricacao_picoles },
];

export const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'pendente', label: TASK_STATUS_LABEL.pendente },
  { value: 'em_andamento', label: TASK_STATUS_LABEL.em_andamento },
  { value: 'interrompida', label: TASK_STATUS_LABEL.interrompida },
  { value: 'concluida', label: TASK_STATUS_LABEL.concluida },
];
