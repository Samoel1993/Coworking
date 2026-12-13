
import { http, HttpResponse } from 'msw';
import type { RequestHandler } from 'msw';

import { authUserFixture } from '../fixtures/authFixtures';
import { customersFixture } from '../fixtures/customerFixtures';

import {
  spaceFixture,
  spacesFixture,
  spaceUnitsFixture,
} from '../fixtures/spaceFixtures';

import {
  createAvailabilityResponseFixture,
} from '../fixtures/reservationFixtures';

import type {
  AvailabilityRequest,
} from '../../features/reservation/types';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8080/api'
).replace(/\/+$/, '');

export const handlers: RequestHandler[] = [
  // Usuario autenticado
  http.get(`${API_BASE_URL}/auth/me`, () => {
    return HttpResponse.json(authUserFixture);
  }),

  // Clientes
  http.get(`${API_BASE_URL}/customers`, () => {
    return HttpResponse.json(customersFixture);
  }),

  // Espacos
  http.get(`${API_BASE_URL}/spaces`, () => {
    return HttpResponse.json(spacesFixture);
  }),

  // Unidades do espaco
  http.get(
    `${API_BASE_URL}/spaces/:spaceId/units`,
    ({ params }) => {
      if (params.spaceId !== spaceFixture.id) {
        return HttpResponse.json(
          { message: 'Espaco nao encontrado.' },
          { status: 404 },
        );
      }

      return HttpResponse.json(spaceUnitsFixture);
    },
  ),

  // Disponibilidade inicial
  http.post(
    `${API_BASE_URL}/reservations/availability`,
    async ({ request }) => {
      const data =
        (await request.json()) as AvailabilityRequest;

      return HttpResponse.json(
        createAvailabilityResponseFixture(data, true),
      );
    },
  ),
];
