import { useMemo, useState } from 'react';

import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getApiErrorMessage } from '../../../utils/apiError';

import FullCalendar from '@fullcalendar/react';

import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

import ptBrLocale from '@fullcalendar/core/locales/pt-br';

import type {
  DatesSetArg,
  DateSelectArg,
  EventClickArg,
  EventInput,
  EventContentArg,
} from '@fullcalendar/core';

import {
  ArrowLeft,
  Plus,
  RefreshCw,
  CalendarDays,
  AlertTriangle,
  Loader2,
  Filter,
} from 'lucide-react';

import { spaceService } from '../../space/spaceService';
import { reservationService } from '../reservationService';

import type {
  ReservationResponse,
  ReservationStatus,
} from '../types';

import {
  RESERVATION_STATUS_LABELS,
  formatDateTime,
  formatCurrency,
} from '../utils/reservationUtils';

interface CalendarPeriod {
  startAt: string;
  endAt: string;
}

interface CalendarFilters {
  spaceId: string;
  spaceUnitId: string;
  status: ReservationStatus | 'ALL';
  showCancelled: boolean;
}

const DEFAULT_FILTERS: CalendarFilters = {
  spaceId: '',
  spaceUnitId: '',
  status: 'ALL',
  showCancelled: false,
};

const STATUS_COLORS: Record<
  ReservationStatus,
  {
    background: string;
    border: string;
    text: string;
  }
> = {
  PENDING: {
    background: '#92400e',
    border: '#f59e0b',
    text: '#fef3c7',
  },

  CONFIRMED: {
    background: '#155e75',
    border: '#06b6d4',
    text: '#cffafe',
  },

  COMPLETED: {
    background: '#065f46',
    border: '#10b981',
    text: '#d1fae5',
  },

  CANCELLED: {
    background: '#7f1d1d',
    border: '#ef4444',
    text: '#fee2e2',
  },
};

const FIELD_CLASS = `
  w-full rounded-lg border border-slate-700
  bg-slate-950 px-3 py-2.5 text-sm
  text-slate-200 outline-none
  focus:border-cyan-500
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

const BUTTON_CLASS = `
  inline-flex items-center justify-center
  gap-2 rounded-lg border border-slate-700
  px-4 py-2.5 text-sm font-medium
  text-slate-300 hover:bg-slate-800
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

function toCalendarEvent(
  reservation: ReservationResponse,
): EventInput {
  const colors = STATUS_COLORS[reservation.status];

  return {
    id: reservation.id,

    title: reservation.customerName,

    start: reservation.startAt,

    end: reservation.endAt,

    allDay: false,

    backgroundColor: colors.background,

    borderColor: colors.border,

    textColor: colors.text,

    editable: false,

    classNames:
      reservation.status === 'CANCELLED'
        ? ['reservation-event-cancelled']
        : [],

    extendedProps: {
      reservation,
    },
  };
}

function renderEventContent(
  eventInfo: EventContentArg,
) {
  const reservation =
    eventInfo.event.extendedProps
      .reservation as ReservationResponse;

  const tooltip = [
    reservation.customerName,
    `${reservation.spaceName} / ${reservation.spaceUnitName}`,
    RESERVATION_STATUS_LABELS[reservation.status],
    `Início: ${formatDateTime(reservation.startAt)}`,
    `Término: ${formatDateTime(reservation.endAt)}`,
    `Valor: ${formatCurrency(reservation.totalAmount)}`,
  ].join('\n');

  return (
    <div
      title={tooltip}
      className="min-w-0 overflow-hidden px-1 py-0.5"
    >
      <div className="truncate text-xs font-semibold">
        {eventInfo.timeText &&
          `${eventInfo.timeText} `}

        {reservation.customerName}
      </div>

      <div className="truncate text-[11px] opacity-90">
        {reservation.spaceUnitName}
      </div>
    </div>
  );
}

