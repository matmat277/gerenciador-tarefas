import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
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
import { TASK_STATUS_LABEL } from '@/src/constants/operations';
import { useAuth } from '@/src/contexts/AuthContext';
import { taskService } from '@/src/services/taskService';
import type { Task, TaskStatus } from '@/src/types';
import { getAvailableEmployeeActions } from '@/src/utils/taskRules';

export default function FuncionarioTarefasScreen() {
  const { user, signOut } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadMyTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const data = await taskService.getAll(user);
      setTasks(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar suas tarefas.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadMyTasks();
    }, [loadMyTasks])
  );

  async function handleStatusChange(task: Task, nextStatus: TaskStatus) {
    if (!user) return;
    setUpdatingTaskId(task.id);
    setError(null);
    setFeedback(null);

    try {
      const updated = await taskService.updateStatus(user, task, {
        status: nextStatus,
        interruptionReason:
          nextStatus === 'interrompida'
            ? 'Atendimento prioritário ao cliente'
            : undefined,
      });

      const refreshed = await taskService.getAll(user);
      setTasks(refreshed);
      setFeedback(
        `Tarefa "${updated.title}" atualizada para ${TASK_STATUS_LABEL[updated.status]}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o estado da tarefa.'
      );
    } finally {
      setUpdatingTaskId(null);
    }
  }

  if (loading && tasks.length === 0) {
    return <LoadingView message="Carregando suas tarefas..." />;
  }

  return (
    <View style={styles.screen}>
      <View style={styles.headerCard}>
        <View style={styles.headerInfo}>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={[styles.refreshButton, loading && styles.disabled]}
            disabled={loading}
            onPress={loadMyTasks}>
            {loading ? (
              <ActivityIndicator size="small" color="#334155" />
            ) : (
              <Text style={styles.refreshText}>Atualizar</Text>
            )}
          </Pressable>
          <Pressable style={styles.logoutButton} onPress={signOut}>
            <Text style={styles.logoutText}>Sair</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.priorityNotice}>
        <Text style={styles.priorityText}>
          Atendimento aos clientes tem prioridade: você pode iniciar, concluir,
          interromper exclusivamente para atender um cliente e retomar suas
          tarefas atribuídas.
        </Text>
      </View>

      {error ? <ErrorBanner message={error} onRetry={loadMyTasks} /> : null}
      {feedback ? (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={loadMyTasks}
        ListEmptyComponent={
          <EmptyListView
            title="Você não possui tarefas atribuídas"
            subtitle="Aguarde o gerente distribuir novas atividades ou toque em atualizar."
          />
        }
        renderItem={({ item }) => {
          const actions = getAvailableEmployeeActions(item.status);
          const isUpdating = updatingTaskId === item.id;

          return (
            <TaskCard task={item} showAssignee={false}>
              {isUpdating ? (
                <ActivityIndicator size="small" color="#0284C7" />
              ) : (
                actions.map((action) => (
                  <Pressable
                    key={action.nextStatus}
                    style={[
                      styles.actionButton,
                      action.variant === 'warning' && styles.warningButton,
                      action.variant === 'success' && styles.successButton,
                    ]}
                    onPress={() =>
                      handleStatusChange(item, action.nextStatus)
                    }>
                    <Text
                      style={[
                        styles.actionText,
                        action.variant === 'warning' && styles.warningText,
                        action.variant === 'success' && styles.successText,
                      ]}>
                      {action.label}
                    </Text>
                  </Pressable>
                ))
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
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  email: {
    fontSize: 13,
    color: '#64748B',
  },
  logoutButton: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refreshButton: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  refreshText: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 13,
  },
  disabled: {
    opacity: 0.6,
  },
  logoutText: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 13,
  },
  priorityNotice: {
    backgroundColor: '#E0F2FE',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  priorityText: {
    fontSize: 12,
    color: '#075985',
    lineHeight: 17,
    fontWeight: '500',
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
  actionButton: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 12,
    paddingVertical: 9,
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
  actionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  warningText: {
    color: '#9A3412',
  },
  successText: {
    color: '#FFFFFF',
  },
});
