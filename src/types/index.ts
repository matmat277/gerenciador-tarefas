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

/**
 * Contratos alinhados às coleções reais do PocketBase (v0.43.0).
 */
export type PocketBaseUserRole = 'gerente' | 'funcionaria';

export type PocketBaseTaskModality = 'baldes' | 'picolés' | 'atendimento';

export interface PocketBaseRecordBase {
  id: string;
  created: string;
  updated: string;
  collectionId?: string;
  collectionName?: string;
}

export interface PocketBaseUserRecord extends PocketBaseRecordBase {
  email: string;
  name: string;
  role: PocketBaseUserRole;
  verified?: boolean;
  emailVisibility?: boolean;
}

export interface PocketBaseTaskExpand {
  assignedToId?: PocketBaseUserRecord;
}

export interface PocketBaseTaskRecord extends PocketBaseRecordBase {
  title: string;
  description: string;
  status: TaskStatus;
  modality: PocketBaseTaskModality;
  assignedToId: string;
  expand?: PocketBaseTaskExpand;
}

export interface PocketBaseListResponse<T> {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: T[];
}

export interface PocketBaseAuthResponse {
  token: string;
  record: PocketBaseUserRecord;
}

export interface PocketBaseFieldError {
  code?: string;
  message?: string;
}

export interface PocketBaseErrorResponse {
  code?: number;
  message?: string;
  data?: Record<string, PocketBaseFieldError>;
}
