export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED';

export type ReservationPricingType =
  | 'HOURLY'
  | 'DAILY';

export interface ReservationRequest {
  customerId: string;
  spaceUnitId: string;
  startAt: string;
  endAt: string;
  pricingType: ReservationPricingType;
  notes: string | null;
}

export interface ReservationResponse {
  id: string;

  customerId: string;
  customerName: string;

  spaceId: string;
  spaceName: string;

  spaceUnitId: string;
  spaceUnitName: string;

  startAt: string;
  endAt: string;

  status: ReservationStatus;
  pricingType: ReservationPricingType;

  unitPrice: number;
  totalAmount: number;

  notes: string | null;

  cancellationReason: string | null;
  cancelledAt: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface ReservationCancellationRequest {
  reason: string;
}

export interface AvailabilityRequest {
  spaceUnitId: string;
  startAt: string;
  endAt: string;
  reservationId?: string | null;
}

export interface AvailabilityResponse {
  spaceUnitId: string;
  spaceUnitName: string;
  startAt: string;
  endAt: string;
  available: boolean;
  message: string;
}

export interface ReservationFilters {
  search: string;
  status: ReservationStatus | 'ALL';
  customerId: string;
  spaceId: string;
  spaceUnitId: string;
  startAt: string;
  endAt: string;
}