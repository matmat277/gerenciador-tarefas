import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ErrorBanner, LoadingView } from '@/src/components/StateFeedback';
import {
  OPERATION_MODE_OPTIONS,
  TASK_STATUS_COLORS,
  TASK_STATUS_LABEL,
} from '@/src/constants/operations';
import { useAuth } from '@/src/contexts/AuthContext';
import { employeeService } from '@/src/services/employeeService';
import { taskService } from '@/src/services/taskService';
import type { Task, TaskStatus, User } from '@/src/types';

export default function GerenteDashboardScreen() {
  const { user, signOut } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const [tasksData, employeesData] = await Promise.all([
        taskService.getAll(user),
        employeeService.getAll(user),
      ]);
      setTasks(tasksData);
      setEmployees(employeesData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar o painel operacional.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  function countByStatus(status: TaskStatus): number {
    return tasks.filter((t) => t.status === status).length;
  }

  if (loading && tasks.length === 0) {
    return <LoadingView message="Carregando painel do gerente..." />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerCard}>
        <View style={styles.headerInfo}>
          <Text style={styles.greeting}>Olá, {user?.name}</Text>
          <Text style={styles.roleText}>
            Perfil: Gerente • {employees.length} funcionários • {tasks.length}{' '}
            tarefas
          </Text>
        </View>
        <Pressable style={styles.logoutButton} onPress={signOut}>
          <Text style={styles.logoutText}>Sair</Text>
        </Pressable>
      </View>

      {error ? <ErrorBanner message={error} onRetry={loadDashboard} /> : null}

      <Text style={styles.sectionTitle}>Resumo das Tarefas</Text>
      <View style={styles.statsGrid}>
        {(
          ['pendente', 'em_andamento', 'interrompida', 'concluida'] as TaskStatus[]
        ).map((status) => {
          const palette = TASK_STATUS_COLORS[status];
          return (
            <View
              key={status}
              style={[
                styles.statCard,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
              ]}>
              <Text style={[styles.statNumber, { color: palette.text }]}>
                {countByStatus(status)}
              </Text>
              <Text style={[styles.statLabel, { color: palette.text }]}>
                {TASK_STATUS_LABEL[status]}
              </Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Ações Administrativas</Text>
      <View style={styles.actionsColumn}>
        <Link href="/(app)/gerente/tarefa-form" asChild>
          <Pressable style={styles.primaryAction}>
            <Text style={styles.primaryActionText}>+ Nova Tarefa</Text>
          </Pressable>
        </Link>

        <Link href="/(app)/gerente/tarefas" asChild>
          <Pressable style={styles.secondaryAction}>
            <Text style={styles.secondaryActionText}>
              Gerenciar Todas as Tarefas
            </Text>
          </Pressable>
        </Link>

        <Link href="/(app)/gerente/funcionarios" asChild>
          <Pressable style={styles.secondaryAction}>
            <Text style={styles.secondaryActionText}>
              Listar Funcionários e Atribuições
            </Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.contextBox}>
        <Text style={styles.contextTitle}>Modalidades da Sorveteria</Text>
        <Text style={styles.contextSubtitle}>
          Contexto operacional usado para orientar as tarefas conforme a demanda
          (atendimento ao cliente sempre tem prioridade):
        </Text>
        <View style={styles.modeRow}>
          {OPERATION_MODE_OPTIONS.map((mode) => (
            <View key={mode.value} style={styles.modePill}>
              <Text style={styles.modePillText}>{mode.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#F8FAFC',
    flexGrow: 1,
    gap: 16,
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  headerInfo: {
    flex: 1,
    gap: 4,
  },
  greeting: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  roleText: {
    fontSize: 13,
    color: '#64748B',
  },
  logoutButton: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutText: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: '48%',
    minWidth: 140,
    flexGrow: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionsColumn: {
    gap: 10,
  },
  primaryAction: {
    backgroundColor: '#0284C7',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryAction: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  secondaryActionText: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '600',
  },
  contextBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  contextTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  contextSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modePill: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0369A1',
  },
});
