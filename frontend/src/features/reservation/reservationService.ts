import { api } from '../../services/api';
import type {
  ReservationRequest,
  ReservationResponse,
  ReservationStatus,
  ReservationCancellationRequest,
  AvailabilityRequest,
  AvailabilityResponse,
} from './types';

const BASE_URL = '/reservations';

export const reservationService = {

  // ==========================================
  // CONSULTAS
  // ==========================================

  async findAll(): Promise<ReservationResponse[]> {
    const response = await api.get<ReservationResponse[]>(
      BASE_URL,
    );

    return response.data;
  },

  async findById(
    id: string,
  ): Promise<ReservationResponse> {
    const response = await api.get<ReservationResponse>(
      `${BASE_URL}/${id}`,
    );

    return response.data;
  },

  async findByCustomer(
    customerId: string,
  ): Promise<ReservationResponse[]> {
    const response = await api.get<ReservationResponse[]>(
      `${BASE_URL}/customer/${customerId}`,
    );

    return response.data;
  },

  async findBySpaceUnit(
    spaceUnitId: string,
  ): Promise<ReservationResponse[]> {
    const response = await api.get<ReservationResponse[]>(
      `${BASE_URL}/space-unit/${spaceUnitId}`,
    );

    return response.data;
  },

  async findByStatus(
    status: ReservationStatus,
  ): Promise<ReservationResponse[]> {
    const response = await api.get<ReservationResponse[]>(
      `${BASE_URL}/status/${status}`,
    );

    return response.data;
  },

  async findByPeriod(
    startAt: string,
    endAt: string,
  ): Promise<ReservationResponse[]> {
    const response = await api.get<ReservationResponse[]>(
      `${BASE_URL}/period`,
      {
        params: {
          startAt,
          endAt,
        },
      },
    );

    return response.data;
  },

  // ==========================================
  // CRIACAO E EDICAO
  // ==========================================

  async create(
    data: ReservationRequest,
  ): Promise<ReservationResponse> {
    const response = await api.post<ReservationResponse>(
      BASE_URL,
      data,
    );

    return response.data;
  },

  async update(
    id: string,
    data: ReservationRequest,
  ): Promise<ReservationResponse> {
    const response = await api.put<ReservationResponse>(
      `${BASE_URL}/${id}`,
      data,
    );

    return response.data;
  },

  // ==========================================
  // OPERACOES DE STATUS
  // ==========================================

  async confirm(
    id: string,
  ): Promise<ReservationResponse> {
    const response = await api.patch<ReservationResponse>(
      `${BASE_URL}/${id}/confirm`,
    );

    return response.data;
  },

  async complete(
    id: string,
  ): Promise<ReservationResponse> {
    const response = await api.patch<ReservationResponse>(
      `${BASE_URL}/${id}/complete`,
    );

    return response.data;
  },

  async cancel(
    id: string,
    data: ReservationCancellationRequest,
  ): Promise<ReservationResponse> {
    const response = await api.patch<ReservationResponse>(
      `${BASE_URL}/${id}/cancel`,
      data,
    );

    return response.data;
  },

  // ==========================================
  // DISPONIBILIDADE
  // ==========================================

  async checkAvailability(
    data: AvailabilityRequest,
  ): Promise<AvailabilityResponse> {
    const response = await api.post<AvailabilityResponse>(
      `${BASE_URL}/availability`,
      data,
    );

    return response.data;
  },
};