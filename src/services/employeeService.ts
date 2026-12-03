import type {
  PocketBaseListResponse,
  PocketBaseUserRecord,
  User,
} from '@/src/types';
import { assertCanViewEmployees } from '@/src/utils/permissions';

import { api, extractApiErrorMessage, USE_MOCK_API } from './api';
import { mockRepository } from './mockRepository';

const USERS_RECORDS_ENDPOINT = '/api/collections/users/records';
const DEFAULT_PER_PAGE = 100;

function mapPocketBaseEmployee(record: PocketBaseUserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role === 'gerente' ? 'gerente' : 'funcionario',
  };
}

export const employeeService = {
  async getAll(actor: User): Promise<User[]> {
    assertCanViewEmployees(actor);

    if (USE_MOCK_API) {
      return mockRepository.listEmployees(actor);
    }

    try {
      const records: PocketBaseUserRecord[] = [];
      let page = 1;
      let totalPages = 1;

      do {
        const { data } = await api.get<
          PocketBaseListResponse<PocketBaseUserRecord>
        >(USERS_RECORDS_ENDPOINT, {
          params: {
            page,
            perPage: DEFAULT_PER_PAGE,
            filter: 'role="funcionaria"',
            sort: 'name',
          },
        });

        records.push(...data.items);
        totalPages = data.totalPages;
        page += 1;
      } while (page <= totalPages);

      return records.map(mapPocketBaseEmployee);
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },
};
