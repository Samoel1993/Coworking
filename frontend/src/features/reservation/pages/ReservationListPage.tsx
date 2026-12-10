import { useMemo, useState } from 'react';

import {
  useQuery,
  useMutation,
  useQueryClient,
  useQueries,
} from '@tanstack/react-query';

import { useNavigate } from 'react-router-dom';

import {
  getApiErrorMessage,
  isApiConflict,
} from '../../../utils/apiError';

import {
  CalendarDays,
  CalendarRange,
  Clock,
  CheckCircle,
  CheckCheck,
  XCircle,
  Wallet,
  Plus,
  RefreshCw,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

import { useAuth } from '../../auth/AuthContext';

import { customerService } from '../../customer/customerService';
import { spaceService } from '../../space/spaceService';

import { reservationService } from '../reservationService';

import type {
  ReservationResponse,
  ReservationFilters as ReservationFiltersValue,
} from '../types';

import ReservationStatusBadge from '../components/ReservationStatusBadge';

import ReservationFilters, {
  DEFAULT_RESERVATION_FILTERS,
} from '../components/ReservationFilters';

import ReservationActions from '../components/ReservationActions';

import ReservationCancellationDialog from '../components/ReservationCancellationDialog';

import {
  formatCurrency,
  formatDateTime,
  formatDuration,
  RESERVATION_PRICING_LABELS,
} from '../utils/reservationUtils';

type ReservationOperation =
  | {
      type: 'confirm';
      id: string;
    }
  | {
      type: 'complete';
      id: string;
    }
  | {
      type: 'cancel';
      id: string;
      reason: string;
    };

export default function ReservationListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user } = useAuth();

  const [filters, setFilters] =
    useState<ReservationFiltersValue>({
      ...DEFAULT_RESERVATION_FILTERS,
    });

  const [reservationToCancel, setReservationToCancel] =
    useState<ReservationResponse | null>(null);

  const [operationError, setOperationError] =
    useState<string | null>(null);

  const [cancellationError, setCancellationError] =
    useState<string | null>(null);

  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);

  // Consultas principais

  const reservationsQuery = useQuery({
    queryKey: ['reservations'],
    queryFn: reservationService.findAll,
  });

  const customersQuery = useQuery({
    queryKey: ['customers'],
    queryFn: customerService.findAll,
  });

  const spacesQuery = useQuery({
    queryKey: ['spaces', false],
    queryFn: () => spaceService.findAll(false),
  });

  const reservations = reservationsQuery.data ?? [];
  const customers = customersQuery.data ?? [];
  const spaces = spacesQuery.data ?? [];

  // Consulta das unidades de cada espaço

  const unitQueries = useQueries({
    queries: spaces.map((space) => ({
      queryKey: ['space-units', space.id, false],
      queryFn: () =>
        spaceService.findUnits(space.id, false),
    })),
  });

  const spaceUnits = unitQueries.flatMap(
    (query) => query.data ?? [],
  );

  const unitsLoading = unitQueries.some(
    (query) => query.isLoading,
  );

  const unitsError = unitQueries.some(
    (query) => query.isError,
  );

  const filtersLoading =
    customersQuery.isLoading ||
    spacesQuery.isLoading ||
    unitsLoading;

  const filtersError =
    customersQuery.isError ||
    spacesQuery.isError ||
    unitsError;

  // Operações sobre reservas

  const operationMutation = useMutation({
    mutationFn: async (
      operation: ReservationOperation,
    ) => {
      switch (operation.type) {
        case 'confirm':
          return reservationService.confirm(
            operation.id,
          );

        case 'complete':
          return reservationService.complete(
            operation.id,
          );

        case 'cancel':
          return reservationService.cancel(
            operation.id,
            {
              reason: operation.reason,
            },
          );
      }
    },

    onMutate: () => {
      setOperationError(null);
      setCancellationError(null);
      setSuccessMessage(null);
    },

    onSuccess: async (updatedReservation, operation) => {
      queryClient.setQueryData(
        ['reservations', updatedReservation.id],
        updatedReservation,
      );

      await queryClient.invalidateQueries({
        queryKey: ['reservations'],
      });

      switch (operation.type) {
        case 'confirm':
          setSuccessMessage(
            'Reserva confirmada com sucesso.',
          );
          break;

        case 'complete':
          setSuccessMessage(
            'Reserva concluída com sucesso.',
          );
          break;

        case 'cancel':
          setSuccessMessage(
            'Reserva cancelada com sucesso.',
          );

          setReservationToCancel(null);
          break;
      }
    },

    onError: async (error, operation) => {
      const message = getApiErrorMessage(
        error,
        'Não foi possível realizar a operação.',
      );

      if (operation.type === 'cancel') {
        setCancellationError(message);
      } else {
        setOperationError(message);
      }

      if (isApiConflict(error)) {
        await queryClient.invalidateQueries({
          queryKey: ['reservations'],
        });
      }
    },
  });

  // Indicadores gerais

  const indicators = useMemo(() => {
    return {
      total: reservations.length,

      pending: reservations.filter(
        (reservation) =>
          reservation.status === 'PENDING',
      ).length,

      confirmed: reservations.filter(
        (reservation) =>
          reservation.status === 'CONFIRMED',
      ).length,

      completed: reservations.filter(
        (reservation) =>
          reservation.status === 'COMPLETED',
      ).length,

      cancelled: reservations.filter(
        (reservation) =>
          reservation.status === 'CANCELLED',
      ).length,

      totalAmount:
        reservations
          .filter(
            (reservation) =>
              reservation.status !== 'CANCELLED',
          )
          .reduce(
            (total, reservation) =>
              total +
              Math.round(reservation.totalAmount * 100),
            0,
          ) / 100,
    };
  }, [reservations]);

  // Filtragem das reservas

  const invalidPeriod = Boolean(
    filters.startAt &&
    filters.endAt &&
    filters.endAt < filters.startAt,
  );

  const filteredReservations = useMemo(() => {
    if (invalidPeriod) {
      return [];
    }

    const search = filters.search
      .trim()
      .toLocaleLowerCase('pt-BR');

    const startLimit = filters.startAt
      ? new Date(
          `${filters.startAt}T00:00:00`,
        ).getTime()
      : null;

    let endLimit: number | null = null;

    if (filters.endAt) {
      const endDate = new Date(
        `${filters.endAt}T00:00:00`,
      );

      endDate.setDate(endDate.getDate() + 1);

      endLimit = endDate.getTime();
    }

    return reservations
      .filter((reservation) => {
        const matchesSearch =
          !search ||
          [
            reservation.customerName,
            reservation.spaceName,
            reservation.spaceUnitName,
            reservation.id,
          ].some((value) =>
            value
              .toLocaleLowerCase('pt-BR')
              .includes(search),
          );

        const matchesStatus =
          filters.status === 'ALL' ||
          reservation.status === filters.status;

        const matchesCustomer =
          !filters.customerId ||
          reservation.customerId === filters.customerId;

        const matchesSpace =
          !filters.spaceId ||
          reservation.spaceId === filters.spaceId;

        const matchesUnit =
          !filters.spaceUnitId ||
          reservation.spaceUnitId ===
            filters.spaceUnitId;

        const reservationStart = new Date(
          reservation.startAt,
        ).getTime();

        const reservationEnd = new Date(
          reservation.endAt,
        ).getTime();

        const matchesStart =
          startLimit === null ||
          reservationEnd > startLimit;

        const matchesEnd =
          endLimit === null ||
          reservationStart < endLimit;

        return (
          matchesSearch &&
          matchesStatus &&
          matchesCustomer &&
          matchesSpace &&
          matchesUnit &&
          matchesStart &&
          matchesEnd
        );
      })
      .sort(
        (first, second) =>
          new Date(first.startAt).getTime() -
          new Date(second.startAt).getTime(),
      );
  }, [reservations, filters, invalidPeriod]);

  // Manipuladores das operações

  function handleConfirm(reservation: ReservationResponse) {
    if (!user || operationMutation.isPending ||
        reservationsQuery.isFetching ||
        reservation.status !== 'PENDING') {
      return;
    }

    if (!window.confirm(
      `Deseja confirmar a reserva de ${reservation.customerName}?`,
    )) {
      return;
    }

    operationMutation.mutate({ type: 'confirm', id: reservation.id });
  }

  function handleComplete(reservation: ReservationResponse) {
    if (!user || operationMutation.isPending ||
        reservationsQuery.isFetching ||
        reservation.status !== 'CONFIRMED' ||
        !(new Date(reservation.endAt).getTime() <= Date.now())) {
      return;
    }

    if (!window.confirm(
      `Deseja concluir a reserva de ${reservation.customerName}?`,
    )) {
      return;
    }

    operationMutation.mutate({ type: 'complete', id: reservation.id });
  }

  function handleCancel(reservation: ReservationResponse) {
    const canCancel = user?.role === 'ADMIN' || user?.role === 'MANAGER';

    if (!canCancel || operationMutation.isPending ||
        reservationsQuery.isFetching ||
        (reservation.status !== 'PENDING' && reservation.status !== 'CONFIRMED')) {
      return;
    }

    setCancellationError(null);
    setOperationError(null);
    setSuccessMessage(null);
    setReservationToCancel(reservation);
  }

  function handleCancellationConfirm(reason: string) {
    const normalizedReason = reason.trim();
    const canCancel = user?.role === 'ADMIN' || user?.role === 'MANAGER';

    if (!reservationToCancel || !canCancel || operationMutation.isPending ||
        reservationsQuery.isFetching || !normalizedReason ||
        normalizedReason.length > 1000) {
      return;
    }

    const currentReservation = reservations.find(
      (reservation) => reservation.id === reservationToCancel.id,
    );

    if (reservationsQuery.isError || !currentReservation ||
        (currentReservation.status !== 'PENDING' &&
         currentReservation.status !== 'CONFIRMED')) {
      setCancellationError(
        'Não foi possível confirmar que a reserva está disponível para cancelamento.',
      );
      return;
    }

    operationMutation.mutate({
      type: 'cancel',
      id: currentReservation.id,
      reason: normalizedReason,
    });
  }

  async function handleRefresh() {
    setOperationError(null);
    setSuccessMessage(null);

    await Promise.all([
      reservationsQuery.refetch(),
      customersQuery.refetch(),
      spacesQuery.refetch(),
      ...unitQueries.map(
        (query) => query.refetch(),
      ),
    ]);
  }

  // Configuração dos indicadores

  const indicatorCards = [
    {
      label: 'Total de reservas',
      value: indicators.total,
      icon: CalendarDays,
      color: 'text-slate-300',
      background: 'bg-slate-500/10',
    },
    {
      label: 'Pendentes',
      value: indicators.pending,
      icon: Clock,
      color: 'text-amber-400',
      background: 'bg-amber-500/10',
    },
    {
      label: 'Confirmadas',
      value: indicators.confirmed,
      icon: CheckCircle,
      color: 'text-cyan-400',
      background: 'bg-cyan-500/10',
    },
    {
      label: 'Concluídas',
      value: indicators.completed,
      icon: CheckCheck,
      color: 'text-emerald-400',
      background: 'bg-emerald-500/10',
    },
    {
      label: 'Canceladas',
      value: indicators.cancelled,
      icon: XCircle,
      color: 'text-red-400',
      background: 'bg-red-500/10',
    },
    {
      label: 'Valor não cancelado',
      value: formatCurrency(indicators.totalAmount),
      icon: Wallet,
      color: 'text-emerald-400',
      background: 'bg-emerald-500/10',
    },
  ];

  const isRefreshing =
    reservationsQuery.isFetching ||
    customersQuery.isFetching ||
    spacesQuery.isFetching ||
    unitQueries.some((query) => query.isFetching);

  return (
    <div className="space-y-6">

      {/* Cabeçalho */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-4
        "
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            Reservas
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Gerencie as reservas dos espaços e unidades.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <button
            type="button"
            onClick={() =>
              navigate('/reservations/calendar')
            }
            disabled={operationMutation.isPending}
            className="
              inline-flex items-center gap-2
              rounded-lg border border-slate-700
              px-4 py-2.5 text-sm font-medium
              text-slate-300 hover:bg-slate-800
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <CalendarRange size={18} />

            Calendário
          </button>

          <button
            type="button"
            onClick={() =>
              navigate('/reservations/new')
            }
            disabled={operationMutation.isPending}
            className="
              inline-flex items-center gap-2
              rounded-lg bg-cyan-600
              px-4 py-2.5 text-sm font-medium
              text-white hover:bg-cyan-700
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <Plus size={18} />

            Nova reserva
          </button>

        </div>
      </div>

      {/* Indicadores */}

      <div
        className="
          grid grid-cols-1 gap-4
          sm:grid-cols-2 xl:grid-cols-3
          2xl:grid-cols-6
        "
      >
        {indicatorCards.map((indicator) => {
          const Icon = indicator.icon;

          return (
            <div
              key={indicator.label}
              className="
                min-w-0 rounded-xl border
                border-slate-800 bg-slate-900 p-4
              "
            >
              <div
                className="
                  flex items-center
                  justify-between gap-2
                "
              >
                <p className="text-sm text-slate-400">
                  {indicator.label}
                </p>

                <div
                  className={`
                    flex h-9 w-9 shrink-0
                    items-center justify-center
                    rounded-lg
                    ${indicator.background}
                    ${indicator.color}
                  `}
                >
                  <Icon size={18} />
                </div>
              </div>

              <p
                className={`
                  mt-3 break-words text-xl font-bold
                  ${indicator.color}
                `}
              >
                {reservationsQuery.isLoading ||
                reservationsQuery.isError
                  ? '...'
                  : indicator.value}
              </p>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        Os indicadores consideram todas as reservas.
        O valor não cancelado não representa
        receita recebida.
      </p>

      {/* Filtros */}

      <ReservationFilters
        filters={filters}
        customers={customers.map((customer) => ({
          id: customer.id,
          name: customer.fullName,
        }))}
        spaces={spaces.map((space) => ({
          id: space.id,
          name: space.name,
        }))}
        spaceUnits={spaceUnits.map((unit) => ({
          id: unit.id,
          name: unit.name,
          spaceId: unit.spaceId,
        }))}
        onChange={setFilters}
      />

      {filtersLoading && (
        <p className="text-sm text-slate-400">
          Carregando opções dos filtros...
        </p>
      )}

      {filtersError && (
        <div
          role="alert"
          className="
            rounded-lg border border-amber-500/20
            bg-amber-500/10 p-3
            text-sm text-amber-300
          "
        >
          Algumas opções dos filtros não puderam
          ser carregadas. Utilize o botão Atualizar
          para tentar novamente.
        </div>
      )}

      {/* Mensagens */}

      {successMessage && (
        <div
          role="status"
          className="
            flex items-center gap-2 rounded-lg
            border border-emerald-500/20
            bg-emerald-500/10 p-3
            text-sm text-emerald-300
          "
        >
          <CheckCircle size={18} />

          {successMessage}
        </div>
      )}

      {operationError && (
        <div
          role="alert"
          className="
            flex items-center gap-2 rounded-lg
            border border-red-500/20
            bg-red-500/10 p-3
            text-sm text-red-300
          "
        >
          <AlertTriangle size={18} />

          {operationError}
        </div>
      )}

      {/* Tabela */}

      <section
        className="
          overflow-hidden rounded-xl
          border border-slate-800 bg-slate-900
        "
      >
        <div
          className="
            flex flex-wrap items-center
            justify-between gap-3
            border-b border-slate-800 p-5
          "
        >
          <div>
            <h2 className="font-semibold text-slate-100">
              Reservas cadastradas
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              {filteredReservations.length} de{' '}
              {reservations.length} reservas
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={
              isRefreshing ||
              operationMutation.isPending
            }
            className="
              inline-flex items-center gap-2
              rounded-lg border border-slate-700
              px-3 py-2 text-sm text-slate-300
              hover:bg-slate-800
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            <RefreshCw
              size={16}
              className={
                isRefreshing ? 'animate-spin' : ''
              }
            />

            Atualizar
          </button>
        </div>

        {reservationsQuery.isLoading ? (
          <div
            className="
              flex items-center justify-center
              gap-3 p-12 text-slate-400
            "
          >
            <Loader2
              size={22}
              className="animate-spin text-cyan-400"
            />

            Carregando reservas...
          </div>
        ) : reservationsQuery.isError ? (
          <div className="p-10 text-center">
            <AlertTriangle
              size={36}
              className="mx-auto mb-3 text-red-400"
            />

            <p className="text-red-300">
              {getApiErrorMessage(
                reservationsQuery.error,
                'Não foi possível carregar as reservas.',
              )}
            </p>

            <button
              type="button"
              onClick={() =>
                void reservationsQuery.refetch()
              }
              className="
                mt-4 rounded-lg border
                border-slate-700 px-4 py-2
                text-sm text-slate-300
                hover:bg-slate-800
              "
            >
              Tentar novamente
            </button>
          </div>
        ) : invalidPeriod ? (
          <div className="p-10 text-center text-red-400">
            Corrija o período informado nos filtros.
          </div>
        ) : filteredReservations.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarDays
              size={40}
              className="mx-auto mb-3 text-slate-500"
            />

            <p className="font-medium text-slate-300">
              Nenhuma reserva encontrada
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Altere os filtros ou cadastre
              uma nova reserva.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead
                className="
                  border-b border-slate-800
                  bg-slate-950/50 text-slate-400
                "
              >
                <tr>
                  <th className="px-5 py-3 font-medium">
                    Cliente
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Espaço / Unidade
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Período
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Status
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Valor
                  </th>

                  <th className="px-5 py-3 font-medium">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredReservations.map(
                  (reservation) => (
                    <tr
                      key={reservation.id}
                      className="
                        transition-colors
                        hover:bg-slate-800/30
                      "
                    >
                      <td className="px-5 py-4">
                        <p
                          className="
                            font-medium text-slate-200
                          "
                        >
                          {reservation.customerName}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-slate-200">
                          {reservation.spaceName}
                        </p>

                        <p
                          className="
                            mt-1 text-xs text-slate-400
                          "
                        >
                          {reservation.spaceUnitName}
                        </p>
                      </td>

                      <td
                        className="
                          whitespace-nowrap px-5 py-4
                        "
                      >
                        <p className="text-slate-200">
                          {formatDateTime(
                            reservation.startAt,
                          )}
                        </p>

                        <p className="mt-1 text-slate-400">
                          até{' '}
                          {formatDateTime(
                            reservation.endAt,
                          )}
                        </p>

                        <p
                          className="
                            mt-1 text-xs text-slate-500
                          "
                        >
                          {formatDuration(
                            reservation.startAt,
                            reservation.endAt,
                          )}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <ReservationStatusBadge
                          status={reservation.status}
                        />
                      </td>

                      <td
                        className="
                          whitespace-nowrap px-5 py-4
                        "
                      >
                        <p
                          className="
                            font-semibold text-slate-100
                          "
                        >
                          {formatCurrency(
                            reservation.totalAmount,
                          )}
                        </p>

                        <p
                          className="
                            mt-1 text-xs text-slate-400
                          "
                        >
                          {
                            RESERVATION_PRICING_LABELS[
                              reservation.pricingType
                            ]
                          }
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {user && (
                          <ReservationActions
                            reservation={reservation}
                            userRole={user.role}
                            compact
                            isLoading={
                              operationMutation.isPending ||
                              reservationsQuery.isFetching
                            }
                            onView={(item) =>
                              navigate(
                                `/reservations/${item.id}`,
                              )
                            }
                            onEdit={(item) =>
                              navigate(
                                `/reservations/${item.id}/edit`,
                              )
                            }
                            onConfirm={handleConfirm}
                            onComplete={handleComplete}
                            onCancel={handleCancel}
                          />
                        )}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>

            </table>
          </div>
        )}
      </section>

      {/* Modal de cancelamento */}

      {reservationToCancel && (
        <ReservationCancellationDialog
          key={reservationToCancel.id}
          reservation={reservationToCancel}
          isOpen={true}
          isLoading={operationMutation.isPending || reservationsQuery.isFetching}
          error={cancellationError}
          onClose={() => {
            if (operationMutation.isPending || reservationsQuery.isFetching) {
              return;
            }
            setReservationToCancel(null);
            setCancellationError(null);
          }}
          onConfirm={handleCancellationConfirm}
        />
      )}

    </div>
  );
}