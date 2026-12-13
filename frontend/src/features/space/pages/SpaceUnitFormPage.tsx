
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Save } from 'lucide-react';

import { spaceService } from '../spaceService';

const schema = z.object({
  name: z.string().trim().min(2, 'Informe um nome com pelo menos 2 caracteres'),
  description: z.string().optional(),
  capacity: z.coerce.number().int().min(1, 'A capacidade mínima é 1 pessoa'),
  hourlyPrice: z.coerce.number().min(0, 'O preço não pode ser negativo'),
  dailyPrice: z.coerce.number().min(0, 'O preço não pode ser negativo'),
});

type FormInput = z.input<typeof schema>;
type FormData = z.output<typeof schema>;

export default function SpaceUnitFormPage() {
  const { id, unitId } = useParams<{
    id: string;
    unitId?: string;
  }>();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isEditing = Boolean(unitId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      capacity: 1,
      hourlyPrice: 0,
      dailyPrice: 0,
    },
  });

  const unitQuery = useQuery({
    queryKey: ['space-unit', unitId],
    queryFn: () => spaceService.findUnitById(unitId!),
    enabled: isEditing,
  });

  useEffect(() => {
    if (unitQuery.data) {
      reset({
        name: unitQuery.data.name,
        description: unitQuery.data.description ?? '',
        capacity: unitQuery.data.capacity,
        hourlyPrice: unitQuery.data.hourlyPrice,
        dailyPrice: unitQuery.data.dailyPrice,
      });
    }
  }, [unitQuery.data, reset]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload = {
        name: data.name,
        description: data.description?.trim() || null,
        capacity: data.capacity,
        hourlyPrice: data.hourlyPrice,
        dailyPrice: data.dailyPrice,
      };

      if (isEditing) {
        return spaceService.updateUnit(unitId!, payload);
      }

      return spaceService.createUnit(id!, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['spaces', id, 'units'],
      });

      await queryClient.invalidateQueries({
        queryKey: ['space-unit', unitId],
      });

      navigate(`/spaces/${id}`);
    },
  });

  function onSubmit(data: FormData) {
    mutation.mutate(data);
  }

  if (isEditing && unitQuery.isLoading) {
    return (
      <div className="p-6 text-slate-300">
        Carregando unidade...
      </div>
    );
  }

  if (isEditing && (unitQuery.isError || !unitQuery.data)) {
    return (
      <div className="p-6 text-red-400">
        Não foi possível carregar a unidade.
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-950 p-6 text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <button
            type="button"
            onClick={() => navigate(`/spaces/${id}`)}
            className="mb-3 flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Voltar para o espaço
          </button>

          <h1 className="text-2xl font-bold">
            {isEditing ? 'Editar unidade' : 'Nova unidade'}
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Preencha as informações da unidade.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
        >
          <div>
            <label className="mb-2 block text-sm font-medium">
              Nome da unidade *
            </label>

            <input
              {...register('name')}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-cyan-500"
              placeholder="Ex.: Sala de reunião grande"
            />

            {errors.name && (
              <p className="mt-1 text-sm text-red-400">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Descrição
            </label>

            <textarea
              {...register('description')}
              rows={3}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-cyan-500"
              placeholder="Descreva as características da unidade"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Capacidade de pessoas *
            </label>

            <input
              type="number"
              min="1"
              {...register('capacity')}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-cyan-500"
            />

            {errors.capacity && (
              <p className="mt-1 text-sm text-red-400">
                {errors.capacity.message}
              </p>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Preço por hora (R$) *
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                {...register('hourlyPrice')}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-cyan-500"
              />

              {errors.hourlyPrice && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.hourlyPrice.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Preço por dia (R$) *
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                {...register('dailyPrice')}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-cyan-500"
              />

              {errors.dailyPrice && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.dailyPrice.message}
                </p>
              )}
            </div>
          </div>

          {mutation.isError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
              Não foi possível salvar a unidade. Verifique se o nome já está cadastrado.
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={() => navigate(`/spaces/${id}`)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-5 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              <Save size={16} />
              {mutation.isPending ? 'Salvando...' : 'Salvar unidade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
