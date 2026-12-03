import type { User } from '@/src/types';
import { assertCanViewEmployees } from '@/src/utils/permissions';

import { api, extractApiErrorMessage, USE_MOCK_API } from './api';
import { mockRepository } from './mockRepository';

export const employeeService = {
  async getAll(actor: User): Promise<User[]> {
    assertCanViewEmployees(actor);

    if (USE_MOCK_API) {
      return mockRepository.listEmployees(actor);
    }

    try {
      const { data } = await api.get<User[]>('/employees');
      return data;
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },
};
