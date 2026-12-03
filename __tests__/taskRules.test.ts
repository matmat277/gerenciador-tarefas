import type { Task } from '@/src/types';
import {
  applyTaskStatusTransition,
  canTransitionTaskStatus,
  canTransitionTaskStatusForRole,
  getAvailableEmployeeActions,
  getAvailableManagerStatusActions,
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
  it('permite à funcionária iniciar, interromper para atendimento, retomar e concluir', () => {
    const pendente = makeTask({ status: 'pendente' });

    const emAndamento = applyTaskStatusTransition(
      pendente,
      'em_andamento',
      undefined,
      'funcionario'
    );
    expect(emAndamento.status).toBe('em_andamento');

    const interrompida = applyTaskStatusTransition(
      emAndamento,
      'interrompida',
      'Motivo personalizado qualquer',
      'funcionario'
    );
    expect(interrompida.status).toBe('interrompida');
    expect(interrompida.interruptionReason).toBe(
      'Atendimento prioritário ao cliente'
    );

    const retomada = applyTaskStatusTransition(
      interrompida,
      'em_andamento',
      undefined,
      'funcionario'
    );
    expect(retomada.status).toBe('em_andamento');
    expect(retomada.interruptionReason).toBeUndefined();

    const concluida = applyTaskStatusTransition(
      retomada,
      'concluida',
      undefined,
      'funcionario'
    );
    expect(concluida.status).toBe('concluida');
  });

  it('bloqueia transições fora do fluxo para funcionária e libera controle total ao gerente', () => {
    const pendente = makeTask({ status: 'pendente' });
    const concluida = makeTask({ status: 'concluida' });

    expect(canTransitionTaskStatus('pendente', 'concluida')).toBe(false);
    expect(
      canTransitionTaskStatusForRole('funcionario', 'pendente', 'concluida')
    ).toBe(false);
    expect(() =>
      applyTaskStatusTransition(pendente, 'concluida', undefined, 'funcionario')
    ).toThrow('Transição inválida');

    expect(canTransitionTaskStatus('concluida', 'em_andamento')).toBe(false);
    expect(() =>
      applyTaskStatusTransition(
        concluida,
        'em_andamento',
        undefined,
        'funcionario'
      )
    ).toThrow('Transição inválida');

    // Gerente possui controle operacional completo sobre os estados
    expect(
      canTransitionTaskStatusForRole('gerente', 'pendente', 'concluida')
    ).toBe(true);
    expect(
      canTransitionTaskStatusForRole('gerente', 'concluida', 'pendente')
    ).toBe(true);

    const concluidaDireto = applyTaskStatusTransition(
      pendente,
      'concluida',
      undefined,
      'gerente'
    );
    expect(concluidaDireto.status).toBe('concluida');

    const reaberta = applyTaskStatusTransition(
      concluidaDireto,
      'pendente',
      undefined,
      'gerente'
    );
    expect(reaberta.status).toBe('pendente');
  });

  it('retorna as ações corretas para funcionária e gerente em cada estado', () => {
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

    expect(
      getAvailableManagerStatusActions('pendente').map((a) => a.nextStatus)
    ).toEqual(['em_andamento', 'concluida']);
    expect(
      getAvailableManagerStatusActions('concluida').map((a) => a.nextStatus)
    ).toEqual(['pendente']);
  });
});
