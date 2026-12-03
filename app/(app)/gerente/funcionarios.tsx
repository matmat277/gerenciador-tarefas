import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import {
  EmptyListView,
  ErrorBanner,
  LoadingView,
} from '@/src/components/StateFeedback';
import { useAuth } from '@/src/contexts/AuthContext';
import { employeeService } from '@/src/services/employeeService';
import { taskService } from '@/src/services/taskService';
import type { Task, User } from '@/src/types';

export default function GerenteFuncionariosScreen() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const [employeesList, tasksList] = await Promise.all([
        employeeService.getAll(user),
        taskService.getAll(user),
      ]);
      setEmployees(employeesList);
      setTasks(tasksList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar a lista de funcionários.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (loading && employees.length === 0) {
    return <LoadingView message="Carregando funcionários..." />;
  }

  return (
    <View style={styles.screen}>
      {error ? <ErrorBanner message={error} onRetry={loadData} /> : null}

      <FlatList
        data={employees}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={loadData}
        ListEmptyComponent={
          <EmptyListView
            title="Nenhum funcionário cadastrado"
            subtitle="Quando houver funcionários cadastrados na API, eles aparecerão aqui."
          />
        }
        renderItem={({ item }) => {
          const employeeTasks = tasks.filter(
            (task) => task.assignedToId === item.id
          );
          const pendingCount = employeeTasks.filter(
            (t) => t.status === 'pendente'
          ).length;
          const activeCount = employeeTasks.filter(
            (t) => t.status === 'em_andamento'
          ).length;
          const interruptedCount = employeeTasks.filter(
            (t) => t.status === 'interrompida'
          ).length;

          return (
            <View style={styles.card}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.email}>{item.email}</Text>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryBadge}>
                  Total: {employeeTasks.length}
                </Text>
                <Text style={styles.summaryBadge}>
                  Pendentes: {pendingCount}
                </Text>
                <Text style={styles.summaryBadge}>
                  Em andamento: {activeCount}
                </Text>
                <Text style={styles.summaryBadge}>
                  Interrompidas: {interruptedCount}
                </Text>
              </View>
            </View>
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
  listContent: {
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    gap: 6,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  email: {
    fontSize: 13,
    color: '#64748B',
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  summaryBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
});
