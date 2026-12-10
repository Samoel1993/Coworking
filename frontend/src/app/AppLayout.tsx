
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import {
  Building2,
  LayoutDashboard,
  LogOut,
  UserRound,
  Users,
  DoorOpen,
  Package,
  CalendarDays,
  CalendarRange,
} from 'lucide-react';

import { useAuth } from '../features/auth/AuthContext';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
      isActive
        ? 'bg-cyan-500/10 text-cyan-400'
        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">

      {/* Menu lateral */}

      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900">

        {/* Identidade do sistema */}

        <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
            <Building2 size={24} />
          </div>

          <div>
            <h1 className="font-bold">
              Coworking Manager
            </h1>

            <p className="text-xs text-slate-400">
              Gestão de espaços
            </p>
          </div>
        </div>

        {/* Navegação */}

        <nav className="flex-1 space-y-2 p-4">

          {/* Principal */}

          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Principal
          </p>

          <NavLink
            to="/"
            end
            className={linkClass}
          >
            <LayoutDashboard size={19} />
            Visão geral
          </NavLink>

          {/* Cadastros */}

          <p className="mb-3 mt-8 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Cadastros
          </p>

          <NavLink
            to="/customers"
            className={linkClass}
          >
            <Users size={19} />
            Clientes
          </NavLink>

          <NavLink
            to="/spaces"
            className={linkClass}
          >
            <DoorOpen size={19} />
            Espaços
          </NavLink>

          <NavLink
            to="/resources"
            className={linkClass}
          >
            <Package size={19} />
            Recursos
          </NavLink>

          {/* Operações */}

          <p className="mb-3 mt-8 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Operações
          </p>

          <NavLink
            to="/reservations"
            end
            className={linkClass}
          >
            <CalendarDays size={19} />
            Reservas
          </NavLink>

          <NavLink
            to="/reservations/calendar"
            className={linkClass}
          >
            <CalendarRange size={19} />
            Calendário
          </NavLink>

        </nav>

        {/* Usuário autenticado */}

        <div className="border-t border-slate-800 p-4">
          <div className="mb-4 flex items-center gap-3 px-2">

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-300">
              <UserRound size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {user?.fullName}
              </p>

              <p className="text-xs text-slate-400">
                {user?.role}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={19} />
            Sair do sistema
          </button>
        </div>

      </aside>

      {/* Conteúdo principal */}

      <main className="min-w-0 flex-1">

        <header className="flex h-20 items-center justify-between border-b border-slate-800 px-8">
          <div>
            <h2 className="text-lg font-semibold">
              Painel administrativo
            </h2>

            <p className="text-sm text-slate-400">
              Bem-vindo ao Coworking Manager.
            </p>
          </div>
        </header>

        <div className="p-8">
          <Outlet />
        </div>

      </main>

    </div>
  );
}

//jshell> var managerHash = encoder.encode("SENHA_TEMPORARIA_GERENTE");
//managerHash ==> "$2a$10$3WJ1A9WUmxOUXriXVOmdae5W/6t6Wu3ZcOF.GdSETMftPKQuexPlm"  $2a$10$3WJ1A9WUmxOUXriXVOmdae5W/6t6Wu3ZcOF.GdSETMftPKQuexPlm

//jshell> var employeeHash = encoder.encode("SENHA_TEMPORARIA_FUNCIONARIO");
//employeeHash ==> "$2a$10$eRbdVrAIvKoyW2GcRqTSrO87PDij76BXwjpT3XU3scLjtj.Pc.US."