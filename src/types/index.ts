export type UserRole = 'gerente' | 'funcionario';

export type TaskStatus =
  | 'pendente'
  | 'em_andamento'
  | 'interrompida'
  | 'concluida';

/**
 * Modalidades de funcionamento da sorveteria.
 * Usadas apenas como contexto operacional, sem restringir criação ou execução de tarefas.
 */
export type OperationMode =
  | 'fabricacao_baldes'
  | 'fabricacao_picoles'
  | 'atendimento_normal';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthSession {
  token: string;
  user: User;
  isSimulated?: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  operationMode: OperationMode;
  assignedToId: string;
  assignedToName?: string;
  interruptionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description: string;
  operationMode: OperationMode;
  assignedToId: string;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  operationMode?: OperationMode;
  assignedToId?: string;
  status?: TaskStatus;
  interruptionReason?: string;
}

export interface UpdateTaskStatusPayload {
  status: TaskStatus;
  interruptionReason?: string;
}
