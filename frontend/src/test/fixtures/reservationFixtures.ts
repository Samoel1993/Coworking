
import type {
  AvailabilityRequest,
  AvailabilityResponse,
  ReservationRequest,
  ReservationResponse,
} from '../../features/reservation/types';

import { customerFixture } from './customerFixtures';
import {
  spaceFixture,
  spaceUnitFixture,
} from './spaceFixtures';

export const reservationConflictMessage =
  'Já existe uma reserva para esta unidade no período informado.';

export function createReservationPeriod() {
  const start = new Date();

  start.setDate(start.getDate() + 7);
  start.setHours(9, 0, 0, 0);

  const end = new Date(start);

  end.setHours(11, 0, 0, 0);

  return {
    startAt: start.toISOString(),
    endAt: end.toISOString(),
  };
}

export function createReservationRequestFixture(
  period = createReservationPeriod(),
): ReservationRequest {
  return {
    customerId: customerFixture.id,
    spaceUnitId: spaceUnitFixture.id,
    startAt: period.startAt,
    endAt: period.endAt,
    pricingType: 'HOURLY',
    notes: 'Teste automatizado de conflito de reserva.',
  };
}

export function createReservationResponseFixture(
  request = createReservationRequestFixture(),
): ReservationResponse {
  return {
    id: '55555555-5555-4555-8555-555555555555',

    customerId: customerFixture.id,
    customerName: customerFixture.fullName,

    spaceId: spaceFixture.id,
    spaceName: spaceFixture.name,

    spaceUnitId: spaceUnitFixture.id,
    spaceUnitName: spaceUnitFixture.name,

    startAt: request.startAt,
    endAt: request.endAt,

    status: 'PENDING',
    pricingType: request.pricingType,

    unitPrice: 100,
    totalAmount: 200,

    notes: request.notes,

    cancellationReason: null,
    cancelledAt: null,

    createdAt: '2026-01-01T12:00:00.000Z',
    updatedAt: '2026-01-01T12:00:00.000Z',
  };
}

export function createAvailabilityResponseFixture(
  request: AvailabilityRequest,
  available = true,
): AvailabilityResponse {
  return {
    spaceUnitId: request.spaceUnitId,
    spaceUnitName: spaceUnitFixture.name,

    startAt: request.startAt,
    endAt: request.endAt,

    available,

    message: available
      ? 'Unidade disponível para o período informado.'
      : reservationConflictMessage,
  };
}
