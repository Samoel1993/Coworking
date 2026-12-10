
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Users,
  UserPlus,
  RefreshCw,
  Pencil,
  Eye,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { customerService } from '../customerService';
import type { CustomerResponse } from '../types';

export default function CustomerListPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: customers = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['customers'],
    queryFn: customerService.findAll,
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      active,
    }: {
      id: string;
      active: boolean;
    }) => customerService.updateStatus(id, active),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const filteredCustomers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return customers.filter((customer: CustomerResponse) => {
      const matchesSearch =
        customer.fullName.toLowerCase().includes(normalizedSearch) ||
        customer.documentNumber.includes(normalizedSearch);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && customer.active) ||
        (statusFilter === 'INACTIVE' && !customer.active);

      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  function handleStatusChange(customer: CustomerResponse) {
    const action = customer.active ? 'inativar' : 'ativar';

    if (!window.confirm(`Deseja realmente ${action} este cliente?`)) {
      return;
    }

    statusMutation.mutate({
      id: customer.id,
      active: !customer.active,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <Users className="text-cyan-400" size={28} />

            <h1 className="text-2xl font-bold">
              Clientes
            </h1>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            Consulte e gerencie os clientes cadastrados.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/customers/new')}
          className="flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
        >
          <UserPlus size={18} />
          Novo cliente
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Total de clientes
          </p>

          <p className="mt-2 text-2xl font-bold">
            {customers.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Clientes ativos
          </p>

          <p className="mt-2 text-2xl font-bold text-emerald-400">
            {customers.filter((customer) => customer.active).length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Clientes inativos
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-400">
            {customers.filter((customer) => !customer.active).length}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Pesquisar por nome, CPF ou CNPJ..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-cyan-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
          >
            <option value="ALL">Todos os clientes</option>
            <option value="ACTIVE">Somente ativos</option>
            <option value="INACTIVE">Somente inativos</option>
          </select>

          <button
            type="button"
            onClick={() => void refetch()}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw size={17} />
            Atualizar
          </button>
        </div>

        {isLoading && (
          <p className="py-12 text-center text-sm text-slate-400">
            Carregando clientes...
          </p>
        )}

        {isError && (
          <div className="py-12 text-center">
            <p className="text-sm text-red-400">
              Não foi possível carregar os clientes.
            </p>

            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 text-sm text-cyan-400 hover:underline"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {!isLoading && !isError && filteredCustomers.length === 0 && (
          <p className="py-12 text-center text-sm text-slate-400">
            Nenhum cliente encontrado.
          </p>
        )}

        {!isLoading && !isError && filteredCustomers.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="px-4 py-3 font-medium">Cliente</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Documento</th>
                  <th className="px-4 py-3 font-medium">E-mail</th>
                  <th className="px-4 py-3 font-medium">Situação</th>
                  <th className="px-4 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-slate-800/70 hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-4 font-medium text-white">
                      {customer.fullName}
                    </td>

                    <td className="px-4 py-4 text-slate-300">
                      {customer.customerType === 'PF'
                        ? 'Pessoa física'
                        : 'Pessoa jurídica'}
                    </td>

                    <td className="px-4 py-4 text-slate-300">
                      {customer.documentNumber}
                    </td>

                    <td className="px-4 py-4 text-slate-400">
                      {customer.email || '-'}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          customer.active
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-700 text-slate-400'
                        }`}
                      >
                        {customer.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${customer.id}`)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                        >
                          <Eye size={14} />
                          Visualizar
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/customers/${customer.id}/edit`)
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                        >
                          <Pencil size={14} />
                          Editar
                        </button>

                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() => handleStatusChange(customer)}
                          className="text-xs font-medium text-slate-400 hover:text-white disabled:opacity-50"
                        >
                          {customer.active ? 'Inativar' : 'Ativar'}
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
