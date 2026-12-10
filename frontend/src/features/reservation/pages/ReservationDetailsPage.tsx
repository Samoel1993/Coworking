import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getApiErrorMessage, isApiConflict, isApiNotFound } from '../../../utils/apiError';
import {
  ArrowLeft, RefreshCw, Users, Building2, CalendarDays, Wallet,
  FileText, History, AlertTriangle, Loader2, CheckCircle, XCircle, Clock,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { reservationService } from '../reservationService';
import type { ReservationResponse } from '../types';
import ReservationActions from '../components/ReservationActions';
import ReservationStatusBadge from '../components/ReservationStatusBadge';
import ReservationCancellationDialog from '../components/ReservationCancellationDialog';
import {
  formatCurrency, formatDateTime, formatDuration, RESERVATION_PRICING_LABELS,
} from '../utils/reservationUtils';

const SECTION_CLASS = `
  space-y-5 rounded-xl border border-slate-800
  bg-slate-900 p-6
`;
const BUTTON_CLASS = `
  inline-flex items-center justify-center gap-2
  rounded-lg border border-slate-700
  px-4 py-2.5 text-sm font-medium
  text-slate-300 transition-colors
  hover:bg-slate-800
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

type ReservationOperation =
  | { type: 'confirm'; id: string }
  | { type: 'complete'; id: string }
  | { type: 'cancel'; id: string; reason: string };

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-100">
        {value}
      </p>
    </div>
  );
}

export default function ReservationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cancellationError, setCancellationError] = useState<string | null>(null);
  const [isCancellationOpen, setIsCancellationOpen] = useState(false);

  const reservationQuery = useQuery({
    queryKey: ['reservations', id],
    queryFn: () => reservationService.findById(id!),
    enabled: Boolean(id),
  });
  const reservation = reservationQuery.data;

  // Operações de alteração de status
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
      setSuccessMessage(null);
      setErrorMessage(null);
      setCancellationError(null);
    },

    onSuccess: async (
      updatedReservation,
      operation,
    ) => {
      queryClient.setQueryData(
        ['reservations', updatedReservation.id],
        updatedReservation,
      );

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
          setIsCancellationOpen(false);

          setSuccessMessage(
            'Reserva cancelada com sucesso.',
          );
          break;
      }

      await queryClient.invalidateQueries({
        queryKey: ['reservations'],
      });
    },

    onError: async (error, operation) => {
      const message = getApiErrorMessage(
        error,
        'Não foi possível realizar a operação.',
      );

      if (operation.type === 'cancel') {
        setCancellationError(message);
      } else {
        setErrorMessage(message);
      }

      if (isApiConflict(error)) {
        await queryClient.invalidateQueries({
          queryKey: ['reservations'],
        });
        const current = queryClient.getQueryData<ReservationResponse>(
          ['reservations', operation.id],
        );
        if (operation.type === 'cancel' && current &&
            current.status !== 'PENDING' && current.status !== 'CONFIRMED') {
          setIsCancellationOpen(false);
          setErrorMessage(message);
          setCancellationError(null);
        }
      }
    },
  });

  const isOperating =
    operationMutation.isPending;

  const actionsBlocked =
    !user || isOperating || reservationQuery.isFetching ||
    reservationQuery.isError || !reservation;

  function handleBack() {
    if (!isOperating) navigate('/reservations');
  }

  function handleEdit(selectedReservation: ReservationResponse) {
    if (actionsBlocked || selectedReservation.id !== reservation?.id ||
        reservation?.status !== 'PENDING') return;
    navigate(`/reservations/${selectedReservation.id}/edit`);
  }

  function handleConfirm(selectedReservation: ReservationResponse) {
    if (actionsBlocked || selectedReservation.id !== reservation?.id ||
        reservation?.status !== 'PENDING') return;
    if (!window.confirm('Deseja confirmar esta reserva?')) return;
    operationMutation.mutate({ type: 'confirm', id: selectedReservation.id });
  }

  function handleComplete(selectedReservation: ReservationResponse) {
    const endTime = new Date(selectedReservation.endAt).getTime();
    if (actionsBlocked || selectedReservation.id !== reservation?.id ||
        reservation?.status !== 'CONFIRMED' || !Number.isFinite(endTime) ||
        endTime > Date.now()) return;
    if (!window.confirm('Deseja concluir esta reserva?')) return;
    operationMutation.mutate({ type: 'complete', id: selectedReservation.id });
  }

  const canCancel =
    (user?.role === 'ADMIN' || user?.role === 'MANAGER') &&
    (reservation?.status === 'PENDING' || reservation?.status === 'CONFIRMED');

  function handleOpenCancellation(selectedReservation: ReservationResponse) {
    if (actionsBlocked || !canCancel ||
        selectedReservation.id !== reservation?.id) return;
    setCancellationError(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsCancellationOpen(true);
  }

  function handleCloseCancellation() {
    if (isOperating || reservationQuery.isFetching) return;
    setIsCancellationOpen(false);
    setCancellationError(null);
  }

  function handleCancel(reason: string) {
    const normalizedReason = reason.trim();
    if (actionsBlocked || !reservation) return;
    if (!canCancel) {
      setCancellationError('A reserva não está mais disponível para cancelamento.');
      return;
    }
    if (!normalizedReason || normalizedReason.length > 1000) {
      setCancellationError('Informe um motivo de cancelamento de até 1000 caracteres.');
      return;
    }
    operationMutation.mutate({
      type: 'cancel', id: reservation.id, reason: normalizedReason,
    });
  }

  // Identificador não informado

  if (!id) {
    return (
      <div className={SECTION_CLASS}>
        <div className="flex items-center gap-3 text-red-400">
          <AlertTriangle size={24} />

          <h1 className="font-semibold">
            Reserva não identificada
          </h1>
        </div>

        <p className="text-sm text-slate-400">
          Nenhum identificador de reserva foi informado.
        </p>

        <button
          type="button"
          onClick={handleBack}
          className={BUTTON_CLASS}
        >
          <ArrowLeft size={16} />
          Voltar para reservas
        </button>
      </div>
    );
  }

  // Carregamento

  if (reservationQuery.isLoading) {
    return (
      <div
        role="status"
        className="
          flex min-h-[300px] items-center
          justify-center gap-3 text-slate-400
        "
      >
        <Loader2
          size={24}
          className="animate-spin text-cyan-400"
        />

        Carregando detalhes da reserva...
      </div>
    );
  }

  // Erro de consulta

  if (
    reservationQuery.isError ||
    !reservation
  ) {
    const notFound =
      isApiNotFound(reservationQuery.error);

    return (
      <div className={SECTION_CLASS}>
        <div className="flex items-center gap-3 text-red-400">
          <AlertTriangle size={24} />

          <h1 className="font-semibold">
            {notFound
              ? 'Reserva não encontrada'
              : 'Erro ao carregar reserva'}
          </h1>
        </div>

        <p className="text-sm text-slate-400">
          {getApiErrorMessage(
            reservationQuery.error,
            'Não foi possível localizar os dados da reserva.',
          )}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleBack}
            className={BUTTON_CLASS}
          >
            <ArrowLeft size={16} />
            Voltar
          </button>

          {!notFound && (
            <button
              type="button"
              onClick={() =>
                void reservationQuery.refetch()
              }
              disabled={reservationQuery.isFetching}
              className={BUTTON_CLASS}
            >
              <RefreshCw
                size={16}
                className={
                  reservationQuery.isFetching
                    ? 'animate-spin'
                    : ''
                }
              />

              Tentar novamente
            </button>
          )}
        </div>
      </div>
    );
  }

  const isCancelled =
    reservation.status === 'CANCELLED';

  const isCompleted =
    reservation.status === 'COMPLETED';

  const isConfirmed =
    reservation.status === 'CONFIRMED';

  const isPending =
    reservation.status === 'PENDING';

  const hasFinished =
    new Date(reservation.endAt).getTime() <=
    Date.now();

  return (
    <div className="space-y-6">

      {/* Cabeçalho */}

      <header
        className="
          flex flex-col gap-4
          lg:flex-row lg:items-center
          lg:justify-between
        "
      >
        <div className="flex items-start gap-4">

          <button
            type="button"
            onClick={handleBack}
            disabled={isOperating}
            aria-label="Voltar para reservas"
            className="
              rounded-lg border border-slate-700
              p-2.5 text-slate-300
              hover:bg-slate-800
              disabled:opacity-50
            "
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-100">
                Detalhes da reserva
              </h1>

              <ReservationStatusBadge
                status={reservation.status}
              />
            </div>

            <p className="mt-1 text-sm text-slate-400">
              Consulte e gerencie as informações da reserva.
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={() =>
            void reservationQuery.refetch()
          }
          disabled={
            isOperating ||
            reservationQuery.isFetching
          }
          className={BUTTON_CLASS}
        >
          <RefreshCw
            size={16}
            className={
              reservationQuery.isFetching
                ? 'animate-spin'
                : ''
            }
          />

          Atualizar
        </button>
      </header>

      {/* Mensagens */}

      {successMessage && (
        <div
          role="status"
          className="
            flex items-center gap-3 rounded-xl
            border border-emerald-500/20
            bg-emerald-500/10 p-4
            text-sm text-emerald-400
          "
        >
          <CheckCircle
            size={20}
            className="shrink-0"
          />

          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="
            flex items-center gap-3 rounded-xl
            border border-red-500/20
            bg-red-500/10 p-4
            text-sm text-red-400
          "
        >
          <AlertTriangle
            size={20}
            className="shrink-0"
          />

          {errorMessage}
        </div>
      )}

      {/* Identificação */}

      <section className={SECTION_CLASS}>
        <DetailField
          label="Identificador da reserva"
          value={reservation.id}
        />
      </section>

      {/* Cliente e espaço */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        <section className={SECTION_CLASS}>
          <div className="flex items-center gap-3">

            <div
              className="
                flex h-11 w-11 items-center
                justify-center rounded-xl
                bg-cyan-500/10 text-cyan-400
              "
            >
              <Users size={22} />
            </div>

            <div>
              <h2 className="font-semibold">
                Cliente
              </h2>

              <p className="text-sm text-slate-400">
                Responsável pela reserva
              </p>
            </div>

          </div>

          <DetailField
            label="Nome do cliente"
            value={reservation.customerName}
          />

          <DetailField
            label="Identificador do cliente"
            value={reservation.customerId}
          />

          <button
            type="button"
            disabled={isOperating}
            onClick={() =>
              navigate(
                `/customers/${reservation.customerId}`,
              )
            }
            className={BUTTON_CLASS}
          >
            <Users size={16} />
            Visualizar cliente
          </button>
        </section>

        <section className={SECTION_CLASS}>
          <div className="flex items-center gap-3">

            <div
              className="
                flex h-11 w-11 items-center
                justify-center rounded-xl
                bg-cyan-500/10 text-cyan-400
              "
            >
              <Building2 size={22} />
            </div>

            <div>
              <h2 className="font-semibold">
                Espaço e unidade
              </h2>

              <p className="text-sm text-slate-400">
                Local reservado
              </p>
            </div>

          </div>

          <DetailField
            label="Espaço"
            value={reservation.spaceName}
          />

          <DetailField
            label="Unidade"
            value={reservation.spaceUnitName}
          />

          <button
            type="button"
            disabled={isOperating}
            onClick={() =>
              navigate(
                `/spaces/${reservation.spaceId}`,
              )
            }
            className={BUTTON_CLASS}
          >
            <Building2 size={16} />
            Visualizar espaço
          </button>
        </section>

      </div>

      {/* Período */}

      <section className={SECTION_CLASS}>
        <div className="flex items-center gap-3">

          <div
            className="
              flex h-11 w-11 items-center
              justify-center rounded-xl
              bg-cyan-500/10 text-cyan-400
            "
          >
            <CalendarDays size={22} />
          </div>

          <div>
            <h2 className="font-semibold">
              Período da reserva
            </h2>

            <p className="text-sm text-slate-400">
              Datas, horários e duração
            </p>
          </div>

        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">

          <DetailField
            label="Data e horário inicial"
            value={formatDateTime(
              reservation.startAt,
            )}
          />

          <DetailField
            label="Data e horário final"
            value={formatDateTime(
              reservation.endAt,
            )}
          />

          <DetailField
            label="Duração"
            value={formatDuration(
              reservation.startAt,
              reservation.endAt,
            )}
          />

        </div>
      </section>

      {/* Informações financeiras */}

      <section className={SECTION_CLASS}>
        <div className="flex items-center gap-3">

          <div
            className="
              flex h-11 w-11 items-center
              justify-center rounded-xl
              bg-emerald-500/10 text-emerald-400
            "
          >
            <Wallet size={22} />
          </div>

          <div>
            <h2 className="font-semibold">
              Informações financeiras
            </h2>

            <p className="text-sm text-slate-400">
              Valores registrados na reserva
            </p>
          </div>

        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

          <DetailField
            label="Modalidade de cobrança"
            value={
              RESERVATION_PRICING_LABELS[
                reservation.pricingType
              ]
            }
          />

          <DetailField
            label={
              reservation.pricingType === 'HOURLY'
                ? 'Valor por hora'
                : 'Valor por diária'
            }
            value={formatCurrency(
              reservation.unitPrice,
            )}
          />

        </div>

        <div
          className="
            flex flex-wrap items-center
            justify-between gap-3 rounded-xl
            border border-slate-800
            bg-slate-950 p-5
          "
        >
          <div>
            <p className="text-sm text-slate-400">
              Valor total da reserva
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Valor registrado pelo sistema
            </p>
          </div>

          <p
            className="
              text-3xl font-bold
              text-emerald-400
            "
          >
            {formatCurrency(
              reservation.totalAmount,
            )}
          </p>
        </div>

        {isCancelled && (
          <p className="text-sm text-slate-400">
            Os valores foram preservados para fins
            de histórico. Eles não representam
            necessariamente pagamentos recebidos.
          </p>
        )}
      </section>

      {/* Observações */}

      <section className={SECTION_CLASS}>
        <div className="flex items-center gap-3">

          <div
            className="
              flex h-11 w-11 items-center
              justify-center rounded-xl
              bg-slate-800 text-slate-300
            "
          >
            <FileText size={22} />
          </div>

          <h2 className="font-semibold">
            Observações
          </h2>

        </div>

        <p
          className="
            whitespace-pre-wrap break-words
            text-sm leading-relaxed text-slate-300
          "
        >
          {reservation.notes?.trim() ||
            'Nenhuma observação registrada.'}
        </p>
      </section>

      {/* Informações de cancelamento */}

      {isCancelled && (
        <section
          className="
            space-y-5 rounded-xl
            border border-red-500/20
            bg-red-500/5 p-6
          "
        >
          <div className="flex items-center gap-3">

            <div
              className="
                flex h-11 w-11 items-center
                justify-center rounded-xl
                bg-red-500/10 text-red-400
              "
            >
              <XCircle size={22} />
            </div>

            <div>
              <h2 className="font-semibold text-red-400">
                Informações de cancelamento
              </h2>

              <p className="text-sm text-slate-400">
                Registro do cancelamento da reserva
              </p>
            </div>

          </div>

          <DetailField
            label="Data do cancelamento"
            value={
              reservation.cancelledAt
                ? formatDateTime(
                    reservation.cancelledAt,
                  )
                : 'Não informada'
            }
          />

          <div>
            <p className="text-sm text-slate-400">
              Motivo do cancelamento
            </p>

            <p
              className="
                mt-2 whitespace-pre-wrap
                break-words text-sm text-slate-200
              "
            >
              {reservation.cancellationReason ||
                'Motivo não informado.'}
            </p>
          </div>

        </section>
      )}

      {/* Histórico */}

      <section className={SECTION_CLASS}>
        <div className="flex items-center gap-3">

          <div
            className="
              flex h-11 w-11 items-center
              justify-center rounded-xl
              bg-slate-800 text-slate-300
            "
          >
            <History size={22} />
          </div>

          <div>
            <h2 className="font-semibold">
              Histórico do registro
            </h2>

            <p className="text-sm text-slate-400">
              Datas de criação e atualização
            </p>
          </div>

        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

          <DetailField
            label="Criada em"
            value={formatDateTime(
              reservation.createdAt,
            )}
          />

          <DetailField
            label="Última atualização"
            value={formatDateTime(
              reservation.updatedAt,
            )}
          />

        </div>
      </section>

      {/* Gerenciamento */}

      <section className={SECTION_CLASS}>
        <div>
          <h2 className="font-semibold">
            Gerenciamento da reserva
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Operações disponíveis conforme o status
            e as permissões do usuário.
          </p>
        </div>

        {isPending && (
          <div
            className="
              flex items-center gap-3 rounded-lg
              border border-amber-500/20
              bg-amber-500/5 p-4
              text-sm text-amber-300
            "
          >
            <Clock
              size={20}
              className="shrink-0"
            />

            Esta reserva está aguardando confirmação.
          </div>
        )}

        {isConfirmed && !hasFinished && (
          <div
            className="
              flex items-center gap-3 rounded-lg
              border border-cyan-500/20
              bg-cyan-500/5 p-4
              text-sm text-cyan-300
            "
          >
            <CalendarDays
              size={20}
              className="shrink-0"
            />

            A reserva poderá ser concluída após
            o término do período reservado.
          </div>
        )}

        {isCompleted && (
          <div
            className="
              flex items-center gap-3 rounded-lg
              border border-emerald-500/20
              bg-emerald-500/5 p-4
              text-sm text-emerald-300
            "
          >
            <CheckCircle
              size={20}
              className="shrink-0"
            />

            Esta reserva foi concluída e não pode
            mais ser alterada.
          </div>
        )}

        {isCancelled && (
          <div
            className="
              flex items-center gap-3 rounded-lg
              border border-red-500/20
              bg-red-500/5 p-4
              text-sm text-red-300
            "
          >
            <XCircle
              size={20}
              className="shrink-0"
            />

            Esta reserva foi cancelada e permanece
            disponível apenas para consulta.
          </div>
        )}

        {isOperating && (
          <div
            role="status"
            className="
              flex items-center gap-2
              text-sm text-cyan-400
            "
          >
            <Loader2
              size={16}
              className="animate-spin"
            />

            Processando operação...
          </div>
        )}

        {user && !isCancelled && !isCompleted && (
          <ReservationActions
            reservation={reservation}
            userRole={user.role}
            isLoading={
              isOperating ||
              reservationQuery.isFetching
            }
            onEdit={handleEdit}
            onConfirm={handleConfirm}
            onComplete={handleComplete}
            onCancel={handleOpenCancellation}
          />
        )}

        <div className="border-t border-slate-800 pt-5">
          <button
            type="button"
            onClick={handleBack}
            disabled={isOperating}
            className={BUTTON_CLASS}
          >
            <ArrowLeft size={16} />

            Voltar para reservas
          </button>
        </div>
      </section>

      {/* Modal de cancelamento */}

      <ReservationCancellationDialog
        key={reservation.id}
        reservation={reservation}
        isOpen={isCancellationOpen}
        isLoading={isOperating || reservationQuery.isFetching}
        error={cancellationError || (!canCancel
          ? 'A reserva não está mais disponível para cancelamento.'
          : null)}
        onClose={handleCloseCancellation}
        onConfirm={handleCancel}
      />

    </div>
  );
}