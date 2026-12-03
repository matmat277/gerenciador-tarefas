import { create, isAxiosError } from 'axios';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

/**
 * Enquanto não houver backend REST em execução, os serviços usam o repositório simulado.
 * Para conectar à API real, defina EXPO_PUBLIC_USE_MOCK=false e EXPO_PUBLIC_API_URL.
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
    config.headers.Authorization = `Bearer ${currentToken}`;
  }
  return config;
});

export function setApiAuthToken(token: string | null): void {
  currentToken = token;
}

export function extractApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const serverMessage = error.response?.data?.message;
    if (typeof serverMessage === 'string' && serverMessage.trim().length > 0) {
      return serverMessage;
    }

    if (error.response?.status === 401) {
      return 'Sessão expirada ou credenciais inválidas.';
    }

    if (error.response?.status === 403) {
      return 'Você não tem permissão para realizar esta operação.';
    }

    if (error.code === 'ECONNABORTED' || !error.response) {
      return 'Não foi possível conectar ao servidor da sorveteria.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Ocorreu um erro inesperado. Tente novamente.';
}
