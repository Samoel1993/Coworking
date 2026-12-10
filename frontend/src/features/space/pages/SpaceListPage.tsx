
import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Eye,
  Power,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { spaceService } from '../spaceService';
import type { SpaceType } from '../types';

const spaceTypeLabels: Record<SpaceType, string> = {
  OFFICE: 'Escritório',
  MEETING_ROOM: 'Sala de reunião',
  COWORKING_AREA: 'Área de coworking',
  AUDITORIUM: 'Auditório',
  OTHER: 'Outro',
};

export default function SpaceListPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: spaces = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['spaces'],
    queryFn: () => spaceService.findAll(),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      active,
    }: {
      id: string;
      active: boolean;
    }) => spaceService.updateStatus(id, active),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
    },
  });

  const filteredSpaces = useMemo(() => {
    return spaces.filter((space) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        space.name.toLowerCase().includes(searchText) ||
        (space.description ?? '').toLowerCase().includes(searchText) ||
        (space.locationDescription ?? '').toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && space.active) ||
        (statusFilter === 'INACTIVE' && !space.active);

      return matchesSearch && matchesStatus;
    });
  }, [spaces, search, statusFilter]);

  const activeCount = spaces.filter((space) => space.active).length;
  const inactiveCount = spaces.length - activeCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Espaços
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Gerencie os ambientes do coworking.
          </p>
        </div>

        <button
          onClick={() => navigate('/spaces/new')}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
        >
          <Plus size={18} />
          Novo espaço
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Total de espaços</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {spaces.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Ativos</p>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Inativos</p>
          <p className="mt-2 text-2xl font-bold text-slate-400">
            {inactiveCount}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome, descrição ou localização..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="ALL">Todos os status</option>
            <option value="ACTIVE">Ativos</option>
            <option value="INACTIVE">Inativos</option>
          </select>

          <button
            onClick={() => refetch()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Carregando espaços...
          </div>
        ) : isError ? (
          <div className="p-10 text-center">
            <p className="text-sm text-red-400">
              Não foi possível carregar os espaços.
            </p>
            <button
              onClick={() => refetch()}
              className="mt-3 text-sm text-blue-400 hover:text-blue-300"
            >
              Tentar novamente
            </button>
          </div>
        ) : filteredSpaces.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <Building2 size={36} className="text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-300">
              Nenhum espaço encontrado
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Ajuste os filtros ou cadastre um novo espaço.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Espaço</th>
                  <th className="px-5 py-4 font-medium">Tipo</th>
                  <th className="px-5 py-4 font-medium">Localização</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Ações</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {filteredSpaces.map((space) => (
                  <tr
                    key={space.id}
                    className="transition hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">
                        {space.name}
                      </p>
                      <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                        {space.description || 'Sem descrição'}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {spaceTypeLabels[space.type]}
                    </td>

                    <td className="px-5 py-4 text-slate-400">
                      {space.locationDescription || 'Não informado'}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          space.active
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-700 text-slate-400'
                        }`}
                      >
                        {space.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          title="Visualizar"
                          onClick={() => navigate(`/spaces/${space.id}`)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Editar"
                          onClick={() => navigate(`/spaces/${space.id}/edit`)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title={space.active ? 'Inativar' : 'Ativar'}
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              id: space.id,
                              active: !space.active,
                            })
                          }
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white disabled:opacity-50"
                        >
                          <Power size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
