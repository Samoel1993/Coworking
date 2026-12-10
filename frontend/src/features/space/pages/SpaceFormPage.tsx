
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { spaceService } from '../spaceService';
import type { SpaceType } from '../types';

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do espaço').max(160),
  description: z.string().max(1000).nullable(),
  type: z.enum([
    'OFFICE',
    'MEETING_ROOM',
    'COWORKING_AREA',
    'AUDITORIUM',
    'OTHER',
  ]),
  locationDescription: z.string().max(255).nullable(),
});

type FormData = z.infer<typeof schema>;

const spaceTypes: { value: SpaceType; label: string }[] = [
  { value: 'OFFICE', label: 'Escritório' },
  { value: 'MEETING_ROOM', label: 'Sala de reunião' },
  { value: 'COWORKING_AREA', label: 'Área de coworking' },
  { value: 'AUDITORIUM', label: 'Auditório' },
  { value: 'OTHER', label: 'Outro' },
];

export default function SpaceFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      type: 'OFFICE',
      locationDescription: '',
    },
  });

  const {
    data: space,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['spaces', id],
    queryFn: () => spaceService.findById(id!),
    enabled: isEditing,
  });

  useEffect(() => {
    if (space) {
      reset({
        name: space.name,
        description: space.description ?? '',
        type: space.type,
        locationDescription: space.locationDescription ?? '',
      });
    }
  }, [space, reset]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload = {
        ...data,
        description: data.description?.trim() || null,
        locationDescription: data.locationDescription?.trim() || null,
      };

      return isEditing
        ? spaceService.update(id!, payload)
        : spaceService.create(payload);
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['spaces'] });
      navigate('/spaces');
    },
  });

  function onSubmit(data: FormData) {
    mutation.mutate(data);
  }

  if (isEditing && isLoading) {
    return (
      <div className="p-8 text-center text-slate-400">
        Carregando espaço...
      </div>
    );
  }

  if (isEditing && (isError || !space)) {
    return (
      <div className="rounded-xl border border-red-900 bg-red-950/30 p-6 text-red-300">
        Não foi possível carregar os dados do espaço.
        <button
          onClick={() => navigate('/spaces')}
          className="mt-3 block text-sm text-blue-400 hover:text-blue-300"
        >
          Voltar para espaços
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/spaces')}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft size={20} />
        </button>

        <div>
          <h1 className="text-2xl font-bold text-white">
            {isEditing ? 'Editar espaço' : 'Novo espaço'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Informe os dados do ambiente do coworking.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
      >
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Nome do espaço *
          </label>
          <input
            {...register('name')}
            placeholder="Ex.: Unidade Centro"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-400">
              {errors.name.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Tipo de espaço *
          </label>
          <select
            {...register('type')}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            {spaceTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {errors.type && (
            <p className="mt-1 text-xs text-red-400">
              {errors.type.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Descrição
          </label>
          <textarea
            {...register('description')}
            rows={4}
            placeholder="Descreva as características do espaço..."
            className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-400">
              {errors.description.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Localização
          </label>
          <input
            {...register('locationDescription')}
            placeholder="Ex.: Primeiro andar, bloco A"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
          />
          {errors.locationDescription && (
            <p className="mt-1 text-xs text-red-400">
              {errors.locationDescription.message}
            </p>
          )}
        </div>

        {mutation.isError && (
          <div className="rounded-lg border border-red-900 bg-red-950/30 p-3 text-sm text-red-300">
            Não foi possível salvar o espaço. Verifique os dados e tente novamente.
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
          <button
            type="button"
            onClick={() => navigate('/spaces')}
            className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={17} />
            {mutation.isPending ? 'Salvando...' : 'Salvar espaço'}
          </button>
        </div>
      </form>
    </div>
  );
}
