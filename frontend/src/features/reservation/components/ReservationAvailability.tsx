import {
  Info,
  Loader2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

import type { AvailabilityResponse } from '../types';

import {
  formatDateTime,
} from '../utils/reservationUtils';

interface ReservationAvailabilityProps {
  availability?: AvailabilityResponse | null;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export default function ReservationAvailability({
  availability = null,
  isLoading = false,
  error = null,
  onRetry,
}: ReservationAvailabilityProps) {

  // Consulta em andamento

  if (isLoading) {
    return (
      <div
        role="status"
        className="
          flex items-start gap-3 rounded-xl
          border border-cyan-500/20
          bg-cyan-500/5 p-4
        "
      >
        <Loader2
          size={22}
          className="
            mt-0.5 shrink-0 animate-spin
            text-cyan-400
          "
          aria-hidden="true"
        />

        <div>
          <p className="font-medium text-cyan-400">
            Consultando disponibilidade
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Aguarde enquanto verificamos
            o período informado.
          </p>
        </div>
      </div>
    );
  }

  // Erro na consulta

  if (error) {
    return (
      <div
        role="alert"
        className="
          rounded-xl border border-amber-500/20
          bg-amber-500/5 p-4
        "
      >
        <div className="flex items-start gap-3">

          <AlertTriangle
            size={22}
            className="mt-0.5 shrink-0 text-amber-400"
            aria-hidden="true"
          />

          <div className="flex-1">
            <p className="font-medium text-amber-400">
              Falha na consulta
            </p>

            <p className="mt-1 text-sm text-slate-300">
              {error}
            </p>

            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="
                  mt-3 inline-flex items-center gap-2
                  rounded-lg border border-amber-500/20
                  px-3 py-2 text-sm font-medium
                  text-amber-400
                  hover:bg-amber-500/10
                "
              >
                <RefreshCw size={16} />

                Tentar novamente
              </button>
            )}
          </div>

        </div>
      </div>
    );
  }

  // Disponibilidade ainda nao consultada

  if (!availability) {
    return (
      <div
        role="status"
        className="
          flex items-start gap-3 rounded-xl
          border border-slate-700
          bg-slate-950 p-4
        "
      >
        <Info
          size={22}
          className="mt-0.5 shrink-0 text-slate-400"
          aria-hidden="true"
        />

        <div>
          <p className="font-medium text-slate-300">
            Disponibilidade não consultada
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Selecione uma unidade e informe
            o período da reserva.
          </p>
        </div>
      </div>
    );
  }

  // Resultado da consulta

  const isAvailable = availability.available;

  const Icon = isAvailable
    ? CheckCircle
    : XCircle;

  const containerClass = isAvailable
    ? 'border-emerald-500/20 bg-emerald-500/5'
    : 'border-red-500/20 bg-red-500/5';

  const textClass = isAvailable
    ? 'text-emerald-400'
    : 'text-red-400';

  return (
    <div
      role="status"
      className={`
        rounded-xl border p-4
        ${containerClass}
      `}
    >
      <div className="flex items-start gap-3">

        <Icon
          size={22}
          aria-hidden="true"
          className={`
            mt-0.5 shrink-0
            ${textClass}
          `}
        />

        <div className="min-w-0 flex-1">

          <p className={`font-medium ${textClass}`}>
            {isAvailable
              ? 'Unidade disponível'
              : 'Unidade indisponível'}
          </p>

          <p className="mt-1 text-sm text-slate-300">
            {availability.message}
          </p>

          <dl
            className="
              mt-4 space-y-2 border-t
              border-slate-700/50 pt-3 text-sm
            "
          >
            <div className="flex flex-wrap gap-2">
              <dt className="text-slate-400">
                Unidade:
              </dt>

              <dd className="font-medium text-slate-200">
                {availability.spaceUnitName}
              </dd>
            </div>

            <div className="flex flex-wrap gap-2">
              <dt className="text-slate-400">
                Início:
              </dt>

              <dd className="text-slate-200">
                {formatDateTime(availability.startAt)}
              </dd>
            </div>

            <div className="flex flex-wrap gap-2">
              <dt className="text-slate-400">
                Término:
              </dt>

              <dd className="text-slate-200">
                {formatDateTime(availability.endAt)}
              </dd>
            </div>
          </dl>

          {isAvailable && (
            <p className="mt-3 text-xs text-slate-400">
              A disponibilidade será validada novamente
              ao salvar a reserva.
            </p>
          )}

        </div>
      </div>
    </div>
  );
}