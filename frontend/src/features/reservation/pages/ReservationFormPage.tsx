
import { useEffect, useRef } from 'react';

import {
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';

import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { Controller, useForm } from 'react-hook-form';
import DateTimeInput from '../../../components/forms/DateTimeInput';
import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage, isApiConflict } from '../../../utils/apiError';
import { useAuth } from '../../auth/AuthContext';

import {
  ArrowLeft,
  Save,
  Users,
  CalendarDays,
  Wallet,
  FileText,
  Loader2,
  AlertTriangle,
} from 'lucide-react';

import { customerService } from '../../customer/customerService';
import { spaceService } from '../../space/spaceService';

import { reservationService } from '../reservationService';

import type { ReservationRequest } from '../types';

import ReservationAvailability from '../components/ReservationAvailability';

import { useReservationAvailability } from '../hooks/useReservationAvailability';

import {
  reservationSchema,
  DEFAULT_RESERVATION_FORM_VALUES,
  type ReservationFormData,
} from '../schemas/reservationSchema';

import {
  formatCurrency,
  formatDuration,
  toDateTimeLocal,
  toIsoDateTime,
  calculateEstimatedAmount,
} from '../utils/reservationUtils';

const FIELD_CLASS = `
  w-full rounded-lg border border-slate-700
  bg-slate-950 px-4 py-3 text-sm text-slate-200
  outline-none focus:border-cyan-500
  disabled:cursor-not-allowed disabled:opacity-50
`;

const LABEL_CLASS = `
  mb-2 block text-sm font-medium text-slate-300
`;

const SECTION_CLASS = `
  space-y-5 rounded-xl border border-slate-800
  bg-slate-900 p-6
`;

function FieldError({
  message,
}: {
  message?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-red-400">
      {message}
    </p>
  );
}
function getValidUuid(value: string | null): string {
  if (!value) {
    return '';
  }

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  return uuidPattern.test(value)
    ? value.toLowerCase()
    : '';
}

function getCalendarFormValues(
  params: URLSearchParams,
): ReservationFormData {
  const values = {
    ...DEFAULT_RESERVATION_FORM_VALUES,
  };

  const spaceId = getValidUuid(
    params.get('spaceId'),
  );

  const spaceUnitId = getValidUuid(
    params.get('spaceUnitId'),
  );

  const startAt = params.get('startAt');
  const endAt = params.get('endAt');

  values.spaceId = spaceId;

  values.spaceUnitId = spaceId
    ? spaceUnitId
    : '';

  if (startAt && endAt) {
    const startTime = new Date(startAt).getTime();
    const endTime = new Date(endAt).getTime();

    if (
      Number.isFinite(startTime) &&
      Number.isFinite(endTime) &&
      startTime >= Date.now() &&
      endTime > startTime
    ) {
      const localStart = toDateTimeLocal(startAt);
      const localEnd = toDateTimeLocal(endAt);

      if (
        new Date(localStart).getTime() >= Date.now() &&
        new Date(localEnd).getTime() >
          new Date(localStart).getTime()
      ) {
        values.startAt = localStart;
        values.endAt = localEnd;
      }
    }
  }

  return values;
}