export default function ReservationCalendarPage() {
  const navigate = useNavigate();

  const [period, setPeriod] =
    useState<CalendarPeriod | null>(null);

  const [filters, setFilters] =
    useState<CalendarFilters>({
      ...DEFAULT_FILTERS,
    });

  const [selectionError, setSelectionError] =
    useState<string | null>(null);

  // Consulta dos espaços

  const spacesQuery = useQuery({
    queryKey: ['spaces', false],

    queryFn: () =>
      spaceService.findAll(false),
  });

  // Consulta das unidades

  const unitsQuery = useQuery({
    queryKey: [
      'space-units',
      filters.spaceId,
      false,
    ],

    queryFn: () =>
      spaceService.findUnits(
        filters.spaceId,
        false,
      ),

    enabled: Boolean(filters.spaceId),
  });

  // Consulta das reservas do período exibido

  const reservationsQuery = useQuery({
    queryKey: [
      'reservations',
      'calendar',
      period?.startAt,
      period?.endAt,
    ],

    queryFn: () =>
      reservationService.findByPeriod(
        period!.startAt,
        period!.endAt,
      ),

    enabled: period !== null,
  });

  const spaces = spacesQuery.data ?? [];

  const units = unitsQuery.data ?? [];

  const reservations =
    reservationsQuery.data ?? [];

  const canSelectPeriod =
    period !== null &&
    reservationsQuery.isSuccess &&
    !reservationsQuery.isFetching &&
    !reservationsQuery.isPaused;

  // Filtragem dos eventos

  const filteredReservations = useMemo(() => {
    return reservations.filter(
      (reservation) => {
        const matchesSpace =
          !filters.spaceId ||
          reservation.spaceId === filters.spaceId;

        const matchesUnit =
          !filters.spaceUnitId ||
          reservation.spaceUnitId ===
            filters.spaceUnitId;

        const matchesStatus =
          filters.status === 'ALL' ||
          reservation.status === filters.status;

        const matchesCancelled =
          filters.showCancelled ||
          filters.status === 'CANCELLED' ||
          reservation.status !== 'CANCELLED';

        return (
          matchesSpace &&
          matchesUnit &&
          matchesStatus &&
          matchesCancelled
        );
      },
    );
  }, [reservations, filters]);

  // Conversão das reservas em eventos

  const events = useMemo(
    () =>
      filteredReservations.map(
        toCalendarEvent,
      ),
    [filteredReservations],
  );

  // Alteração do período exibido

  function handleDatesSet(
    dateInfo: DatesSetArg,
  ) {
    const nextPeriod = {
      startAt: dateInfo.start.toISOString(),
      endAt: dateInfo.end.toISOString(),
    };

    setPeriod((current) => {
      if (
        current?.startAt === nextPeriod.startAt &&
        current?.endAt === nextPeriod.endAt
      ) {
        return current;
      }

      return nextPeriod;
    });

    setSelectionError(null);
  }

  // Alteração do espaço selecionado

  function handleSpaceChange(
    spaceId: string,
  ) {
    setFilters((current) => ({
      ...current,
      spaceId,
      spaceUnitId: '',
    }));
  }

  // Acesso aos detalhes da reserva

  function handleEventClick(
    eventInfo: EventClickArg,
  ) {
    if (!canSelectPeriod) return;

    navigate(
      `/reservations/${eventInfo.event.id}`,
    );
  }

  // Abertura do formulário de nova reserva

  function handleNewReservation() {
    const params = new URLSearchParams();

    if (filters.spaceId) {
      params.set(
        'spaceId',
        filters.spaceId,
      );
    }

    if (filters.spaceUnitId) {
      params.set(
        'spaceUnitId',
        filters.spaceUnitId,
      );
    }

    const query = params.toString();

    navigate(
      query
        ? `/reservations/new?${query}`
        : '/reservations/new',
    );
  }

  // Criação a partir da seleção no calendário

  function handleDateSelect(
    selection: DateSelectArg,
  ) {
    selection.view.calendar.unselect();

    setSelectionError(null);

    if (!canSelectPeriod) {
      setSelectionError('Aguarde a atualização das reservas.');
      return;
    }

    const start = new Date(
      selection.start.getTime(),
    );

    const end = new Date(
      selection.end.getTime(),
    );

    // Na visão mensal, utiliza 08:00 como
    // horário inicial e duração de uma hora.

    if (selection.allDay) {
      start.setHours(8, 0, 0, 0);

      end.setTime(
        start.getTime() + 60 * 60 * 1000,
      );
    }

    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
      setSelectionError('O período selecionado é inválido.');
      return;
    }

    if (start.getTime() < Date.now()) {
      setSelectionError(
        'Selecione uma data e um horário futuros.',
      );

      return;
    }

    if (end.getTime() <= start.getTime()) {
      setSelectionError(
        'O período selecionado é inválido.',
      );

      return;
    }

    const params = new URLSearchParams({
      startAt: start.toISOString(),
      endAt: end.toISOString(),
    });

    if (filters.spaceId) {
      params.set(
        'spaceId',
        filters.spaceId,
      );
    }

    if (filters.spaceUnitId) {
      params.set(
        'spaceUnitId',
        filters.spaceUnitId,
      );
    }

    navigate(
      `/reservations/new?${params.toString()}`,
    );
  }

  // Atualização manual

  async function handleRefresh() {
    setSelectionError(null);

    await Promise.all([
      spacesQuery.refetch(),
      ...(filters.spaceId ? [unitsQuery.refetch()] : []),
      ...(period ? [reservationsQuery.refetch()] : []),
    ]);
  }

  const isRefreshing =
    spacesQuery.isFetching ||
    unitsQuery.isFetching ||
    reservationsQuery.isFetching;

  const isCalendarLoading =
    period === null ||
    reservationsQuery.isLoading;

  return (
    <div className="space-y-6">

      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <button
            type="button"
            onClick={() =>
              navigate('/reservations')
            }
            className="mb-3 flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft size={16} />

            Voltar para reservas
          </button>

          <h1 className="text-2xl font-bold text-slate-100">
            Calendário de reservas
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Visualize a ocupação dos espaços
            e acompanhe as reservas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <button
            type="button"
            onClick={() =>
              void handleRefresh()
            }
            disabled={isRefreshing}
            className={BUTTON_CLASS}
          >
            <RefreshCw
              size={18}
              className={
                isRefreshing
                  ? 'animate-spin'
                  : ''
              }
            />

            Atualizar
          </button>

          <button
            type="button"
            onClick={handleNewReservation}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-cyan-700"
          >
            <Plus size={18} />

            Nova reserva
          </button>

        </div>
      </div>

      {/* Filtros */}

      <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2">
            <Filter
              size={18}
              className="text-cyan-400"
            />

            <h2 className="font-semibold">
              Filtros do calendário
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              setFilters({
                ...DEFAULT_FILTERS,
              })
            }
            className="text-sm text-slate-400 hover:text-white"
          >
            Limpar filtros
          </button>

        </div>

        <div className="grid gap-4 md:grid-cols-3">

          {/* Espaço */}

          <div>
            <label
              htmlFor="calendar-space"
              className="mb-2 block text-sm text-slate-300"
            >
              Espaço
            </label>

            <select
              id="calendar-space"
              value={filters.spaceId}
              onChange={(event) =>
                handleSpaceChange(
                  event.target.value,
                )
              }
              disabled={
                spacesQuery.isLoading ||
                spacesQuery.isError
              }
              className={FIELD_CLASS}
            >
              <option value="">
                Todos os espaços
              </option>

              {spaces.map((space) => (
                <option
                  key={space.id}
                  value={space.id}
                >
                  {space.name}

                  {!space.active
                    ? ' (inativo)'
                    : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Unidade */}

          <div>
            <label
              htmlFor="calendar-unit"
              className="mb-2 block text-sm text-slate-300"
            >
              Unidade
            </label>

            <select
              id="calendar-unit"
              value={filters.spaceUnitId}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  spaceUnitId:
                    event.target.value,
                }))
              }
              disabled={
                !filters.spaceId ||
                unitsQuery.isLoading ||
                unitsQuery.isError
              }
              className={FIELD_CLASS}
            >
              <option value="">
                {unitsQuery.isLoading
                  ? 'Carregando unidades...'
                  : 'Todas as unidades'}
              </option>

              {units.map((unit) => (
                <option
                  key={unit.id}
                  value={unit.id}
                >
                  {unit.name}

                  {!unit.active
                    ? ' (inativa)'
                    : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}

          <div>
            <label
              htmlFor="calendar-status"
              className="mb-2 block text-sm text-slate-300"
            >
              Status
            </label>

            <select
              id="calendar-status"
              value={filters.status}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  status:
                    event.target.value as
                      CalendarFilters['status'],
                }))
              }
              className={FIELD_CLASS}
            >
              <option value="ALL">
                Todos os status
              </option>

              {Object.entries(
                RESERVATION_STATUS_LABELS,
              ).map(([value, label]) => (
                <option
                  key={value}
                  value={value}
                >
                  {label}
                </option>
              ))}
            </select>
          </div>

        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={filters.showCancelled}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                showCancelled:
                  event.target.checked,
              }))
            }
            className="h-4 w-4 accent-cyan-500"
          />

          Exibir reservas canceladas
        </label>

        {(spacesQuery.isError ||
          unitsQuery.isError) && (
          <div
            role="alert"
            className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-300"
          >
            Não foi possível carregar todas
            as opções dos filtros.
            Utilize o botão Atualizar.
          </div>
        )}

      </section>

      {/* Legenda */}

      <section className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-800 bg-slate-900 p-4">

        <span className="text-sm font-medium text-slate-300">
          Legenda:
        </span>

        {Object.entries(STATUS_COLORS).map(
          ([status, colors]) => (
            <div
              key={status}
              className="flex items-center gap-2"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor:
                    colors.border,
                }}
              />

              <span className="text-sm text-slate-400">
                {
                  RESERVATION_STATUS_LABELS[
                    status as ReservationStatus
                  ]
                }
              </span>
            </div>
          ),
        )}

      </section>

      {/* Mensagens de seleção */}

      {selectionError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300"
        >
          <AlertTriangle size={18} />

          {selectionError}
        </div>
      )}

      {/* Calendário */}

      <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4 md:p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2">

            <CalendarDays
              size={20}
              className="text-cyan-400"
            />

            <h2 className="font-semibold">
              Agenda de reservas
            </h2>

          </div>

          <div className="flex items-center gap-2 text-sm text-slate-400">

            {isCalendarLoading ||
            reservationsQuery.isFetching ? (
              <>
                <Loader2
                  size={16}
                  className="animate-spin text-cyan-400"
                />

                Carregando reservas...
              </>
            ) : reservationsQuery.isPaused ? (
              'Consulta aguardando conexão'
            ) : reservationsQuery.isError ? (
              'Falha ao carregar reservas'
            ) : (
              `${events.length} reserva(s) no período`
            )}

          </div>
        </div>

        {reservationsQuery.isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
          >
            <span>
              {getApiErrorMessage(
                reservationsQuery.error,
                'Não foi possível carregar as reservas do calendário.',
              )}
            </span>

            <button
              type="button"
              onClick={() =>
                void reservationsQuery.refetch()
              }
              disabled={reservationsQuery.isFetching}
              className="font-medium underline disabled:opacity-50"
            >
              Tentar novamente
            </button>
          </div>
        )}

        <div className="reservation-calendar">

          <FullCalendar
            plugins={[
              dayGridPlugin,
              timeGridPlugin,
              interactionPlugin,
            ]}

            locale={ptBrLocale}

            timeZone="local"

            initialView="dayGridMonth"

            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right:
                'dayGridMonth,timeGridWeek,timeGridDay',
            }}

            buttonText={{
              today: 'Hoje',
              month: 'Mês',
              week: 'Semana',
              day: 'Dia',
            }}

            events={
              reservationsQuery.isError
                ? []
                : events
            }

            datesSet={handleDatesSet}

            eventClick={handleEventClick}

            eventContent={renderEventContent}

            selectable={canSelectPeriod}

            selectMirror={true}

            select={handleDateSelect}

            editable={false}

            eventStartEditable={false}

            eventDurationEditable={false}

            dayMaxEvents={3}

            moreLinkText="mais"

            nowIndicator={true}

            allDaySlot={false}

            slotMinTime="00:00:00"

            slotMaxTime="24:00:00"

            slotDuration="00:30:00"

            scrollTime="08:00:00"

            slotLabelFormat={{
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }}

            eventTimeFormat={{
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }}

            displayEventEnd={true}

            eventDisplay="block"

            height="auto"

            handleWindowResize={true}
          />

        </div>

        {canSelectPeriod &&
          events.length === 0 && (
          <p className="text-center text-sm text-slate-500">
            Nenhuma reserva encontrada
            para o período e filtros selecionados.
          </p>
        )}

      </section>

      {/* Orientações */}

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">

        <p className="mb-2 font-medium text-slate-300">
          Como utilizar o calendário
        </p>

        <ul className="list-inside list-disc space-y-1">
          <li>
            Clique em uma reserva para visualizar
            seus detalhes.
          </li>

          <li>
            Selecione um dia ou intervalo de horários
            para iniciar uma nova reserva.
          </li>

          <li>
            Utilize os filtros para consultar
            espaços e unidades específicos.
          </li>

          <li>
            Reservas canceladas ficam ocultas
            por padrão.
          </li>
        </ul>

      </div>

    </div>
  );
}