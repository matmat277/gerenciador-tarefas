import { StyleSheet, Text, View } from 'react-native';

import {
  TASK_STATUS_COLORS,
  TASK_STATUS_LABEL,
} from '@/src/constants/operations';
import type { TaskStatus } from '@/src/types';

interface StatusBadgeProps {
  status: TaskStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const palette = TASK_STATUS_COLORS[status];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.background, borderColor: palette.border },
      ]}>
      <Text style={[styles.label, { color: palette.text }]}>
        {TASK_STATUS_LABEL[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
