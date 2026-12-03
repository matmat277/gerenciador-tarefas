import type { Task } from '@/src/types';
import {
  applyTaskStatusTransition,
  canTransitionTaskStatus,
  getAvailableEmployeeActions,
} from '@/src/utils/taskRules';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Limpeza de freezers',
    description: 'Higienizar tampas e organizar potes.',
    status: 'pendente',
    operationMode: 'atendimento_normal',
    assignedToId: 'user-func-1',
    assignedToName: 'Ana Silva',
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
    ...overrides,
  };
}

describe('Regras de transição de estados das tarefas', () => {
  it('permite iniciar, interromper para atendimento, retomar e concluir uma tarefa', () => {
    const pendente = makeTask({ status: 'pendente' });

    const emAndamento = applyTaskStatusTransition(pendente, 'em_andamento');
    expect(emAndamento.status).toBe('em_andamento');

    const interrompida = applyTaskStatusTransition(
      emAndamento,
      'interrompida',
      'Cliente no balcão'
    );
    expect(interrompida.status).toBe('interrompida');
    expect(interrompida.interruptionReason).toBe('Cliente no balcão');

    const retomada = applyTaskStatusTransition(interrompida, 'em_andamento');
    expect(retomada.status).toBe('em_andamento');
    expect(retomada.interruptionReason).toBeUndefined();

    const concluida = applyTaskStatusTransition(retomada, 'concluida');
    expect(concluida.status).toBe('concluida');
  });

  it('bloqueia transições inválidas de estado', () => {
    const pendente = makeTask({ status: 'pendente' });
    const concluida = makeTask({ status: 'concluida' });

    expect(canTransitionTaskStatus('pendente', 'concluida')).toBe(false);
    expect(() => applyTaskStatusTransition(pendente, 'concluida')).toThrow(
      'Transição inválida'
    );

    expect(canTransitionTaskStatus('concluida', 'em_andamento')).toBe(false);
    expect(() => applyTaskStatusTransition(concluida, 'em_andamento')).toThrow(
      'Transição inválida'
    );
  });

  it('retorna as ações corretas para cada estado do funcionário', () => {
    expect(
      getAvailableEmployeeActions('pendente').map((a) => a.nextStatus)
    ).toEqual(['em_andamento']);
    expect(
      getAvailableEmployeeActions('em_andamento').map((a) => a.nextStatus)
    ).toEqual(['interrompida', 'concluida']);
    expect(
      getAvailableEmployeeActions('interrompida').map((a) => a.nextStatus)
    ).toEqual(['em_andamento']);
    expect(getAvailableEmployeeActions('concluida')).toEqual([]);
  });
});
