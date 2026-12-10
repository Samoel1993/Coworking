
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getApiErrorMessage } from '../../../utils/apiError';

import { reservationService } from '../reservationService';

import type {
  AvailabilityRequest,
} from '../types';

interface UseReservationAvailabilityParams {
  spaceUnitId: string;
  startAt: string;
  endAt: string;
  reservationId?: string;
  enabled?: boolean;
}

const DEBOUNCE_DELAY = 500;

export function useReservationAvailability({
  spaceUnitId,
  startAt,
  endAt,
  reservationId,
  enabled = true,
}: UseReservationAvailabilityParams) {
  const startTime = new Date(startAt).getTime();
  const endTime = new Date(endAt).getTime();

  // Validação do período

  const validPeriod =
    Number.isFinite(startTime) &&
    Number.isFinite(endTime) &&
    startTime >= Date.now() &&
    endTime > startTime;

  const canCheck =
    enabled &&
    Boolean(spaceUnitId.trim()) &&
    validPeriod;

  // Identificação dos dados da consulta

  const requestKey = canCheck
    ? JSON.stringify({
        spaceUnitId,
        startAt: new Date(startTime).toISOString(),
        endAt: new Date(endTime).toISOString(),
        reservationId: reservationId ?? null,
      })
    : null;

  const [
    debouncedRequestKey,
    setDebouncedRequestKey,
  ] = useState<string | null>(null);

  // Aguarda a estabilização dos campos

  useEffect(() => {
    setDebouncedRequestKey(null);

    if (!requestKey) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setDebouncedRequestKey(requestKey);
    }, DEBOUNCE_DELAY);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [requestKey]);

  // Verifica se a consulta corresponde
  // aos valores atuais do formulário

  const isCurrentRequest =
    requestKey !== null &&
    requestKey === debouncedRequestKey;

  const isDebouncing =
    canCheck && !isCurrentRequest;

  // Consulta de disponibilidade

  const availabilityQuery = useQuery({
    queryKey: [
      'reservations',
      'availability',
      debouncedRequestKey,
    ],

    queryFn: async () => {
      if (!debouncedRequestKey) {
        throw new Error(
          'Dados da consulta não informados.',
        );
      }

      const request = JSON.parse(
        debouncedRequestKey,
      ) as AvailabilityRequest;

      const response =
        await reservationService.checkAvailability(
          request,
        );

      // Valida a correspondência da resposta
      // com os dados enviados ao backend

      const matchesRequest =
        response.spaceUnitId === request.spaceUnitId &&
        new Date(response.startAt).getTime() ===
          new Date(request.startAt).getTime() &&
        new Date(response.endAt).getTime() ===
          new Date(request.endAt).getTime();

      if (!matchesRequest) {
        throw new Error(
          'A resposta não corresponde ao período consultado.',
        );
      }

      return response;
    },

    enabled: canCheck && isCurrentRequest,

    staleTime: 0,

    gcTime: 0,

    retry: false,

    refetchOnMount: 'always',

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    networkMode: 'online',
  });

  // Identifica consultas pausadas

  const isPaused =
    canCheck &&
    isCurrentRequest &&
    availabilityQuery.fetchStatus === 'paused';

  // Descarta resultados de consultas anteriores
  // ou que estejam sendo atualizados

  const availability =
    canCheck &&
    isCurrentRequest &&
    availabilityQuery.isSuccess &&
    availabilityQuery.fetchStatus === 'idle'
      ? availabilityQuery.data
      : null;

  // Controle de carregamento

  const isLoading =
    canCheck &&
    (
      isDebouncing ||
      (
        isCurrentRequest &&
        availabilityQuery.isFetching
      )
    );

  // Tratamento padronizado dos erros

  let error: string | null = null;

  if (canCheck && isCurrentRequest) {
    if (isPaused) {
      error =
        'A consulta está aguardando conexão com o servidor.';
    } else if (
      availabilityQuery.isError &&
      !availabilityQuery.isFetching
    ) {
      error = getApiErrorMessage(
        availabilityQuery.error,
        'Não foi possível validar a disponibilidade.',
      );
    }
  }

  // Disponibilidade válida para utilização

  const isAvailable =
    availability?.available === true &&
    !isLoading &&
    !isPaused &&
    !error;

  // Nova tentativa de consulta

  function retry() {
    if (
      !canCheck ||
      !isCurrentRequest ||
      availabilityQuery.fetchStatus !== 'idle'
    ) {
      return;
    }

    void availabilityQuery.refetch();
  }

  return {
    availability,
    isLoading,
    isAvailable,
    isDebouncing,
    isPaused,
    canCheck,
    error,
    retry,
  };
}
