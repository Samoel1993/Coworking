import {
  Eye,
  Pencil,
  CheckCircle,
  CheckCheck,
  XCircle,
} from 'lucide-react';

import type { UserRole } from '../../auth/types';

import type { ReservationResponse } from '../types';

interface ReservationActionsProps {
  reservation: ReservationResponse;
  userRole: UserRole;

  isLoading?: boolean;
  compact?: boolean;

  onView?: (reservation: ReservationResponse) => void;
  onEdit?: (reservation: ReservationResponse) => void;
  onConfirm?: (reservation: ReservationResponse) => void;
  onComplete?: (reservation: ReservationResponse) => void;
  onCancel?: (reservation: ReservationResponse) => void;
}

const BUTTON_CLASS = `
  inline-flex items-center justify-center gap-2
  rounded-lg border text-sm font-medium
  transition-colors
  disabled:cursor-not-allowed
  disabled:opacity-40
`;

export default function ReservationActions({
  reservation,
  userRole,
  isLoading = false,
  compact = false,
  onView,
  onEdit,
  onConfirm,
  onComplete,
  onCancel,
}: ReservationActionsProps) {

  const isPending =
    reservation.status === 'PENDING';

  const isConfirmed =
    reservation.status === 'CONFIRMED';

  const canEdit = isPending;

  const canConfirm = isPending;

  const canComplete =
    isConfirmed &&
    new Date(reservation.endAt).getTime() <= Date.now();

  const canCancel =
    (isPending || isConfirmed) &&
    (
      userRole === 'ADMIN' ||
      userRole === 'MANAGER'
    );

  const sizeClass = compact
    ? 'h-9 w-9'
    : 'px-3 py-2';

  return (
    <div className="flex flex-wrap items-center gap-2">

      {onView && (
        <button
          type="button"
          title="Visualizar reserva"
          aria-label="Visualizar reserva"
          onClick={() => onView(reservation)}
          disabled={isLoading}
          className={`
            ${BUTTON_CLASS}
            ${sizeClass}
            border-slate-700 text-slate-300
            hover:bg-slate-800
          `}
        >
          <Eye size={16} aria-hidden="true" />

          {!compact && 'Visualizar'}
        </button>
      )}

      {canEdit && onEdit && (
        <button
          type="button"
          title="Editar reserva"
          aria-label="Editar reserva"
          onClick={() => onEdit(reservation)}
          disabled={isLoading}
          className={`
            ${BUTTON_CLASS}
            ${sizeClass}
            border-slate-700 text-slate-300
            hover:bg-slate-800
          `}
        >
          <Pencil size={16} aria-hidden="true" />

          {!compact && 'Editar'}
        </button>
      )}

      {canConfirm && onConfirm && (
        <button
          type="button"
          title="Confirmar reserva"
          aria-label="Confirmar reserva"
          onClick={() => onConfirm(reservation)}
          disabled={isLoading}
          className={`
            ${BUTTON_CLASS}
            ${sizeClass}
            border-cyan-500/20
            bg-cyan-500/10 text-cyan-400
            hover:bg-cyan-500/20
          `}
        >
          <CheckCircle
            size={16}
            aria-hidden="true"
          />

          {!compact && 'Confirmar'}
        </button>
      )}

      {isConfirmed && onComplete && (
        <button
          type="button"
          title={
            canComplete
              ? 'Concluir reserva'
              : 'A reserva ainda não terminou'
          }
          aria-label="Concluir reserva"
          onClick={() => onComplete(reservation)}
          disabled={isLoading || !canComplete}
          className={`
            ${BUTTON_CLASS}
            ${sizeClass}
            border-emerald-500/20
            bg-emerald-500/10 text-emerald-400
            hover:bg-emerald-500/20
          `}
        >
          <CheckCheck
            size={16}
            aria-hidden="true"
          />

          {!compact && 'Concluir'}
        </button>
      )}

      {canCancel && onCancel && (
        <button
          type="button"
          title="Cancelar reserva"
          aria-label="Cancelar reserva"
          onClick={() => onCancel(reservation)}
          disabled={isLoading}
          className={`
            ${BUTTON_CLASS}
            ${sizeClass}
            border-red-500/20
            bg-red-500/10 text-red-400
            hover:bg-red-500/20
          `}
        >
          <XCircle
            size={16}
            aria-hidden="true"
          />

          {!compact && 'Cancelar'}
        </button>
      )}

    </div>
  );
}