
import { isAxiosError } from 'axios';

interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Ocorreu um erro inesperado.',
): string {
  if (!isAxiosError<ApiErrorResponse>(error)) {
    return fallback;
  }

  // Falha de conexão ou timeout

  if (!error.response) {
    if (
      error.code === 'ECONNABORTED' ||
      error.code === 'ETIMEDOUT'
    ) {
      return (
        'O servidor demorou para responder. ' +
        'Tente novamente.'
      );
    }

    return (
      'Não foi possível conectar ao servidor. ' +
      'Verifique sua conexão e tente novamente.'
    );
  }

  const status = error.response.status;

  const backendMessage =
    typeof error.response.data?.message === 'string'
      ? error.response.data.message.trim()
      : '';

  switch (status) {
    case 400:
      return (
        backendMessage ||
        'Os dados informados são inválidos.'
      );

    case 401:
      return (
        'Sua sessão expirou ou é inválida. ' +
        'Entre novamente no sistema.'
      );

    case 403:
      return (
        'Você não possui permissão para ' +
        'realizar esta operação.'
      );

    case 404:
      return (
        backendMessage ||
        'O registro solicitado não foi encontrado.'
      );

    case 409:
      return (
        backendMessage ||
        'A operação gerou um conflito com os dados existentes.'
      );

    case 422:
      return (
        backendMessage ||
        'Não foi possível processar os dados informados.'
      );

    case 429:
      return (
        'Muitas solicitações foram realizadas. ' +
        'Aguarde alguns instantes e tente novamente.'
      );

    default:
      if (status >= 500) {
        return (
          'O servidor apresentou um erro interno. ' +
          'Tente novamente mais tarde.'
        );
      }

      return backendMessage || fallback;
  }
}

export function getApiErrorStatus(
  error: unknown,
): number | undefined {
  if (!isAxiosError(error)) {
    return undefined;
  }

  return error.response?.status;
}

export function isApiConflict(
  error: unknown,
): boolean {
  return getApiErrorStatus(error) === 409;
}

export function isApiNotFound(
  error: unknown,
): boolean {
  return getApiErrorStatus(error) === 404;
}

export function isApiForbidden(
  error: unknown,
): boolean {
  return getApiErrorStatus(error) === 403;
}
