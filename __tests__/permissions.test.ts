import type { Task, User } from '@/src/types';
import {
  assertCanManageTasks,
  assertCanUpdateTaskStatus,
  assertCanViewEmployees,
  filterVisibleTasks,
  PermissionError,
} from '@/src/utils/permissions';

const gerente: User = {
  id: 'gerente-1',
  name: 'Carlos',
  email: 'gerente@sorveteria.com',
  role: 'gerente',
};

const ana: User = {
  id: 'func-1',
  name: 'Ana',
  email: 'ana@sorveteria.com',
  role: 'funcionario',
};

const bruno: User = {
  id: 'func-2',
  name: 'Bruno',
  email: 'bruno@sorveteria.com',
  role: 'funcionario',
};

const tarefaAna: Task = {
  id: 'task-1',
  title: 'Organização de caixas',
  description: 'Organizar caixas de picolé no estoque.',
  status: 'pendente',
  operationMode: 'fabricacao_picoles',
  assignedToId: ana.id,
  createdAt: '2026-12-02T09:00:00.000Z',
  updatedAt: '2026-12-02T09:00:00.000Z',
};

const tarefaBruno: Task = {
  ...tarefaAna,
  id: 'task-2',
  title: 'Abastecimento de freezers',
  assignedToId: bruno.id,
};

describe('Validação de permissões por perfil', () => {
  it('permite que o gerente gerencie tarefas, visualize funcionários e altere qualquer tarefa', () => {
    expect(() => assertCanManageTasks(gerente)).not.toThrow();
    expect(() => assertCanViewEmployees(gerente)).not.toThrow();
    expect(() => assertCanUpdateTaskStatus(gerente, tarefaAna)).not.toThrow();
    expect(() =>
      assertCanUpdateTaskStatus(gerente, tarefaBruno)
    ).not.toThrow();
    expect(filterVisibleTasks(gerente, [tarefaAna, tarefaBruno])).toHaveLength(
      2
    );
  });

  it('impede que funcionárias criem, editem, descrevam, atribuam, excluam ou listem funcionários', () => {
    expect(() => assertCanManageTasks(ana)).toThrow(PermissionError);
    expect(() => assertCanViewEmployees(ana)).toThrow(PermissionError);
    expect(() => assertCanManageTasks(null)).toThrow(PermissionError);
  });

  it('permite que funcionária atualize o andamento apenas das suas próprias tarefas', () => {
    expect(() => assertCanUpdateTaskStatus(ana, tarefaAna)).not.toThrow();
    expect(() => assertCanUpdateTaskStatus(ana, tarefaBruno)).toThrow(
      PermissionError
    );

    const visibleToAna = filterVisibleTasks(ana, [tarefaAna, tarefaBruno]);
    expect(visibleToAna).toEqual([tarefaAna]);
  });
});
