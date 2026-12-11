
import type {
  ReservationStatus,
  ReservationPricingType,
} from '../types';

import {
  formatDateBr,
  formatTimeBr,
  formatDateTimeBr,
} from '../../../utils/dateTime';

export const RESERVATION_STATUS_LABELS: Record<
  ReservationStatus,
  string
> = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmada',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
};

export const RESERVATION_PRICING_LABELS: Record<
  ReservationPricingType,
  string
> = {
  HOURLY: 'Por hora',
  DAILY: 'Por diária',
};

// Formatação monetária

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// Formatação brasileira de data e horário

export function formatDateTime(value: string): string {
  return formatDateTimeBr(value);
}

// Formatação brasileira de data

export function formatDate(value: string): string {
  return formatDateBr(value);
}

// Formatação de horário em 24 horas

export function formatTime(value: string): string {
  return formatTimeBr(value);
}

// Conversão para data e horário locais

export function toDateTimeLocal(value: string): string {
  const date = new Date(value);

  const pad = (number: number) =>
    String(number).padStart(2, '0');

  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Conversão para ISO 8601

export function toIsoDateTime(value: string): string {
  return new Date(value).toISOString();
}

// Cálculo da duração em horas

export function calculateDurationInHours(
  startAt: string,
  endAt: string,
): number {
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();

  return (end - start) / 3_600_000;
}

// Formatação da duração

export function formatDuration(
  startAt: string,
  endAt: string,
): string {
  const duration = calculateDurationInHours(
    startAt,
    endAt,
  );

  if (!Number.isFinite(duration) || duration <= 0) {
    return 'Período inválido';
  }

  const totalMinutes = Math.round(duration * 60);

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor(
    (totalMinutes % 1440) / 60,
  );
  const minutes = totalMinutes % 60;

  const parts: string[] = [];

  if (days > 0) {
    parts.push(`${days}d`);
  }

  if (hours > 0) {
    parts.push(`${hours}h`);
  }

  if (minutes > 0) {
    parts.push(`${minutes}min`);
  }

  return parts.join(' ') || 'Menos de 1min';
}

// Cálculo do valor estimado

export function calculateEstimatedAmount(
  startAt: string,
  endAt: string,
  pricingType: ReservationPricingType,
  unitPrice: number,
): number {
  const duration = calculateDurationInHours(
    startAt,
    endAt,
  );

  if (
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !Number.isFinite(unitPrice) ||
    unitPrice < 0
  ) {
    return 0;
  }

  const amount =
    pricingType === 'HOURLY'
      ? duration * unitPrice
      : Math.ceil(duration / 24) * unitPrice;

  return Math.round(amount * 100) / 100;
}
