
import { useEffect, useState } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { MapPin, Plus, Pencil, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { customerService } from '../customerService';
import type {
  CustomerAddressRequest,
  CustomerAddressResponse,
} from '../types';

interface CustomerAddressSectionProps {
  customerId: string;
}

const addressSchema = z.object({
  postalCode: z.string().trim().regex(/^\d{8}$/, 'Informe um CEP com 8 números.'),
  street: z.string().trim().min(1, 'Informe o logradouro.').max(160),
  number: z.string().max(20),
  complement: z.string().max(100),
  neighborhood: z.string().max(100),
  city: z.string().trim().min(1, 'Informe a cidade.').max(100),
  state: z.string().trim().regex(/^[A-Za-z]{2}$/, 'Informe a UF com 2 letras.'),
  country: z.string().max(60),
  primary: z.boolean(),
});

type AddressFormData = z.infer<typeof addressSchema>;

const emptyAddress: AddressFormData = {
  postalCode: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  country: 'Brasil',
  primary: false,
};

export default function CustomerAddressSection({
  customerId,
}: CustomerAddressSectionProps) {
  const queryClient = useQueryClient();
  const [editingAddress, setEditingAddress] =
    useState<CustomerAddressResponse | null>(null);
  const [showForm, setShowForm] = useState(false);

  const {
    data: addresses = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['customers', customerId, 'addresses'],
    queryFn: () => customerService.findAddresses(customerId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: emptyAddress,
  });

  useEffect(() => {
    if (editingAddress) {
      reset({
        postalCode: editingAddress.postalCode,
        street: editingAddress.street,
        number: editingAddress.number ?? '',
        complement: editingAddress.complement ?? '',
        neighborhood: editingAddress.neighborhood ?? '',
        city: editingAddress.city,
        state: editingAddress.state,
        country: editingAddress.country ?? 'Brasil',
        primary: editingAddress.primary,
      });
    } else {
      reset(emptyAddress);
    }
  }, [editingAddress, reset]);

  const saveMutation = useMutation({
    mutationFn: (data: CustomerAddressRequest) =>
      editingAddress
        ? customerService.updateAddress(
            customerId,
            editingAddress.id,
            data,
          )
        : customerService.createAddress(customerId, data),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['customers', customerId, 'addresses'],
      });

      setEditingAddress(null);
      setShowForm(false);
      reset(emptyAddress);
    },
  });

  function startNewAddress() {
    setEditingAddress(null);
    setShowForm(true);
    reset(emptyAddress);
  }

  function startEditing(address: CustomerAddressResponse) {
    setEditingAddress(address);
    setShowForm(true);
  }

  function cancelForm() {
    setEditingAddress(null);
    setShowForm(false);
    reset(emptyAddress);
    saveMutation.reset();
  }

  function onSubmit(data: AddressFormData) {
    const addressData: CustomerAddressRequest = {
      postalCode: data.postalCode.replace(/\D/g, ''),
      street: data.street.trim(),
      number: data.number.trim() || null,
      complement: data.complement.trim() || null,
      neighborhood: data.neighborhood.trim() || null,
      city: data.city.trim(),
      state: data.state.trim().toUpperCase(),
      country: data.country.trim() || null,
      primary: data.primary,
    };

    saveMutation.mutate(addressData);
  }

  const inputClass =
    'mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500';

  const labelClass = 'text-sm font-medium text-slate-300';

  return (
    <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <MapPin className="text-cyan-400" size={22} />
            <h2 className="text-lg font-semibold text-white">
              Endereços
            </h2>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            Gerencie os endereços vinculados a este cliente.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={startNewAddress}
            className="flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Plus size={17} />
            Novo endereço
          </button>
        )}
      </div>

      {isLoading && (
        <p className="py-8 text-center text-sm text-slate-400">
          Carregando endereços...
        </p>
      )}

      {isError && (
        <p className="py-8 text-center text-sm text-red-400">
          Não foi possível carregar os endereços.
        </p>
      )}

      {!isLoading && !isError && addresses.length === 0 && !showForm && (
        <p className="py-8 text-center text-sm text-slate-400">
          Nenhum endereço cadastrado para este cliente.
        </p>
      )}

      {!isLoading && !isError && addresses.length > 0 && (
        <div className="mt-5 space-y-3">
          {addresses.map((address) => (
            <div
              key={address.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-slate-800 bg-slate-950 p-4 sm:flex-row sm:items-center"
            >
              <div>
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

                <p className="mt-1 text-sm text-slate-400">
                  {address.neighborhood ? `${address.neighborhood}, ` : ''}
                  {address.city} - {address.state}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  CEP: {address.postalCode}
                </p>
              </div>

              <button
                type="button"
                onClick={() => startEditing(address)}
                className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300"
              >
                <Pencil size={15} />
                Editar
              </button>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 space-y-5 border-t border-slate-800 pt-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">
              {editingAddress ? 'Editar endereço' : 'Novo endereço'}
            </h3>

            <button
              type="button"
              onClick={cancelForm}
              className="text-slate-400 hover:text-white"
              aria-label="Fechar formulário"
            >
              <X size={19} />
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="postalCode">
                CEP
              </label>
              <input
                id="postalCode"
                maxLength={8}
                {...register('postalCode')}
                placeholder="00000000"
                className={inputClass}
              />
              {errors.postalCode && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.postalCode.message}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass} htmlFor="street">
                Logradouro
              </label>
              <input
                id="street"
                maxLength={160}
                {...register('street')}
                placeholder="Rua, avenida..."
                className={inputClass}
              />
              {errors.street && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.street.message}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass} htmlFor="number">
                Número
              </label>
              <input
                id="number"
                maxLength={20}
                {...register('number')}
                placeholder="Número"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="complement">
                Complemento
              </label>
              <input
                id="complement"
                maxLength={100}
                {...register('complement')}
                placeholder="Apartamento, sala..."
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="neighborhood">
                Bairro
              </label>
              <input
                id="neighborhood"
                maxLength={100}
                {...register('neighborhood')}
                placeholder="Bairro"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="city">
                Cidade
              </label>
              <input
                id="city"
                maxLength={100}
                {...register('city')}
                placeholder="Cidade"
                className={inputClass}
              />
              {errors.city && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.city.message}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass} htmlFor="state">
                Estado (UF)
              </label>
              <input
                id="state"
                maxLength={2}
                {...register('state')}
                placeholder="SC"
                className={inputClass}
              />
              {errors.state && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.state.message}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass} htmlFor="country">
                País
              </label>
              <input
                id="country"
                maxLength={60}
                {...register('country')}
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              type="checkbox"
              {...register('primary')}
              className="h-4 w-4 accent-cyan-500"
            />
            Definir como endereço principal
          </label>

          {saveMutation.isError && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
              Não foi possível salvar o endereço. Verifique os dados e tente novamente.
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={cancelForm}
              className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saveMutation.isPending
                ? 'Salvando...'
                : editingAddress
                  ? 'Salvar alterações'
                  : 'Cadastrar endereço'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
