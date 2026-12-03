import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ErrorBanner, LoadingView } from '@/src/components/StateFeedback';
import {
  OPERATION_MODE_OPTIONS,
  TASK_STATUS_OPTIONS,
} from '@/src/constants/operations';
import { useAuth } from '@/src/contexts/AuthContext';
import { employeeService } from '@/src/services/employeeService';
import { taskService } from '@/src/services/taskService';
import type { OperationMode, TaskStatus, User } from '@/src/types';

export default function TarefaFormScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ id?: string }>();
  const taskId = typeof params.id === 'string' ? params.id : undefined;
  const isEditing = Boolean(taskId);

  const [employees, setEmployees] = useState<User[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [operationMode, setOperationMode] =
    useState<OperationMode>('atendimento_normal');
  const [assignedToId, setAssignedToId] = useState('');
  const [status, setStatus] = useState<TaskStatus>('pendente');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let isMounted = true;

    async function loadFormData() {
      try {
        const employeesList = await employeeService.getAll(user!);
        if (!isMounted) return;
        setEmployees(employeesList);

        if (taskId) {
          const existingTask = await taskService.getById(user!, taskId);
          if (!isMounted) return;
          setTitle(existingTask.title);
          setDescription(existingTask.description);
          setOperationMode(existingTask.operationMode);
          setAssignedToId(existingTask.assignedToId);
          setStatus(existingTask.status);
        } else if (employeesList.length > 0) {
          setAssignedToId((prev) => prev || employeesList[0].id);
        }
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os dados da tarefa.'
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadFormData();

    return () => {
      isMounted = false;
    };
  }, [user, taskId]);

  async function handleSubmit() {
    if (!user) return;
    setError(null);

    if (!title.trim()) {
      setError('Informe o título da tarefa.');
      return;
    }

    if (!description.trim()) {
      setError('Informe a descrição da tarefa.');
      return;
    }

    if (!assignedToId) {
      setError('Selecione um funcionário responsável.');
      return;
    }

    setSaving(true);
    try {
      if (isEditing && taskId) {
        await taskService.update(user, taskId, {
          title,
          description,
          operationMode,
          assignedToId,
          status,
        });
      } else {
        await taskService.create(user, {
          title,
          description,
          operationMode,
          assignedToId,
        });
      }

      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(app)/gerente/tarefas');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao salvar a tarefa.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingView message="Preparando formulário..." />;
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>
        {isEditing ? 'Editar e Atribuir Tarefa' : 'Nova Tarefa Operacional'}
      </Text>

      {error ? <ErrorBanner message={error} /> : null}

      <View style={styles.field}>
        <Text style={styles.label}>Título</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Ex.: Limpeza de freezers"
          placeholderTextColor="#94A3B8"
          editable={!saving}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Descrição</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Descreva o que deve ser feito..."
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={3}
          editable={!saving}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Modalidade (contexto operacional)</Text>
        <View style={styles.optionsWrap}>
          {OPERATION_MODE_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              style={[
                styles.optionChip,
                operationMode === option.value && styles.optionChipActive,
              ]}
              onPress={() => setOperationMode(option.value)}>
              <Text
                style={[
                  styles.optionText,
                  operationMode === option.value && styles.optionTextActive,
                ]}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Atribuir para funcionário</Text>
        {employees.length === 0 ? (
          <Text style={styles.emptyEmployeesText}>
            Nenhuma funcionária cadastrada no sistema.
          </Text>
        ) : (
          <View style={styles.optionsWrap}>
            {employees.map((employee) => (
              <Pressable
                key={employee.id}
                style={[
                  styles.optionChip,
                  assignedToId === employee.id && styles.optionChipActive,
                ]}
                onPress={() => setAssignedToId(employee.id)}>
                <Text
                  style={[
                    styles.optionText,
                    assignedToId === employee.id && styles.optionTextActive,
                  ]}>
                  {employee.name}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {isEditing ? (
        <View style={styles.field}>
          <Text style={styles.label}>Estado atual</Text>
          <View style={styles.optionsWrap}>
            {TASK_STATUS_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={[
                  styles.optionChip,
                  status === option.value && styles.optionChipActive,
                ]}
                onPress={() => setStatus(option.value)}>
                <Text
                  style={[
                    styles.optionText,
                    status === option.value && styles.optionTextActive,
                  ]}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <Pressable
        style={[styles.saveButton, saving && styles.disabled]}
        onPress={handleSubmit}
        disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.saveButtonText}>
            {isEditing ? 'Salvar Alterações' : 'Criar Tarefa'}
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#F8FAFC',
    flexGrow: 1,
    gap: 14,
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0F172A',
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionChipActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  optionTextActive: {
    color: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#0284C7',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.7,
  },
  emptyEmployeesText: {
    fontSize: 13,
    color: '#991B1B',
  },
});
