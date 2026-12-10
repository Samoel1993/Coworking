
import { Navigate, Route, Routes } from 'react-router-dom';

// Autenticação
import { useAuth } from '../features/auth/AuthContext';
import LoginPage from '../features/auth/LoginPage';
import ProtectedRoute from '../features/auth/ProtectedRoute';

// Clientes
import CustomerDetailsPage from '../features/customer/pages/CustomerDetailsPage';
import CustomerListPage from '../features/customer/pages/CustomerListPage';
import CustomerFormPage from '../features/customer/pages/CustomerFormPage';

// Espaços
import SpaceListPage from '../features/space/pages/SpaceListPage';
import SpaceFormPage from '../features/space/pages/SpaceFormPage';
import SpaceDetailsPage from '../features/space/pages/SpaceDetailsPage';

// Unidades
import SpaceUnitFormPage from '../features/space/pages/SpaceUnitFormPage';

// Recursos
import ResourceListPage from '../features/space/pages/ResourceListPage';
import ResourceFormPage from '../features/space/pages/ResourceFormPage';

// Reservas
import ReservationListPage from '../features/reservation/pages/ReservationListPage';
import ReservationFormPage from '../features/reservation/pages/ReservationFormPage';
import ReservationDetailsPage from '../features/reservation/pages/ReservationDetailsPage';
import ReservationCalendarPage from '../features/reservation/pages/ReservationCalendarPage';

// Layout
import AppLayout from './AppLayout';

export default function AppRoutes() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Carregando aplicação...
      </div>
    );
  }

  return (
    <Routes>

      {/* Autenticação */}

      <Route
        path="/login"
        element={
          isAuthenticated
            ? <Navigate to="/" replace />
            : <LoginPage />
        }
      />

      {/* Rotas protegidas */}

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>

          {/* Visão geral */}

          <Route
            index
            element={
              <div>
                <h1 className="text-2xl font-bold">
                  Visão geral
                </h1>

                <p className="mt-2 text-slate-400">
                  Painel inicial do Coworking Manager.
                </p>
              </div>
            }
          />

          {/* Clientes */}

          <Route
            path="customers"
            element={<CustomerListPage />}
          />

          <Route
            path="customers/new"
            element={<CustomerFormPage />}
          />

          <Route
            path="customers/:id"
            element={<CustomerDetailsPage />}
          />

          <Route
            path="customers/:id/edit"
            element={<CustomerFormPage />}
          />

          {/* Espaços */}

          <Route
            path="spaces"
            element={<SpaceListPage />}
          />

          <Route
            path="spaces/new"
            element={<SpaceFormPage />}
          />

          <Route
            path="spaces/:id"
            element={<SpaceDetailsPage />}
          />

          <Route
            path="spaces/:id/edit"
            element={<SpaceFormPage />}
          />

          {/* Unidades */}

          <Route
            path="spaces/:id/units/new"
            element={<SpaceUnitFormPage />}
          />

          <Route
            path="spaces/:id/units/:unitId/edit"
            element={<SpaceUnitFormPage />}
          />

          {/* Recursos */}

          <Route
            path="resources"
            element={<ResourceListPage />}
          />

          <Route
            path="resources/new"
            element={<ResourceFormPage />}
          />

          <Route
            path="resources/:id/edit"
            element={<ResourceFormPage />}
          />

          {/* Reservas */}

          <Route
            path="reservations"
            element={<ReservationListPage />}
          />

          <Route
            path="reservations/new"
            element={<ReservationFormPage />}
          />

          <Route
            path="reservations/calendar"
            element={<ReservationCalendarPage />}
          />

          <Route
            path="reservations/:id"
            element={<ReservationDetailsPage />}
          />

          <Route
            path="reservations/:id/edit"
            element={<ReservationFormPage />}
          />

        </Route>
      </Route>

      {/* Rota não encontrada */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}
