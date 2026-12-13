
import { describe, expect, it } from 'vitest';

import {
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';

import { http, HttpResponse } from 'msw';

import { AuthProvider } from '../../auth/AuthContext';
import { authStorage } from '../../auth/authStorage';

import { server } from '../../../test/mocks/server';
import { API_BASE_URL } from '../../../test/mocks/handlers';

import {
  authTokenFixture,
} from '../../../test/fixtures/authFixtures';

import {
  customerFixture,
} from '../../../test/fixtures/customerFixtures';

import {
  spaceFixture,
  spaceUnitFixture,
} from '../../../test/fixtures/spaceFixtures';

import {
  createReservationPeriod,
  createReservationRequestFixture,
  createAvailabilityResponseFixture,
  reservationConflictMessage,
} from '../../../test/fixtures/reservationFixtures';

import type {
  AvailabilityRequest,
  ReservationRequest,
} from '../types';

import ReservationFormPage from './ReservationFormPage';

function CurrentLocation() {
  const location = useLocation();

  return (
    <output data-testid="current-location">
      {location.pathname}
    </output>
  );
}

function formatInputDate(value: string): string {
  const date = new Date(value);

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

describe('ReservationFormPage - conflito HTTP 409', () => {
  it(
    'deve preservar o formulario e bloquear a gravacao apos um conflito',
    async () => {
      const user = userEvent.setup();

      const period = createReservationPeriod();

      const expectedRequest =
        createReservationRequestFixture(period);

      const notes = expectedRequest.notes ?? '';

      const availabilityRequests: AvailabilityRequest[] = [];

      const creationRequests: ReservationRequest[] = [];

      let conflictOccurred = false;

      server.use(
        http.post(
          `${API_BASE_URL}/reservations/availability`,
          async ({ request }) => {
            const data =
              (await request.json()) as AvailabilityRequest;

            availabilityRequests.push(data);

            return HttpResponse.json(
              createAvailabilityResponseFixture(
                data,
                !conflictOccurred,
              ),
            );
          },
        ),

        http.post(
          `${API_BASE_URL}/reservations`,
          async ({ request }) => {
            const data =
              (await request.json()) as ReservationRequest;

            creationRequests.push(data);

            conflictOccurred = true;

            return HttpResponse.json(
              {
                timestamp: new Date().toISOString(),
                status: 409,
                error: 'Conflict',
                message: reservationConflictMessage,
                path: '/api/reservations',
              },
              {
                status: 409,
              },
            );
          },
        ),
      );

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
            gcTime: Infinity,
          },
          mutations: {
            retry: false,
          },
        },
      });

      authStorage.setToken(authTokenFixture);

      const view = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter
            initialEntries={['/reservations/new']}
          >
            <AuthProvider>
              <CurrentLocation />

              <Routes>
                <Route
                  path="/reservations/new"
                  element={<ReservationFormPage />}
                />

                <Route
                  path="/reservations/:id"
                  element={<h1>Detalhes da reserva</h1>}
                />
              </Routes>
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>,
      );

      try {
        // 1. Aguardar o carregamento do formulario

        expect(
          await screen.findByRole('heading', {
            name: 'Nova reserva',
          }),
        ).toBeInTheDocument();

        // 2. Selecionar cliente

        const customerSelect = screen.getByRole(
          'combobox',
          { name: /Cliente \*/i },
        );

        await user.selectOptions(
          customerSelect,
          customerFixture.id,
        );

        // 3. Selecionar espaco

        const spaceSelect = screen.getByRole(
          'combobox',
          { name: /Espaço \*/i },
        );

        await user.selectOptions(
          spaceSelect,
          spaceFixture.id,
        );

        // 4. Aguardar e selecionar unidade

        await screen.findByRole('option', {
          name: spaceUnitFixture.name,
        });

        const unitSelect = screen.getByRole(
          'combobox',
          { name: /Unidade \*/i },
        );

        await user.selectOptions(
          unitSelect,
          spaceUnitFixture.id,
        );

        // 5. Preencher o periodo da reserva

        const startGroup = screen.getByRole(
          'group',
          { name: /Data e horário inicial/i },
        );

        const endGroup = screen.getByRole(
          'group',
          { name: /Data e horário final/i },
        );

        const startDateInput = within(
          startGroup,
        ).getByPlaceholderText('dd/mm/aaaa');

        const startTimeInput = within(
          startGroup,
        ).getByPlaceholderText('hh:mm');

        const endDateInput = within(
          endGroup,
        ).getByPlaceholderText('dd/mm/aaaa');

        const endTimeInput = within(
          endGroup,
        ).getByPlaceholderText('hh:mm');

        const startDate = formatInputDate(
          period.startAt,
        );

        const endDate = formatInputDate(
          period.endAt,
        );

        await user.type(
          startDateInput,
          startDate.replace(/\D/g, ''),
        );

        await user.type(startTimeInput, '0900');

        await user.type(
          endDateInput,
          endDate.replace(/\D/g, ''),
        );

        await user.type(endTimeInput, '1100');

        // 6. Selecionar o tipo de cobranca

        const hourlyRadio = screen.getByRole(
          'radio',
          { name: /Por hora/i },
        );

        await user.click(hourlyRadio);

        // 7. Preencher observacoes

        const notesInput = screen.getByRole(
          'textbox',
          { name: 'Observações' },
        );

        await user.type(notesInput, notes);

        // 8. Aguardar disponibilidade positiva

        expect(
          await screen.findByText(
            'Unidade disponível',
            { exact: true },
            { timeout: 4000 },
          ),
        ).toBeInTheDocument();

        const saveButton = await screen.findByRole(
          'button',
          { name: 'Salvar reserva' },
        );

        await waitFor(() => {
          expect(saveButton).toBeEnabled();
        });

        expect(availabilityRequests.length)
          .toBeGreaterThan(0);

        expect(creationRequests).toHaveLength(0);

        const availabilityCountBeforeConflict =
          availabilityRequests.length;

        // 9. Enviar a reserva e receber HTTP 409

        await user.click(saveButton);

        await waitFor(() => {
          expect(creationRequests).toHaveLength(1);
        });

        expect(creationRequests[0]).toEqual(
          expectedRequest,
        );

        // 10. Validar mensagem de conflito

        const conflictAlert = await screen.findByRole(
          'alert',
          {},
          { timeout: 4000 },
        );

        expect(conflictAlert).toHaveTextContent(
          reservationConflictMessage,
        );

        // 11. Aguardar nova consulta de disponibilidade

        expect(
          await screen.findByText(
            'Unidade indisponível',
            { exact: true },
            { timeout: 4000 },
          ),
        ).toBeInTheDocument();

        expect(availabilityRequests.length)
          .toBeGreaterThan(
            availabilityCountBeforeConflict,
          );

        expect(
          availabilityRequests[
            availabilityRequests.length - 1
          ],
        ).toEqual({
          spaceUnitId: spaceUnitFixture.id,
          startAt: period.startAt,
          endAt: period.endAt,
          reservationId: null,
        });

        // 12. Confirmar que os dados foram preservados

        expect(customerSelect).toHaveValue(
          customerFixture.id,
        );

        expect(spaceSelect).toHaveValue(
          spaceFixture.id,
        );

        expect(unitSelect).toHaveValue(
          spaceUnitFixture.id,
        );

        expect(startDateInput).toHaveValue(startDate);
        expect(startTimeInput).toHaveValue('09:00');

        expect(endDateInput).toHaveValue(endDate);
        expect(endTimeInput).toHaveValue('11:00');

        expect(hourlyRadio).toBeChecked();
        expect(notesInput).toHaveValue(notes);

        // 13. Confirmar bloqueio de nova gravacao

        const disabledSaveButton =
          screen.getByRole('button', {
            name: 'Salvar reserva',
          });

        expect(disabledSaveButton).toBeDisabled();

        await user.click(disabledSaveButton);

        expect(creationRequests).toHaveLength(1);

        // 14. Confirmar permanencia no formulario

        expect(
          screen.getByTestId('current-location'),
        ).toHaveTextContent('/reservations/new');

        expect(
          screen.getByRole('heading', {
            name: 'Nova reserva',
          }),
        ).toBeInTheDocument();

        expect(
          screen.queryByRole('heading', {
            name: 'Detalhes da reserva',
          }),
        ).not.toBeInTheDocument();

      } finally {
        view.unmount();
        queryClient.clear();
      }
    },
    15000,
  );
});