export default function ReservationFormPage() {
    const { id } = useParams<{ id: string }>();

  const [searchParams] = useSearchParams();

  const calendarParams = searchParams.toString();

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const submittingRef = useRef(false);

  const isEditing = Boolean(id);

  const initializedId = useRef<string | null>(null);

  // Configuração do formulário

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ReservationFormData>({
    resolver: zodResolver(reservationSchema),
    defaultValues: DEFAULT_RESERVATION_FORM_VALUES,
    mode: 'onBlur',
  });

  const customerId = watch('customerId');
  const spaceId = watch('spaceId');
  const spaceUnitId = watch('spaceUnitId');
  const startAt = watch('startAt');
  const endAt = watch('endAt');
  const pricingType = watch('pricingType');
  const notes = watch('notes');

  // Consulta da reserva em edição

  const reservationQuery = useQuery({
    queryKey: ['reservations', id],
    queryFn: () => reservationService.findById(id!),
    enabled: isEditing,
  });

  const reservation = reservationQuery.data;

  // Consulta dos clientes

  const customersQuery = useQuery({
    queryKey: ['customers'],
    queryFn: customerService.findAll,
  });

  // Consulta dos espaços

  const spacesQuery = useQuery({
    queryKey: ['spaces', false],
    queryFn: () => spaceService.findAll(false),
  });

  // Consulta das unidades do espaço selecionado

  const unitsQuery = useQuery({
    queryKey: ['space-units', spaceId, false],
    queryFn: () =>
      spaceService.findUnits(spaceId, false),
    enabled: Boolean(spaceId),
  });

  const customers = customersQuery.data ?? [];
  const spaces = spacesQuery.data ?? [];
  const units = unitsQuery.data ?? [];

  // Clientes ativos

  const activeCustomers = customers.filter(
    (customer) => customer.active,
  );

  // Espaços ativos

  const activeSpaces = spaces.filter(
    (space) => space.active,
  );

  // Unidades habilitadas para reservas

  const availableUnits = units.filter(
    (unit) =>
      unit.active &&
      unit.status === 'AVAILABLE',
  );

  // Registros selecionados

  const selectedCustomer = customers.find(
    (customer) => customer.id === customerId,
  );

  const selectedSpace = spaces.find(
    (space) => space.id === spaceId,
  );

  const selectedUnit = units.find(
    (unit) => unit.id === spaceUnitId,
  );

  // Preenchimento inicial do formulário

 useEffect(() => {
  if (!id) {
    const initializationKey =
      `new:${calendarParams}`;

    if (
      initializedId.current === initializationKey
    ) {
      return;
    }

    const params = new URLSearchParams(
      calendarParams,
    );

    reset(getCalendarFormValues(params));

    initializedId.current = initializationKey;

    return;
  }

  if (
    reservation &&
    reservation.id === id &&
    initializedId.current !== id
  ) {
    reset({
      customerId: reservation.customerId,

      spaceId: reservation.spaceId,

      spaceUnitId: reservation.spaceUnitId,

      startAt: toDateTimeLocal(
        reservation.startAt,
      ),

      endAt: toDateTimeLocal(
        reservation.endAt,
      ),

      pricingType: reservation.pricingType,

      notes: reservation.notes ?? '',
    });

    initializedId.current = id;
  }
}, [
  id,
  reservation,
  reset,
  calendarParams,
]);

  // Alteração do espaço

  function handleSpaceChange(value: string) {
    setValue('spaceId', value, {
      shouldValidate: true,
      shouldDirty: true,
    });

    setValue('spaceUnitId', '', {
      shouldDirty: true,
    });

    clearErrors('spaceUnitId');
  }

  // Validação do período

  const startTime = new Date(startAt).getTime();
  const endTime = new Date(endAt).getTime();

  const validPeriod =
    Number.isFinite(startTime) &&
    Number.isFinite(endTime) &&
    endTime > startTime;

  const registrationQueriesReady =
    customersQuery.isSuccess && customersQuery.fetchStatus === 'idle' &&
    spacesQuery.isSuccess && spacesQuery.fetchStatus === 'idle' &&
    Boolean(spaceId) && unitsQuery.isSuccess && unitsQuery.fetchStatus === 'idle' &&
    (!isEditing || (reservationQuery.isSuccess &&
      reservationQuery.fetchStatus === 'idle' && reservation?.id === id));

  // Consulta automática de disponibilidade

  const availabilityCheck = useReservationAvailability({
    spaceUnitId,
    startAt,
    endAt,
    reservationId: id,

    enabled:
      Boolean(user) &&
      registrationQueriesReady &&
      Boolean(selectedCustomer?.active) &&
      Boolean(selectedSpace?.active) &&
      Boolean(
        selectedUnit?.active &&
        selectedUnit.status === 'AVAILABLE' &&
        selectedUnit.spaceId === spaceId,
      ) &&
      !unitsQuery.isLoading &&
      !unitsQuery.isError &&
      (
        !isEditing ||
        reservation?.status === 'PENDING'
      ),
  });

  // Limpa erros anteriores de disponibilidade

  useEffect(() => {
    if (
      availabilityCheck.isAvailable &&
      errors.spaceUnitId?.type === 'availability'
    ) {
      clearErrors('spaceUnitId');
    }
  }, [
    availabilityCheck.isAvailable,
    errors.spaceUnitId?.type,
    clearErrors,
  ]);

  // Preservação do preço original

  const preserveOriginalPrice = Boolean(
    isEditing &&
    reservation &&
    reservation.spaceUnitId === spaceUnitId &&
    reservation.pricingType === pricingType,
  );

  const unitPrice =
    preserveOriginalPrice && reservation
      ? reservation.unitPrice
      : selectedUnit
        ? pricingType === 'HOURLY'
          ? selectedUnit.hourlyPrice
          : selectedUnit.dailyPrice
        : 0;

  // Cálculo estimado da reserva

  const estimatedAmount =
    validPeriod && selectedUnit
      ? calculateEstimatedAmount(
          startAt,
          endAt,
          pricingType,
          unitPrice,
        )
      : 0;

  // Criação e edição de reservas

  const saveMutation = useMutation({
    mutationFn: (data: ReservationFormData) => {
      const payload: ReservationRequest = {
        customerId: data.customerId,
        spaceUnitId: data.spaceUnitId,
        startAt: toIsoDateTime(data.startAt),
        endAt: toIsoDateTime(data.endAt),
        pricingType: data.pricingType,
        notes: data.notes.trim() || null,
      };

      if (id) {
        return reservationService.update(
          id,
          payload,
        );
      }

      return reservationService.create(payload);
    },

    onSuccess: async (savedReservation) => {
      queryClient.setQueryData(
        ['reservations', savedReservation.id],
        savedReservation,
      );

      await queryClient.invalidateQueries({
        queryKey: ['reservations'],
      });

      navigate(
        `/reservations/${savedReservation.id}`,
        { replace: true },
      );
    },

    retry: false,

    onError: async (error) => {
      if (isApiConflict(error)) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['reservations'] }),
          queryClient.invalidateQueries({ queryKey: ['customers'] }),
          queryClient.invalidateQueries({ queryKey: ['spaces'] }),
          queryClient.invalidateQueries({ queryKey: ['space-units'] }),
        ]);
      }
    },

    onSettled: () => {
      submittingRef.current = false;
    },
  });

  // Validação antes do envio

  function onSubmit(data: ReservationFormData) {
    if (!user || submittingRef.current || saveMutation.isPending ||
        !registrationQueriesReady || data.spaceId !== spaceId) {
      return;
    }

    if (
      isEditing &&
      reservation?.status !== 'PENDING'
    ) {
      return;
    }

    const customer = customers.find(
      (item) => item.id === data.customerId,
    );

    const space = spaces.find(
      (item) => item.id === data.spaceId,
    );

    const unit = units.find(
      (item) => item.id === data.spaceUnitId,
    );

    // Validação do cliente

    if (!customer?.active) {
      setError('customerId', {
        type: 'manual',
        message: 'Selecione um cliente ativo.',
      });

      return;
    }

    // Validação do espaço

    if (!space?.active) {
      setError('spaceId', {
        type: 'manual',
        message: 'Selecione um espaço ativo.',
      });

      return;
    }

    // Validação da unidade

    if (
      !unit ||
      !unit.active ||
      unit.status !== 'AVAILABLE' ||
      unit.spaceId !== data.spaceId
    ) {
      setError('spaceUnitId', {
        type: 'manual',
        message: 'Selecione uma unidade disponível.',
      });

      return;
    }

    // Validação adicional do período

    if (
      !(new Date(data.startAt).getTime() >= Date.now())
    ) {
      setError('startAt', {
        type: 'manual',
        message:
          'A data inicial não pode estar no passado.',
      });

      return;
    }

    // Validação da disponibilidade

    const availability =
      availabilityCheck.availability;

    if (
      !availabilityCheck.isAvailable ||
      availabilityCheck.isPaused ||
      availabilityCheck.isLoading ||
      availabilityCheck.error ||
      !availability ||
      availability.spaceUnitId !== data.spaceUnitId ||
      new Date(availability.startAt).getTime() !==
        new Date(data.startAt).getTime() ||
      new Date(availability.endAt).getTime() !==
        new Date(data.endAt).getTime()
    ) {
      setError('spaceUnitId', {
        type: 'availability',
        message:
          'Aguarde a confirmação de disponibilidade para o período informado.',
      });

      return;
    }

    submittingRef.current = true;
    saveMutation.mutate(data);
  }

  // Navegação

  function handleBack() {
    if (submittingRef.current || saveMutation.isPending) {
      return;
    }

    navigate(
      isEditing
        ? `/reservations/${id}`
        : '/reservations',
    );
  }

  // Estados de carregamento

  const loading =
    customersQuery.isLoading ||
    spacesQuery.isLoading ||
    (
      isEditing &&
      reservationQuery.isLoading
    );

  if (loading) {
    return (
      <div
        className="
          flex items-center justify-center
          gap-3 p-12 text-slate-400
        "
      >
        <Loader2
          size={24}
          className="animate-spin text-cyan-400"
        />

        Carregando formulário...
      </div>
    );
  }

  // Erros das consultas principais

  if (
    customersQuery.isError ||
    spacesQuery.isError ||
    (
      isEditing &&
      (
        reservationQuery.isError ||
        !reservation
      )
    )
  ) {
    return (
      <div className={SECTION_CLASS}>
        <AlertTriangle
          size={32}
          className="text-red-400"
        />

        <p className="text-red-300">
          {getApiErrorMessage(
            customersQuery.error ?? spacesQuery.error ?? reservationQuery.error,
            'Não foi possível carregar os dados necessários para o formulário.',
          )}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="
              rounded-lg border border-slate-700
              px-4 py-2 text-sm text-slate-300
            "
          >
            Voltar
          </button>

          <button
            type="button"
            onClick={() => {
              void customersQuery.refetch();
              void spacesQuery.refetch();

              if (isEditing) {
                void reservationQuery.refetch();
              }
            }}
            className="
              rounded-lg bg-cyan-600
              px-4 py-2 text-sm text-white
            "
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  // Bloqueio de edição por status

  if (
    isEditing &&
    reservation?.status !== 'PENDING'
  ) {
    return (
      <div className={SECTION_CLASS}>
        <AlertTriangle
          size={32}
          className="text-amber-400"
        />

        <h1 className="text-xl font-semibold">
          Edição não permitida
        </h1>

        <p className="text-sm text-slate-400">
          Somente reservas pendentes podem
          ser editadas.
        </p>

        <button
          type="button"
          onClick={handleBack}
          className="
            rounded-lg border border-slate-700
            px-4 py-2 text-sm text-slate-300
          "
        >
          Voltar para a reserva
        </button>
      </div>
    );
  }

  // Controle do botão de gravação

  const canSave =
    Boolean(user) &&
    registrationQueriesReady &&
    !submittingRef.current &&
    !availabilityCheck.isPaused &&
    Boolean(selectedCustomer?.active) &&
    Boolean(selectedSpace?.active) &&
    Boolean(
      selectedUnit?.active &&
      selectedUnit.status === 'AVAILABLE' &&
      selectedUnit.spaceId === spaceId,
    ) &&
    validPeriod &&
    startTime >= Date.now() &&
    availabilityCheck.isAvailable &&
    !availabilityCheck.isLoading &&
    !availabilityCheck.error &&
    !unitsQuery.isLoading &&
    !unitsQuery.isError &&
    !saveMutation.isPending;

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Cabeçalho */}

      <div>
        <button
          type="button"
          onClick={handleBack}
          disabled={saveMutation.isPending}
          className="
            mb-3 flex items-center gap-2
            text-sm text-slate-400
            hover:text-white disabled:opacity-50
          "
        >
          <ArrowLeft size={16} />

          Voltar
        </button>

        <h1 className="text-2xl font-bold text-slate-100">
          {isEditing
            ? 'Editar reserva'
            : 'Nova reserva'}
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          {isEditing
            ? 'Atualize os dados da reserva.'
            : 'Preencha os dados para cadastrar uma reserva.'}
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <fieldset
          disabled={saveMutation.isPending}
          className="min-w-0 space-y-6"
        >

          {/* Cliente e espaço */}

          <section className={SECTION_CLASS}>
            <div className="flex items-center gap-2">
              <Users
                size={20}
                className="text-cyan-400"
              />

              <h2 className="font-semibold">
                Cliente e espaço
              </h2>
            </div>

            {/* Cliente */}

            <div>
              <label
                htmlFor="customerId"
                className={LABEL_CLASS}
              >
                Cliente *
              </label>

              <select
                id="customerId"
                {...register('customerId')}
                value={customerId}
                className={FIELD_CLASS}
                >
                <option value="">
                  Selecione um cliente
                </option>

                {customerId &&
                  !activeCustomers.some(
                    (item) => item.id === customerId,
                  ) && (
                    <option value={customerId} disabled>
                      {selectedCustomer?.fullName ??
                        reservation?.customerName ??
                        'Cliente'}
                      {' (indisponível)'}
                    </option>
                  )}

                {activeCustomers.map((customer) => (
                  <option
                    key={customer.id}
                    value={customer.id}
                  >
                    {customer.fullName}
                  </option>
                ))}
              </select>

              <FieldError
                message={errors.customerId?.message}
              />

              {activeCustomers.length === 0 && (
                <p className="mt-2 text-sm text-amber-400">
                  Nenhum cliente ativo cadastrado.
                </p>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-2">

              {/* Espaço */}

              <div>
                <label
                  htmlFor="spaceId"
                  className={LABEL_CLASS}
                >
                  Espaço *
                </label>

                <select
                    id="spaceId"
                    {...register('spaceId')}
                    value={spaceId}
                    onChange={(event) =>
                        handleSpaceChange(
                        event.target.value,
                        )
                    }
                    className={FIELD_CLASS}
                    >
                  <option value="">
                    Selecione um espaço
                  </option>

                  {spaceId &&
                    !activeSpaces.some(
                      (item) => item.id === spaceId,
                    ) && (
                      <option value={spaceId} disabled>
                        {selectedSpace?.name ??
                          reservation?.spaceName ??
                          'Espaço'}
                        {' (indisponível)'}
                      </option>
                    )}

                  {activeSpaces.map((space) => (
                    <option
                      key={space.id}
                      value={space.id}
                    >
                      {space.name}
                    </option>
                  ))}
                </select>

                <FieldError
                  message={errors.spaceId?.message}
                />

                {activeSpaces.length === 0 && (
                  <p className="mt-2 text-sm text-amber-400">
                    Nenhum espaço ativo cadastrado.
                  </p>
                )}
              </div>

              {/* Unidade */}

              <div>
                <label
                  htmlFor="spaceUnitId"
                  className={LABEL_CLASS}
                >
                  Unidade *
                </label>

              <select
                id="spaceUnitId"
                {...register('spaceUnitId')}
                value={spaceUnitId}
                disabled={
                    !spaceId ||
                    unitsQuery.isLoading ||
                    unitsQuery.isError
                }
                className={FIELD_CLASS}
                >
                  <option value="">
                    {unitsQuery.isLoading
                      ? 'Carregando unidades...'
                      : 'Selecione uma unidade'}
                  </option>

                  {spaceUnitId &&
                    !availableUnits.some(
                      (item) => item.id === spaceUnitId,
                    ) && (
                      <option value={spaceUnitId} disabled>
                        {selectedUnit?.name ??
                          reservation?.spaceUnitName ??
                          'Unidade'}
                        {' (indisponível)'}
                      </option>
                    )}

                  {availableUnits.map((unit) => (
                    <option
                      key={unit.id}
                      value={unit.id}
                    >
                      {unit.name}
                    </option>
                  ))}
                </select>

                <FieldError
                  message={errors.spaceUnitId?.message}
                />

                {unitsQuery.isError && (
                  <button
                    type="button"
                    onClick={() =>
                      void unitsQuery.refetch()
                    }
                    className="mt-2 text-sm text-amber-400"
                  >
                    {getApiErrorMessage(unitsQuery.error, 'Falha ao carregar unidades.')} Tentar novamente.
                  </button>
                )}

                {spaceId &&
                  unitsQuery.isSuccess &&
                  availableUnits.length === 0 && (
                    <p className="mt-2 text-sm text-amber-400">
                      Nenhuma unidade habilitada
                      neste espaço.
                    </p>
                  )}
              </div>

            </div>

            {/* Informações da unidade */}

            {selectedUnit && (
              <div
                className="
                  grid gap-4 rounded-lg
                  border border-slate-800
                  bg-slate-950 p-4 sm:grid-cols-3
                "
              >
                <div>
                  <p className="text-xs text-slate-400">
                    Capacidade
                  </p>

                  <p className="mt-1 font-medium">
                    {selectedUnit.capacity} pessoa(s)
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Preço atual por hora
                  </p>

                  <p className="mt-1 font-medium">
                    {formatCurrency(
                      selectedUnit.hourlyPrice,
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Preço atual por diária
                  </p>

                  <p className="mt-1 font-medium">
                    {formatCurrency(
                      selectedUnit.dailyPrice,
                    )}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Período da reserva */}

          <section className={SECTION_CLASS}>
            <div className="flex items-center gap-2">
              <CalendarDays
                size={20}
                className="text-cyan-400"
              />

              <h2 className="font-semibold">
                Período da reserva
              </h2>
            </div>

            <div className="grid gap-5">

              {/* Data inicial */}

              <div>
                <p
                  id="startAt-label"
                  className={LABEL_CLASS}
                >
                  Data e horário inicial *
                </p>

                <Controller
                  name="startAt"
                  control={control}
                  render={({ field }) => (
                    <DateTimeInput
                      key={id || `new:${calendarParams}`}
                      id="startAt"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      disabled={saveMutation.isPending}
                      required
                    />
                  )}
                />

                <FieldError
                  message={errors.startAt?.message}
                />
              </div>

              {/* Data final */}

              <div>
                <p
                  id="endAt-label"
                  className={LABEL_CLASS}
                >
                  Data e horário final *
                </p>

                <Controller
                  name="endAt"
                  control={control}
                  render={({ field }) => (
                    <DateTimeInput
                      key={id || `new:${calendarParams}`}
                      id="endAt"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      min={startAt || undefined}
                      disabled={saveMutation.isPending}
                      required
                    />
                  )}
                />

                <FieldError
                  message={errors.endAt?.message}
                />
              </div>

            </div>

            {/* Duração da reserva */}

            {validPeriod && (
              <div
                className="
                  rounded-lg border border-slate-800
                  bg-slate-950 p-3 text-sm
                  text-slate-300
                "
              >
                Duração:{' '}

                <span className="font-semibold text-cyan-400">
                  {formatDuration(startAt, endAt)}
                </span>
              </div>
            )}

            {/* Consulta automática de disponibilidade */}

            <ReservationAvailability
              availability={
                availabilityCheck.availability
              }
              isLoading={
                availabilityCheck.isLoading
              }
              error={
                availabilityCheck.error
              }
              onRetry={
                availabilityCheck.isPaused ? undefined : availabilityCheck.retry
              }
            />

          </section>

          {/* Valores da reserva */}

          <section className={SECTION_CLASS}>
            <div className="flex items-center gap-2">
              <Wallet
                size={20}
                className="text-cyan-400"
              />

              <h2 className="font-semibold">
                Valores da reserva
              </h2>
            </div>

            <div>
              <p className={LABEL_CLASS}>
                Tipo de cobrança *
              </p>

              <div className="grid gap-3 sm:grid-cols-2">

                {/* Cobrança por hora */}

                <label
                  className={`
                    flex cursor-pointer items-center
                    gap-3 rounded-xl border p-4
                    ${
                      pricingType === 'HOURLY'
                        ? 'border-cyan-500 bg-cyan-500/10'
                        : 'border-slate-700 bg-slate-950'
                    }
                  `}
                >
                  <input
                    type="radio"
                    value="HOURLY"
                    {...register('pricingType')}
                    className="accent-cyan-500"
                  />

                  <div>
                    <p className="font-medium">
                      Por hora
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Cobrança proporcional à duração
                    </p>
                  </div>
                </label>

                {/* Cobrança por diária */}

                <label
                  className={`
                    flex cursor-pointer items-center
                    gap-3 rounded-xl border p-4
                    ${
                      pricingType === 'DAILY'
                        ? 'border-cyan-500 bg-cyan-500/10'
                        : 'border-slate-700 bg-slate-950'
                    }
                  `}
                >
                  <input
                    type="radio"
                    value="DAILY"
                    {...register('pricingType')}
                    className="accent-cyan-500"
                  />

                  <div>
                    <p className="font-medium">
                      Por diária
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Cobrança por períodos de 24 horas
                    </p>
                  </div>
                </label>

              </div>

              <FieldError
                message={errors.pricingType?.message}
              />
            </div>

            {/* Resumo financeiro */}

            <div
              className="
                space-y-4 rounded-xl border
                border-slate-800 bg-slate-950 p-5
              "
            >
              <div className="flex justify-between gap-3">
                <span className="text-sm text-slate-400">
                  Preço unitário aplicado
                </span>

                <span className="font-medium">
                  {selectedUnit
                    ? formatCurrency(unitPrice)
                    : 'Não definido'}

                  {selectedUnit &&
                    (
                      pricingType === 'HOURLY'
                        ? ' / hora'
                        : ' / diária'
                    )}
                </span>
              </div>

              {preserveOriginalPrice && (
                <p className="text-xs text-cyan-400">
                  O preço original da reserva
                  será preservado.
                </p>
              )}

              <div className="border-t border-slate-800 pt-4">
                <p className="text-sm text-slate-400">
                  Valor total estimado
                </p>

                <p
                  className="
                    mt-2 text-3xl font-bold
                    text-emerald-400
                  "
                >
                  {validPeriod && selectedUnit
                    ? formatCurrency(estimatedAmount)
                    : 'Não calculado'}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  O valor definitivo será calculado
                  pelo servidor ao salvar a reserva.
                </p>
              </div>
            </div>
          </section>

          {/* Observações */}

          <section className={SECTION_CLASS}>
            <div className="flex items-center gap-2">
              <FileText
                size={20}
                className="text-cyan-400"
              />

              <h2 className="font-semibold">
                Observações
              </h2>
            </div>

            <textarea
              aria-label="Observações"
              {...register('notes')}
              rows={4}
              maxLength={2000}
              placeholder="Informações adicionais sobre a reserva..."
              className={`${FIELD_CLASS} resize-y`}
            />

            <div className="flex justify-end">
              <span className="text-xs text-slate-400">
                {notes.length}/2000 caracteres
              </span>
            </div>

            <FieldError
              message={errors.notes?.message}
            />
          </section>

        </fieldset>

        {/* Erro retornado pela API */}

        {saveMutation.isError && (
          <div
            role="alert"
            className="
              flex items-start gap-3 rounded-xl
              border border-red-500/20
              bg-red-500/10 p-4
              text-sm text-red-300
            "
          >
            <AlertTriangle
              size={20}
              className="shrink-0"
            />

            {getApiErrorMessage(saveMutation.error, 'Não foi possível salvar a reserva.')}
          </div>
        )}

        {/* Informação sobre a disponibilidade */}

        {!availabilityCheck.isAvailable &&
          !saveMutation.isPending && (
            <p className="text-right text-sm text-slate-400">
              A gravação será habilitada após a confirmação
              de disponibilidade e o preenchimento dos
              dados necessários.
            </p>
          )}

        {!registrationQueriesReady && spaceId && (
          <p role="status" className="text-right text-sm text-slate-400">
            Aguarde a atualização dos dados necessários para salvar.
          </p>
        )}

        {/* Botões */}

        <div
          className="
            flex flex-wrap justify-end gap-3
            border-t border-slate-800 pt-5
          "
        >
          <button
            type="button"
            onClick={handleBack}
            disabled={saveMutation.isPending}
            className="
              rounded-lg border border-slate-700
              px-5 py-2.5 text-sm text-slate-300
              hover:bg-slate-800 disabled:opacity-50
            "
          >
            Voltar
          </button>

          <button
            type="submit"
            disabled={!canSave}
            className="
              inline-flex items-center gap-2
              rounded-lg bg-cyan-600
              px-5 py-2.5 text-sm font-medium
              text-white hover:bg-cyan-700
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {saveMutation.isPending ? (
              <Loader2
                size={18}
                className="animate-spin"
              />
            ) : availabilityCheck.isLoading ? (
              <Loader2
                size={18}
                className="animate-spin"
              />
            ) : (
              <Save size={18} />
            )}

            {saveMutation.isPending
              ? 'Salvando...'
              : availabilityCheck.isLoading
                ? 'Verificando disponibilidade...'
                : isEditing
                  ? 'Salvar alterações'
                  : 'Salvar reserva'}
          </button>
        </div>

      </form>
    </div>
  );
}