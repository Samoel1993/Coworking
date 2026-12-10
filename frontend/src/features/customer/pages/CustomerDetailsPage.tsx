
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  UserRound,
  MapPin,
  Mail,
  Phone,
  FileText,
} from 'lucide-react';

import { customerService } from '../customerService';

export default function CustomerDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    data: customer,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['customers', id],
    queryFn: () => customerService.findById(id!),
    enabled: Boolean(id),
  });

  const {
    data: addresses = [],
    isLoading: isLoadingAddresses,
  } = useQuery({
    queryKey: ['customers', id, 'addresses'],
    queryFn: () => customerService.findAddresses(id!),
    enabled: Boolean(id) && Boolean(customer),
  });

  if (isLoading) {
    return (
      <div className="min-h-full bg-slate-950 p-6">
        <p className="py-12 text-center text-sm text-slate-400">
          Carregando dados do cliente...
        </p>
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="min-h-full bg-slate-950 p-6">
        <div className="mx-auto max-w-5xl rounded-xl border border-slate-800 bg-slate-900 p-6">
          <p className="text-sm text-red-400">
            Não foi possível carregar os dados do cliente.
          </p>

          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="mt-4 text-sm text-cyan-400 hover:underline"
          >
            Voltar para clientes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-950 p-6 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* Cabeçalho */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <button
              type="button"
              onClick={() => navigate('/customers')}
              className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-cyan-400"
            >
              <ArrowLeft size={16} />
              Voltar para clientes
            </button>

            <div className="flex items-center gap-3">
              <UserRound className="text-cyan-400" size={28} />

              <h1 className="text-2xl font-bold text-white">
                Detalhes do cliente
              </h1>
            </div>

            <p className="mt-2 text-sm text-slate-400">
              Consulte os dados cadastrais e os endereços vinculados.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/customers/${customer.id}/edit`)}
            className="flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <Pencil size={17} />
            Editar cliente
          </button>
        </div>

        {/* Dados cadastrais */}
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">
              Dados cadastrais
            </h2>

            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                customer.active
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-slate-700 text-slate-400'
              }`}
            >
              {customer.active ? 'Ativo' : 'Inativo'}
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">
                Nome ou razão social
              </p>
              <p className="mt-1 font-medium text-white">
                {customer.fullName}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Tipo de cliente
              </p>
              <p className="mt-1 text-slate-300">
                {customer.customerType === 'PF'
                  ? 'Pessoa física'
                  : 'Pessoa jurídica'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                CPF ou CNPJ
              </p>
              <p className="mt-1 text-slate-300">
                {customer.documentNumber}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Mail size={14} />
                E-mail
              </div>
              <p className="mt-1 text-slate-300">
                {customer.email || 'Não informado'}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Phone size={14} />
                Telefone
              </div>
              <p className="mt-1 text-slate-300">
                {customer.phone || 'Não informado'}
              </p>
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <FileText size={14} />
                Observações
              </div>
              <p className="mt-1 whitespace-pre-wrap text-slate-300">
                {customer.notes || 'Nenhuma observação cadastrada.'}
              </p>
            </div>
          </div>
        </section>

        {/* Endereços */}
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-6 flex items-center gap-3">
            <MapPin className="text-cyan-400" size={22} />
            <h2 className="text-lg font-semibold text-white">
              Endereços
            </h2>
          </div>

          {isLoadingAddresses && (
            <p className="text-sm text-slate-400">
              Carregando endereços...
            </p>
          )}

          {!isLoadingAddresses && addresses.length === 0 && (
            <p className="text-sm text-slate-400">
              Nenhum endereço cadastrado para este cliente.
            </p>
          )}

          {!isLoadingAddresses && addresses.length > 0 && (
            <div className="space-y-3">
              {addresses.map((address) => (
                <div
                  key={address.id}
                  className="rounded-lg border border-slate-800 bg-slate-950 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-white">
                      {address.street}, {address.number || 'S/N'}
                    </p>

                    {address.primary && (
                      <span className="rounded-full bg-cyan-500/10 px-2 py-1 text-xs text-cyan-400">
                        Principal
                      </span>
                    )}
                  </div>

                  {address.complement && (
                    <p className="mt-1 text-sm text-slate-400">
                      {address.complement}
                    </p>
                  )}

                  <p className="mt-1 text-sm text-slate-400">
                    {address.neighborhood
                      ? `${address.neighborhood}, `
                      : ''}
                    {address.city} - {address.state}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    CEP: {address.postalCode}
                    {address.country ? ` | ${address.country}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
