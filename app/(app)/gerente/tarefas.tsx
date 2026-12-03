import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  EmptyListView,
  ErrorBanner,
  LoadingView,
} from '@/src/components/StateFeedback';
import { TaskCard } from '@/src/components/TaskCard';
import {
  TASK_STATUS_LABEL,
  TASK_STATUS_OPTIONS,
} from '@/src/constants/operations';
import { useAuth } from '@/src/contexts/AuthContext';
import { taskService } from '@/src/services/taskService';
import type { Task, TaskStatus } from '@/src/types';
import { getAvailableManagerStatusActions } from '@/src/utils/taskRules';

type FilterValue = 'todas' | TaskStatus;

export default function GerenteTarefasScreen() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<FilterValue>('todas');
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const data = await taskService.getAll(user);
      setTasks(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar as tarefas.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  const filteredTasks = useMemo(() => {
    if (filter === 'todas') {
      return tasks;
    }
    return tasks.filter((task) => task.status === filter);
  }, [tasks, filter]);

  async function handleStatusChange(task: Task, nextStatus: TaskStatus) {
    if (!user) return;
    setBusyTaskId(task.id);
    setError(null);
    setFeedback(null);

    try {
      const updated = await taskService.updateStatus(user, task, {
        status: nextStatus,
        interruptionReason:
          nextStatus === 'interrompida'
            ? 'Interrompida pelo gerente'
            : undefined,
      });

      const refreshed = await taskService.getAll(user);
      setTasks(refreshed);
      setFeedback(
        `Status de "${updated.title}" alterado para ${TASK_STATUS_LABEL[updated.status]}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o status da tarefa.'
      );
    } finally {
      setBusyTaskId(null);
    }
  }

  async function performDelete(taskId: string) {
    if (!user) return;
    setBusyTaskId(taskId);
    setConfirmDeleteId(null);
    setError(null);
    setFeedback(null);

    try {
      await taskService.remove(user, taskId);
      const refreshed = await taskService.getAll(user);
      setTasks(refreshed);
      setFeedback('Tarefa removida com sucesso.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível excluir a tarefa.'
      );
    } finally {
      setBusyTaskId(null);
    }
  }

  if (loading && tasks.length === 0) {
    return <LoadingView message="Carregando tarefas..." />;
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable
          style={styles.newButton}
          onPress={() => router.push('/(app)/gerente/tarefa-form')}>
          <Text style={styles.newButtonText}>+ Nova Tarefa</Text>
        </Pressable>
        <Pressable
          style={[styles.refreshButton, loading && styles.disabled]}
          disabled={loading}
          onPress={loadTasks}>
          {loading ? (
            <ActivityIndicator size="small" color="#334155" />
          ) : (
            <Text style={styles.refreshButtonText}>Atualizar</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.filterRow}>
        <Pressable
          style={[
            styles.filterChip,
            filter === 'todas' && styles.filterChipActive,
          ]}
          onPress={() => setFilter('todas')}>
          <Text
            style={[
              styles.filterText,
              filter === 'todas' && styles.filterTextActive,
            ]}>
            Todas
          </Text>
        </Pressable>

        {TASK_STATUS_OPTIONS.map((option) => (
          <Pressable
            key={option.value}
            style={[
              styles.filterChip,
              filter === option.value && styles.filterChipActive,
            ]}
            onPress={() => setFilter(option.value)}>
            <Text
              style={[
                styles.filterText,
                filter === option.value && styles.filterTextActive,
              ]}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {error ? <ErrorBanner message={error} onRetry={loadTasks} /> : null}
      {feedback ? (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={loadTasks}
        ListEmptyComponent={
          <EmptyListView
            title="Nenhuma tarefa encontrada"
            subtitle="Crie uma nova tarefa ou altere o filtro selecionado."
          />
        }
        renderItem={({ item }) => {
          const isBusy = busyTaskId === item.id;
          const isConfirmingDelete = confirmDeleteId === item.id;
          const statusActions = getAvailableManagerStatusActions(item.status);
          return (
            <TaskCard task={item}>
              {isBusy ? (
                <ActivityIndicator size="small" color="#0284C7" />
              ) : isConfirmingDelete ? (
                <>
                  <Pressable
                    style={styles.confirmDeleteButton}
                    onPress={() => performDelete(item.id)}>
                    <Text style={styles.confirmDeleteText}>
                      Confirmar exclusão
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.cancelButton}
                    onPress={() => setConfirmDeleteId(null)}>
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  {statusActions.map((action) => (
                    <Pressable
                      key={action.nextStatus}
                      style={[
                        styles.statusButton,
                        action.variant === 'warning' && styles.warningButton,
                        action.variant === 'success' && styles.successButton,
                      ]}
                      onPress={() => handleStatusChange(item, action.nextStatus)}>
                      <Text
                        style={[
                          styles.statusButtonText,
                          action.variant === 'warning' && styles.warningText,
                        ]}>
                        {action.label}
                      </Text>
                    </Pressable>
                  ))}
                  <Pressable
                    style={styles.editButton}
                    onPress={() =>
                      router.push({
                        pathname: '/(app)/gerente/tarefa-form',
                        params: { id: item.id },
                      })
                    }>
                    <Text style={styles.editButtonText}>Editar / Atribuir</Text>
                  </Pressable>
                  <Pressable
                    style={styles.deleteButton}
                    onPress={() => setConfirmDeleteId(item.id)}>
                    <Text style={styles.deleteButtonText}>Excluir</Text>
                  </Pressable>
                </>
              )}
            </TaskCard>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  newButton: {
    flex: 1,
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  newButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  refreshButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: 'center',
  },
  refreshButtonText: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterChipActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  feedbackBox: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  feedbackText: {
    color: '#166534',
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 24,
  },
  editButton: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  statusButton: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  warningButton: {
    backgroundColor: '#FFEDD5',
    borderWidth: 1,
    borderColor: '#FB923C',
  },
  successButton: {
    backgroundColor: '#16A34A',
  },
  statusButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  warningText: {
    color: '#9A3412',
  },
  editButtonText: {
    color: '#0369A1',
    fontWeight: '700',
    fontSize: 13,
  },
  deleteButton: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteButtonText: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 13,
  },
  confirmDeleteButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  confirmDeleteText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  cancelButton: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelButtonText: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 13,
  },
  disabled: {
    opacity: 0.6,
  },
});
