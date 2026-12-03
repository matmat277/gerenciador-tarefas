import { create, isAxiosError } from 'axios';

import type { PocketBaseErrorResponse } from '@/src/types';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8090';

/**
 * Enquanto não houver backend REST em execução, os serviços usam o repositório simulado.
 * Para conectar à API real do PocketBase, defina EXPO_PUBLIC_USE_MOCK=false e EXPO_PUBLIC_API_URL.
 */
export const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK !== 'false';

let currentToken: string | null = null;

export const api = create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (currentToken) {
    // PocketBase aceita o token diretamente no cabeçalho Authorization sem prefixo Bearer.
    config.headers.Authorization = currentToken;
  } else if (config.headers.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

export function setApiAuthToken(token: string | null): void {
  const normalizedToken = token?.trim() || null;
  currentToken = normalizedToken;

  if (api.defaults?.headers?.common) {
    if (normalizedToken) {
      api.defaults.headers.common.Authorization = normalizedToken;
    } else {
      delete api.defaults.headers.common.Authorization;
    }
  }
}

function formatPocketBaseFieldErrors(
  data?: PocketBaseErrorResponse['data']
): string[] {
  if (!data || typeof data !== 'object') {
    return [];
  }

  return Object.entries(data).reduce<string[]>((messages, [field, detail]) => {
    if (
      detail &&
      typeof detail.message === 'string' &&
      detail.message.trim().length > 0
    ) {
      messages.push(`${field}: ${detail.message.trim()}`);
    }
    return messages;
  }, []);
}

export function extractApiErrorMessage(error: unknown): string {
  if (isAxiosError<PocketBaseErrorResponse>(error)) {
    const responseData = error.response?.data;
    const status = error.response?.status;
    const fieldErrors = formatPocketBaseFieldErrors(responseData?.data);
    const serverMessage =
      typeof responseData?.message === 'string'
        ? responseData.message.trim()
        : '';

    if (fieldErrors.length > 0) {
      return serverMessage
        ? `${serverMessage} (${fieldErrors.join('; ')})`
        : fieldErrors.join('; ');
    }

    if (serverMessage === 'Failed to authenticate.') {
      return 'E-mail ou senha inválidos.';
    }

    if (status === 401) {
      return 'Sessão expirada ou credenciais inválidas.';
    }

    if (status === 403) {
      return 'Você não tem permissão para realizar esta operação.';
    }

    if (status === 404) {
      return 'Registro não encontrado no servidor.';
    }

    if (serverMessage.length > 0) {
      return serverMessage;
    }

    if (error.code === 'ECONNABORTED') {
      return 'Tempo de conexão esgotado ao tentar acessar o servidor.';
    }

    if (!error.response) {
      return 'Não foi possível conectar ao servidor da sorveteria.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Ocorreu um erro inesperado. Tente novamente.';
}
