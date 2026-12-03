import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { OPERATION_MODE_LABEL } from '@/src/constants/operations';
import type { Task } from '@/src/types';

import { StatusBadge } from './StatusBadge';

interface TaskCardProps {
  task: Task;
  showAssignee?: boolean;
  children?: ReactNode;
}

export function TaskCard({
  task,
  showAssignee = true,
  children,
}: TaskCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{task.title}</Text>
        <StatusBadge status={task.status} />
      </View>

      <Text style={styles.description}>{task.description}</Text>

      <View style={styles.metaRow}>
        <View style={styles.modeTag}>
          <Text style={styles.modeText}>
            Contexto: {OPERATION_MODE_LABEL[task.operationMode]}
          </Text>
        </View>
        {showAssignee && task.assignedToName ? (
          <Text style={styles.assignee}>
            Responsável: {task.assignedToName}
          </Text>
        ) : null}
      </View>

      {task.status === 'interrompida' ? (
        <View style={styles.interruptionBox}>
          <Text style={styles.interruptionText}>
            Interrompida para atendimento prioritário:{' '}
            {task.interruptionReason || 'Atendimento ao cliente'}
          </Text>
        </View>
      ) : null}

      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  description: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modeTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modeText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  assignee: {
    fontSize: 13,
    color: '#0369A1',
    fontWeight: '600',
  },
  interruptionBox: {
    backgroundColor: '#FFF7ED',
    borderLeftWidth: 3,
    borderLeftColor: '#EA580C',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
  },
  interruptionText: {
    fontSize: 13,
    color: '#9A3412',
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
  },
});
