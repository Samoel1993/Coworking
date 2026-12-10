
import { useEffect } from 'react';

import {
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import {
  ArrowLeft,
  Save,
  Package,
} from 'lucide-react';

import { isAxiosError } from 'axios';

import { spaceService } from '../spaceService';
import type { ResourceRequest } from '../types';

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome do recurso é obrigatório'),

  description: z
    .string()
    .max(500, 'A descrição deve ter no máximo 500 caracteres')
    .optional(),
});

type FormData = z.infer<typeof schema>;

export default function ResourceFormPage() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isEditing = Boolean(id);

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
    },
  });

  const resourceQuery = useQuery({
    queryKey: ['resource', id],

    queryFn: () =>
      spaceService.findResourceById(id!),

    enabled: isEditing,
  });

  useEffect(() => {
    if (resourceQuery.data) {
      reset({
        name: resourceQuery.data.name,
        description: resourceQuery.data.description ?? '',
      });
    }
  }, [resourceQuery.data, reset]);

  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload: ResourceRequest = {
        name: data.name.trim(),
        description: data.description?.trim() || null,
      };

      if (isEditing) {
        return spaceService.updateResource(id!, payload);
      }

      return spaceService.createResource(payload);
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['resources'],
        }),

        queryClient.invalidateQueries({
          queryKey: ['resource', id],
        }),

        queryClient.invalidateQueries({
          queryKey: ['spaces'],
        }),
      ]);

      navigate('/resources');
    },
  });

  function onSubmit(data: FormData) {
    mutation.mutate(data);
  }

  function getErrorMessage(): string {
    if (isAxiosError(mutation.error)) {
      const responseData = mutation.error.response?.data;

      if (typeof responseData?.message === 'string') {
        return responseData.message;
      }

      if (mutation.error.response?.status === 409) {
        return 'Já existe um recurso cadastrado com esse nome.';
      }

      if (mutation.error.response?.status === 400) {
        return 'Verifique os dados informados.';
      }
    }

    return 'Não foi possível salvar o recurso. Tente novamente.';
  }

  if (isEditing && resourceQuery.isLoading) {
    return (
      <div className="p-6 text-slate-300">
        Carregando recurso...
      </div>
    );
  }

  if (
    isEditing &&
    (resourceQuery.isError || !resourceQuery.data)
  ) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-red-400">
          Não foi possível carregar o recurso.
        </p>

        <button
          type="button"
          onClick={() => navigate('/resources')}
          className="text-sm text-cyan-400 hover:text-cyan-300"
        >
          Voltar para recursos
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-950 p-6 text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">

        {/* Cabeçalho */}

        <div>
          <button
            type="button"
            onClick={() => navigate('/resources')}
            className="mb-3 flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Voltar para recursos
          </button>

          <h1 className="text-2xl font-bold">
            {isEditing ? 'Editar recurso' : 'Novo recurso'}
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Preencha as informações do recurso.
          </p>
        </div>

        {/* Formulário */}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6"
        >

          <div className="flex items-center gap-3 border-b border-slate-800 pb-5">

            <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
              <Package size={24} />
            </div>

            <div>
              <h2 className="font-semibold">
                Dados do recurso
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Informações utilizadas na associação aos espaços.
              </p>
            </div>

          </div>

          {/* Nome */}

          <div>
            <label
              htmlFor="resource-name"
              className="mb-2 block text-sm font-medium"
            >
              Nome do recurso *
            </label>

            <input
              id="resource-name"
              type="text"
              {...register('name')}
              disabled={mutation.isPending}
              placeholder="Ex.: Projetor multimídia"
              className={`w-full rounded-lg border bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-500 disabled:opacity-50 ${
                errors.name
                  ? 'border-red-500'
                  : 'border-slate-700'
              }`}
            />

            {errors.name && (
              <p className="mt-2 text-sm text-red-400">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Descrição */}

          <div>
            <label
              htmlFor="resource-description"
              className="mb-2 block text-sm font-medium"
            >
              Descrição
            </label>

            <textarea
              id="resource-description"
              {...register('description')}
              rows={5}
              maxLength={500}
              disabled={mutation.isPending}
              placeholder="Descreva as características do recurso..."
              className={`w-full resize-y rounded-lg border bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-500 disabled:opacity-50 ${
                errors.description
                  ? 'border-red-500'
                  : 'border-slate-700'
              }`}
            />

            {errors.description ? (
              <p className="mt-2 text-sm text-red-400">
                {errors.description.message}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Máximo de 500 caracteres.
              </p>
            )}
          </div>

          {/* Situação atual */}

          {isEditing && resourceQuery.data && (
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">

              <p className="mb-2 text-sm text-slate-400">
                Situação atual
              </p>

              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                  resourceQuery.data.active
                    ? 'bg-green-500/10 text-green-400'
                    : 'bg-red-500/10 text-red-400'
                }`}
              >
                {resourceQuery.data.active
                  ? 'Ativo'
                  : 'Inativo'}
              </span>

              <p className="mt-3 text-xs text-slate-500">
                A situação pode ser alterada na listagem de recursos.
              </p>

            </div>
          )}

          {/* Mensagem de erro */}

          {mutation.isError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
            >
              {getErrorMessage()}
            </div>
          )}

          {/* Botões */}

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => navigate('/resources')}
              className="rounded-lg border border-slate-700 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-5 py-3 text-sm font-medium text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={17} />

              {mutation.isPending
                ? 'Salvando...'
                : 'Salvar recurso'}
            </button>

          </div>

        </form>

      </div>
    </div>
  );
}
