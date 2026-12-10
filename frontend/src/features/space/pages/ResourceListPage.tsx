
import { useMemo, useState } from 'react';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  Search,
  Package,
  Plus,
  Pencil,
  RefreshCw,
  CheckCircle,
  XCircle,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import { spaceService } from '../spaceService';

export default function ResourceListPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: resources = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['resources'],
    queryFn: () => spaceService.findResources(),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      active,
    }: {
      id: string;
      active: boolean;
    }) => spaceService.updateResourceStatus(id, active),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['resources'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['resource', variables.id],
        }),
      ]);
    },
  });

  const filteredResources = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesSearch =
        resource.name.toLowerCase().includes(normalizedSearch) ||
        (resource.description ?? '')
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && resource.active) ||
        (statusFilter === 'INACTIVE' && !resource.active);

      return matchesSearch && matchesStatus;
    });
  }, [resources, search, statusFilter]);

  const totalResources = resources.length;

  const activeResources = resources.filter(
    (resource) => resource.active,
  ).length;

  const inactiveResources = totalResources - activeResources;

  return (
    <div className="space-y-6">

      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            Recursos
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Gerencie os equipamentos e recursos disponíveis nos espaços.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/resources/new')}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-cyan-500"
        >
          <Plus size={18} />
          Novo recurso
        </button>
      </div>

      {/* Indicadores */}

      <div className="grid gap-4 md:grid-cols-3">

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">
                Total de recursos
              </p>

              <p className="mt-2 text-3xl font-bold">
                {totalResources}
              </p>
            </div>

            <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
              <Package size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">
                Recursos ativos
              </p>

              <p className="mt-2 text-3xl font-bold text-green-400">
                {activeResources}
              </p>
            </div>

            <div className="rounded-xl bg-green-500/10 p-3 text-green-400">
              <CheckCircle size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">
                Recursos inativos
              </p>

              <p className="mt-2 text-3xl font-bold text-red-400">
                {inactiveResources}
              </p>
            </div>

            <div className="rounded-xl bg-red-500/10 p-3 text-red-400">
              <XCircle size={24} />
            </div>
          </div>
        </div>

      </div>

      {/* Listagem */}

      <section className="rounded-xl border border-slate-800 bg-slate-900">

        {/* Filtros */}

        <div className="flex flex-wrap items-center gap-4 border-b border-slate-800 p-5">

          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              aria-label="Pesquisar recursos"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Pesquisar por nome ou descrição..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-slate-200 outline-none focus:border-cyan-500"
            />
          </div>

          <select
            aria-label="Filtrar recursos por situação"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-500"
          >
            <option value="ALL">
              Todas as situações
            </option>

            <option value="ACTIVE">
              Ativos
            </option>

            <option value="INACTIVE">
              Inativos
            </option>
          </select>

          <button
            type="button"
            title="Atualizar listagem"
            aria-label="Atualizar listagem"
            disabled={isFetching}
            onClick={() => refetch()}
            className="rounded-lg border border-slate-700 p-3 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={isFetching ? 'animate-spin' : ''}
            />
          </button>

        </div>

        {/* Tratamento de erros */}

        {statusMutation.isError && (
          <div
            role="alert"
            className="m-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
          >
            Não foi possível alterar a situação do recurso.
            Tente novamente.
          </div>
        )}

        {isLoading ? (
          <div className="p-10 text-center text-slate-400">
            Carregando recursos...
          </div>
        ) : isError ? (
          <div className="p-10 text-center">
            <p className="text-red-400">
              Não foi possível carregar os recursos.
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 text-sm text-cyan-400 hover:text-cyan-300"
            >
              Tentar novamente
            </button>
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">

            <div className="mb-4 rounded-full bg-slate-800 p-4 text-slate-500">
              <Package size={32} />
            </div>

            <h3 className="font-medium text-slate-200">
              Nenhum recurso encontrado
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Cadastre um recurso ou altere os filtros da pesquisa.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="border-b border-slate-800 bg-slate-950/50 text-slate-400">
                <tr>
                  <th className="px-5 py-4 font-medium">
                    Nome
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Descrição
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Situação
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Data de cadastro
                  </th>

                  <th className="px-5 py-4 font-medium">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredResources.map((resource) => (
                  <tr
                    key={resource.id}
                    className="border-b border-slate-800 transition last:border-0 hover:bg-slate-800/30"
                  >

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">

                        <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
                          <Package size={18} />
                        </div>

                        <span className="font-medium text-slate-100">
                          {resource.name}
                        </span>

                      </div>
                    </td>

                    <td className="max-w-xs px-5 py-4 text-slate-400">
                      {resource.description || 'Não informada'}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          resource.active
                            ? 'bg-green-500/10 text-green-400'
                            : 'bg-red-500/10 text-red-400'
                        }`}
                      >
                        {resource.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                      {new Date(
                        resource.createdAt,
                      ).toLocaleDateString('pt-BR')}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">

                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/resources/${resource.id}/edit`)
                          }
                          className="flex items-center gap-1 text-blue-400 hover:text-blue-300"
                        >
                          <Pencil size={15} />
                          Editar
                        </button>

                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              id: resource.id,
                              active: !resource.active,
                            })
                          }
                          className={`disabled:opacity-50 ${
                            resource.active
                              ? 'text-red-400 hover:text-red-300'
                              : 'text-green-400 hover:text-green-300'
                          }`}
                        >
                          {resource.active
                            ? 'Inativar'
                            : 'Ativar'}
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

        {/* Rodapé */}

        {!isLoading && !isError && (
          <div className="border-t border-slate-800 px-5 py-4 text-sm text-slate-400">
            Exibindo {filteredResources.length} de {totalResources} recursos.
          </div>
        )}

      </section>

    </div>
  );
}
