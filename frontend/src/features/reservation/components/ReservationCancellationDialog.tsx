import { useEffect, useRef, useState } from 'react';

import {
  AlertTriangle,
  X,
  Loader2,
} from 'lucide-react';

import type { ReservationResponse } from '../types';

import {
  formatCurrency,
  formatDateTime,
} from '../utils/reservationUtils';

interface ReservationCancellationDialogProps {
  reservation: ReservationResponse;
  isOpen: boolean;
  isLoading?: boolean;
  error?: string | null;

  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const MAX_REASON_LENGTH = 1000;

export default function ReservationCancellationDialog({
  reservation,
  isOpen,
  isLoading = false,
  error = null,
  onClose,
  onConfirm,
}: ReservationCancellationDialogProps) {

  const [reason, setReason] = useState('');

  const dialogRef = useRef<HTMLDialogElement>(null);

  const normalizedReason = reason.trim();

  const isValid =
    normalizedReason.length > 0 &&
    reason.length <= MAX_REASON_LENGTH;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      setReason('');
      dialog.showModal();
    }

    if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, reservation.id]);

  function handleClose() {
    if (isLoading) {
      return;
    }

    onClose();
  }

  function handleConfirm() {
    if (!isValid || isLoading) {
      return;
    }

    onConfirm(normalizedReason);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancellation-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="
        m-auto w-[calc(100%-2rem)] max-w-lg
        max-h-[90vh] overflow-y-auto
        rounded-2xl border border-slate-700
        bg-slate-900 p-0 text-slate-100
        shadow-2xl backdrop:bg-black/70
      "
    >
      <div className="p-6">

        {/* Cabecalho */}

        <div className="mb-5 flex items-start gap-3">

          <div
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl bg-red-500/10
              text-red-400
            "
          >
            <AlertTriangle size={24} />
          </div>

          <div className="flex-1">
            <h2
              id="cancellation-dialog-title"
              className="text-lg font-semibold"
            >
              Cancelar reserva
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Informe o motivo do cancelamento.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            aria-label="Fechar modal"
            className="
              rounded-lg p-2 text-slate-400
              hover:bg-slate-800
              hover:text-slate-100
              disabled:opacity-40
            "
          >
            <X size={20} />
          </button>

        </div>

        {/* Dados da reserva */}

        <div
          className="
            mb-5 space-y-3 rounded-xl
            border border-slate-800
            bg-slate-950 p-4
          "
        >
          <div>
            <p className="text-xs text-slate-400">
              Cliente
            </p>

            <p className="mt-1 text-sm font-medium">
              {reservation.customerName}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Espaço e unidade
            </p>

            <p className="mt-1 text-sm font-medium">
              {reservation.spaceName}
              {' / '}
              {reservation.spaceUnitName}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Período
            </p>

            <p className="mt-1 text-sm">
              {formatDateTime(reservation.startAt)}
              {' até '}
              {formatDateTime(reservation.endAt)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Valor da reserva
            </p>

            <p
              className="
                mt-1 text-lg font-semibold
                text-slate-100
              "
            >
              {formatCurrency(reservation.totalAmount)}
            </p>
          </div>
        </div>

        {/* Aviso */}

        <div
          className="
            mb-5 rounded-lg border
            border-red-500/20 bg-red-500/5
            p-3 text-sm text-red-300
          "
        >
          O cancelamento é definitivo.
          O horário será liberado e o histórico
          da reserva será preservado.
        </div>

        {/* Motivo */}

        <div>
          <label
            htmlFor="reservation-cancellation-reason"
            className="
              mb-2 block text-sm font-medium
              text-slate-300
            "
          >
            Motivo do cancelamento
            <span className="ml-1 text-red-400">*</span>
          </label>

          <textarea
            id="reservation-cancellation-reason"
            value={reason}
            onChange={(event) =>
              setReason(event.target.value)
            }
            rows={4}
            maxLength={MAX_REASON_LENGTH}
            disabled={isLoading}
            required
            placeholder="Descreva o motivo do cancelamento..."
            className="
              w-full resize-y rounded-lg
              border border-slate-700
              bg-slate-950 px-3 py-2.5
              text-sm text-slate-200
              outline-none
              placeholder:text-slate-500
              focus:border-red-500
              focus:ring-1 focus:ring-red-500
              disabled:opacity-50
            "
          />

          <div className="mt-1 flex justify-end">
            <span className="text-xs text-slate-400">
              {reason.length}/{MAX_REASON_LENGTH}
              {' caracteres'}
            </span>
          </div>
        </div>

        {/* Erro da API */}

        {error && (
          <div
            role="alert"
            className="
              mt-4 rounded-lg border
              border-red-500/20 bg-red-500/10
              p-3 text-sm text-red-300
            "
          >
            {error}
          </div>
        )}

        {/* Botoes */}

        <div
          className="
            mt-6 flex flex-wrap
            justify-end gap-3
          "
        >
          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            className="
              rounded-lg border border-slate-700
              px-4 py-2.5 text-sm font-medium
              text-slate-300
              hover:bg-slate-800
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            Voltar
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!isValid || isLoading}
            className="
              inline-flex items-center
              justify-center gap-2
              rounded-lg bg-red-600
              px-4 py-2.5 text-sm font-medium
              text-white hover:bg-red-700
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            {isLoading && (
              <Loader2
                size={16}
                className="animate-spin"
              />
            )}

            {isLoading
              ? 'Cancelando...'
              : 'Confirmar cancelamento'}
          </button>
        </div>

      </div>
    </dialog>
  );
}