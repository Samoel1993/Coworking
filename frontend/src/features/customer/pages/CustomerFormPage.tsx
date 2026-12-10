
import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import CustomerAddressSection from '../components/CustomerAddressSection';
import { customerService } from '../customerService';
import type { CustomerRequest } from '../types';

const customerSchema = z.object({
  customerType: z.enum(['PF', 'PJ']),
  fullName: z
    .string()
    .trim()
    .min(1, 'Informe o nome ou razão social.')
    .max(160, 'O nome deve ter no máximo 160 caracteres.'),
  documentNumber: z
    .string()
    .trim()
    .min(1, 'Informe o CPF ou CNPJ.')
    .max(18, 'O documento deve ter no máximo 18 caracteres.'),
  email: z
    .string()
    .trim()
    .email('Informe um e-mail válido.')
    .max(254, 'O e-mail deve ter no máximo 254 caracteres.')
    .or(z.literal('')),
  phone: z.string().max(30, 'O telefone deve ter no máximo 30 caracteres.'),
  notes: z.string(),
});

type CustomerFormData = z.infer<typeof customerSchema>;

export default function CustomerFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const queryClient = useQueryClient();

  const isEditing = Boolean(id);

  const {
    data: customer,
    isLoading: isLoadingCustomer,
    isError: isCustomerError,
  } = useQuery({
    queryKey: ['customers', id],
    queryFn: () => customerService.findById(id!),
    enabled: isEditing,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      customerType: 'PF',
      fullName: '',
      documentNumber: '',
      email: '',
      phone: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (customer) {
      reset({
        customerType: customer.customerType,
        fullName: customer.fullName,
        documentNumber: customer.documentNumber,
        email: customer.email ?? '',
        phone: customer.phone ?? '',
        notes: customer.notes ?? '',
      });
    }
  }, [customer, reset]);

  const saveMutation = useMutation({
    mutationFn: (data: CustomerRequest) =>
      isEditing
        ? customerService.update(id!, data)
        : customerService.create(data),

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['customers'] });
      navigate('/customers');
    },
  });

  function onSubmit(data: CustomerFormData) {
    const customerData: CustomerRequest = {
      customerType: data.customerType,
      fullName: data.fullName,
      documentNumber: data.documentNumber,
      email: data.email || null,
      phone: data.phone.trim() || null,
      notes: data.notes.trim() || null,
    };

    saveMutation.mutate(customerData);
  }

  const inputClass =
    'mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500';

  const labelClass = 'text-sm font-medium text-slate-300';

  if (isEditing && isLoadingCustomer) {
    return (
      <p className="py-12 text-center text-sm text-slate-400">
        Carregando dados do cliente...
      </p>
    );
  }

  if (isEditing && isCustomerError) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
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
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="mb-4 text-sm text-slate-400 transition hover:text-cyan-400"
        >
          ← Voltar para clientes
        </button>

        <h1 className="text-2xl font-bold text-white">
          {isEditing ? 'Editar cliente' : 'Novo cliente'}
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          {isEditing
            ? 'Atualize os dados do cliente.'
            : 'Preencha os dados para cadastrar um novo cliente.'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
      >
        <div>
          <label className={labelClass} htmlFor="customerType">
            Tipo de cliente
          </label>

          <select
            id="customerType"
            {...register('customerType')}
            className={inputClass}
          >
            <option value="PF">Pessoa física</option>
            <option value="PJ">Pessoa jurídica</option>
          </select>

          {errors.customerType && (
            <p className="mt-1 text-sm text-red-400">
              {errors.customerType.message}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass} htmlFor="fullName">
            Nome completo ou razão social
          </label>

          <input
            id="fullName"
            type="text"
            maxLength={160}
            {...register('fullName')}
            placeholder="Digite o nome do cliente"
            className={inputClass}
          />

          {errors.fullName && (
            <p className="mt-1 text-sm text-red-400">
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div>
          <label className={labelClass} htmlFor="documentNumber">
            CPF ou CNPJ
          </label>

          <input
            id="documentNumber"
            type="text"
            maxLength={18}
            {...register('documentNumber')}
            placeholder="Digite o documento"
            className={inputClass}
          />

          {errors.documentNumber && (
            <p className="mt-1 text-sm text-red-400">
              {errors.documentNumber.message}
            </p>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="email">
              E-mail
            </label>

            <input
              id="email"
              type="email"
              maxLength={254}
              {...register('email')}
              placeholder="cliente@email.com"
              className={inputClass}
            />

            {errors.email && (
              <p className="mt-1 text-sm text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="phone">
              Telefone
            </label>

            <input
              id="phone"
              type="text"
              maxLength={30}
              {...register('phone')}
              placeholder="(00) 00000-0000"
              className={inputClass}
            />

            {errors.phone && (
              <p className="mt-1 text-sm text-red-400">
                {errors.phone.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="notes">
            Observações
          </label>

          <textarea
            id="notes"
            rows={4}
            {...register('notes')}
            placeholder="Informações adicionais sobre o cliente"
            className={inputClass}
          />
        </div>

        {saveMutation.isError && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            Não foi possível salvar os dados do cliente. Verifique as informações e tente novamente.
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-800 pt-6">
          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saveMutation.isPending
              ? 'Salvando...'
              : isEditing
                ? 'Salvar alterações'
                : 'Cadastrar cliente'}
          </button>
        </div>
      </form>
          {isEditing && id && (
        <CustomerAddressSection customerId={id} />
      )}
    </div>
  );
}
