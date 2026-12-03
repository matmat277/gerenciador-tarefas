import { employeeService } from '@/src/services/employeeService';
import { taskService } from '@/src/services/taskService';
import type { User } from '@/src/types';

const gerente: User = {
  id: 'user-gerente-1',
  name: 'Carlos (Gerente)',
  email: 'gerente@sorveteria.com',
  role: 'gerente',
};

const ana: User = {
  id: 'user-func-1',
  name: 'Ana Silva',
  email: 'ana@sorveteria.com',
  role: 'funcionario',
};

describe('Preservação do comportamento mock nos serviços', () => {
  it('lista funcionárias e executa CRUD completo de tarefas via mockRepository quando USE_MOCK_API está ativo', async () => {
    const employees = await employeeService.getAll(gerente);
    expect(employees.length).toBeGreaterThan(0);
    expect(employees.every((u) => u.role === 'funcionario')).toBe(true);

    const initialTasks = await taskService.getAll(gerente);
    expect(initialTasks.length).toBeGreaterThan(0);

    const created = await taskService.create(gerente, {
      title: 'Limpeza do balcão',
      description: 'Higienizar vidros e bancada.',
      operationMode: 'atendimento_normal',
      assignedToId: ana.id,
    });
    expect(created.status).toBe('pendente');
    expect(created.assignedToName).toBe('Ana Silva');

    const byId = await taskService.getById(ana, created.id);
    expect(byId.id).toBe(created.id);

    const started = await taskService.updateStatus(ana, created, {
      status: 'em_andamento',
    });
    expect(started.status).toBe('em_andamento');

    const interrupted = await taskService.updateStatus(ana, started, {
      status: 'interrompida',
    });
    expect(interrupted.status).toBe('interrompida');
    expect(interrupted.interruptionReason).toBe(
      'Atendimento prioritário ao cliente'
    );

    const updated = await taskService.update(gerente, created.id, {
      title: 'Limpeza do balcão atualizada',
    });
    expect(updated.title).toBe('Limpeza do balcão atualizada');

    await taskService.remove(gerente, created.id);
    await expect(taskService.getById(gerente, created.id)).rejects.toThrow(
      'Tarefa não encontrada.'
    );
  });
});
