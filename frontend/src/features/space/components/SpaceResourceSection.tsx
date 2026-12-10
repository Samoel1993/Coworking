
import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  Package,
  Plus,
  Pencil,
  Save,
  X,
} from 'lucide-react';

import { isAxiosError } from 'axios';

import { spaceService } from '../spaceService';
import type { SpaceResourceRequest } from '../types';

interface SpaceResourceSectionProps {
  spaceId: string;
}

export default function SpaceResourceSection({
  spaceId,
}: SpaceResourceSectionProps) {
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [resourceId, setResourceId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [isEditing, setIsEditing] = useState(false);
  const [formError, setFormError] = useState('');

  const resourcesQuery = useQuery({
    queryKey: ['resources', 'active'],
    queryFn: () => spaceService.findResources(true),
  });

  const associationsQuery = useQuery({
    queryKey: ['spaces', spaceId, 'resources'],
    queryFn: () =>
      spaceService.findSpaceResources(spaceId),
  });

  const resources = resourcesQuery.data ?? [];
  const associations = associationsQuery.data ?? [];

  const availableResources = resources.filter(
    (resource) =>
      !associations.some(
        (association) =>
          association.resourceId === resource.id,
      ),
  );

  const mutation = useMutation({
    mutationFn: (data: SpaceResourceRequest) =>
      spaceService.addOrUpdateSpaceResource(
        spaceId,
        data,
      ),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['spaces', spaceId, 'resources'],
      });

      closeForm();
    },
  });

  function openCreateForm() {
    mutation.reset();
    setResourceId('');
    setQuantity('1');
    setIsEditing(false);
    setFormError('');
    setShowForm(true);
  }

  function openEditForm(
    selectedResourceId: string,
    selectedQuantity: number,
  ) {
    mutation.reset();
    setResourceId(selectedResourceId);
    setQuantity(String(selectedQuantity));
    setIsEditing(true);
    setFormError('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setResourceId('');
    setQuantity('1');
    setIsEditing(false);
    setFormError('');
    mutation.reset();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setFormError('');

    if (!resourceId) {
      setFormError('Selecione um recurso.');
      return;
    }

    const parsedQuantity = Number(quantity);

    if (
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity < 1 ||
      parsedQuantity > 2147483647
    ) {
      setFormError(
        'Informe uma quantidade inteira válida, maior ou igual a 1.',
      );
      return;
    }

    if (
      !resources.some(
        (resource) => resource.id === resourceId,
      )
    ) {
      setFormError(
        'Não é possível associar ou alterar um recurso inativo.',
      );
      return;
    }

    mutation.mutate({
      resourceId,
      quantity: parsedQuantity,
    });
  }

  function getErrorMessage(): string {
    if (isAxiosError(mutation.error)) {
      const responseData = mutation.error.response?.data;

      if (typeof responseData?.message === 'string') {
        return responseData.message;
      }
    }

    return 'Não foi possível salvar a associação. Tente novamente.';
  }

  const isLoading =
    resourcesQuery.isLoading ||
    associationsQuery.isLoading;

  const isError =
    resourcesQuery.isError ||
    associationsQuery.isError;

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">

      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="rounded-lg bg-cyan-500/10 p-3 text-cyan-400">
            <Package size={22} />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Recursos associados
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Equipamentos e recursos disponíveis neste espaço.
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={openCreateForm}
          disabled={
            isLoading ||
            isError ||
            showForm ||
            mutation.isPending ||
            availableResources.length === 0
          }
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={17} />
          Associar recurso
        </button>

      </div>

      {/* Formulário */}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5 rounded-xl border border-slate-700 bg-slate-950/50 p-5"
        >

          <div className="flex items-center justify-between">

            <h3 className="font-semibold">
              {isEditing
                ? 'Alterar quantidade'
                : 'Nova associação'}
            </h3>

            <button
              type="button"
              aria-label="Fechar formulário"
              disabled={mutation.isPending}
              onClick={closeForm}
              className="text-slate-400 hover:text-white disabled:opacity-50"
            >
              <X size={20} />
            </button>

          </div>

          <div className="grid gap-4 md:grid-cols-2">

            {/* Recurso */}

            <div>
              <label
                htmlFor="associated-resource"
                className="mb-2 block text-sm font-medium"
              >
                Recurso *
              </label>

              <select
                id="associated-resource"
                value={resourceId}
                disabled={isEditing || mutation.isPending}
                onChange={(event) =>
                  setResourceId(event.target.value)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-500 disabled:opacity-50"
              >

                <option value="">
                  Selecione um recurso
                </option>

                {(isEditing
                  ? resources.filter(
                      (resource) =>
                        resource.id === resourceId,
                    )
                  : availableResources
                ).map((resource) => (
                  <option
                    key={resource.id}
                    value={resource.id}
                  >
                    {resource.name}
                  </option>
                ))}

              </select>
            </div>

            {/* Quantidade */}

            <div>
              <label
                htmlFor="resource-quantity"
                className="mb-2 block text-sm font-medium"
              >
                Quantidade *
              </label>

              <input
                id="resource-quantity"
                type="number"
                min={1}
                max={2147483647}
                step={1}
                value={quantity}
                disabled={mutation.isPending}
                onChange={(event) =>
                  setQuantity(event.target.value)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-500 disabled:opacity-50"
              />
            </div>

          </div>

          {/* Erros de validação */}

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {formError}
            </div>
          )}

          {/* Erros do backend */}

          {mutation.isError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
            >
              {getErrorMessage()}
            </div>
          )}

          {/* Botões */}

          <div className="flex flex-wrap justify-end gap-3">

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={closeForm}
              className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              <Save size={16} />

              {mutation.isPending
                ? 'Salvando...'
                : 'Salvar associação'}
            </button>

          </div>

        </form>
      )}

      {/* Listagem de recursos associados */}

      {isLoading ? (
        <div className="py-10 text-center text-sm text-slate-400">
          Carregando recursos...
        </div>
      ) : isError ? (
        <div className="py-10 text-center">

          <p className="text-sm text-red-400">
            Não foi possível carregar os recursos.
          </p>

          <button
            type="button"
            onClick={() => {
              resourcesQuery.refetch();
              associationsQuery.refetch();
            }}
            className="mt-3 text-sm text-cyan-400 hover:text-cyan-300"
          >
            Tentar novamente
          </button>

        </div>
      ) : associations.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-lg border border-dashed border-slate-700 py-10 text-center">

          <Package
            size={36}
            className="mb-3 text-slate-500"
          />

          <h3 className="font-medium text-slate-200">
            Nenhum recurso associado
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Associe equipamentos e recursos a este espaço.
          </p>

        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="border-b border-slate-700 text-slate-400">
              <tr>

                <th className="px-4 py-3 font-medium">
                  Recurso
                </th>

                <th className="px-4 py-3 font-medium">
                  Quantidade
                </th>

                <th className="px-4 py-3 font-medium">
                  Situação
                </th>

                <th className="px-4 py-3 font-medium">
                  Ações
                </th>

              </tr>
            </thead>

            <tbody>
              {associations.map((association) => {
                const isActive = resources.some(
                  (resource) =>
                    resource.id === association.resourceId,
                );

                return (
                  <tr
                    key={association.resourceId}
                    className="border-b border-slate-800 last:border-0 hover:bg-slate-800/30"
                  >

                    <td className="px-4 py-4">

                      <div className="flex items-center gap-3">

                        <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
                          <Package size={18} />
                        </div>

                        <span className="font-medium text-slate-200">
                          {association.resourceName}
                        </span>

                      </div>

                    </td>

                    <td className="px-4 py-4">

                      <span className="rounded-lg bg-slate-800 px-3 py-1 font-medium text-slate-200">
                        {association.quantity}
                      </span>

                    </td>

                    <td className="px-4 py-4">

                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          isActive
                            ? 'bg-green-500/10 text-green-400'
                            : 'bg-red-500/10 text-red-400'
                        }`}
                      >
                        {isActive ? 'Ativo' : 'Inativo'}
                      </span>

                    </td>

                    <td className="px-4 py-4">

                      <button
                        type="button"
                        disabled={
                          !isActive ||
                          showForm ||
                          mutation.isPending
                        }
                        onClick={() =>
                          openEditForm(
                            association.resourceId,
                            association.quantity,
                          )
                        }
                        className="flex items-center gap-2 text-blue-400 hover:text-blue-300 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Pencil size={15} />
                        Editar quantidade
                      </button>

                    </td>

                  </tr>
                );
              })}
            </tbody>

          </table>

        </div>
      )}

      {/* Aviso de disponibilidade */}

      {!isLoading &&
        !isError &&
        availableResources.length === 0 &&
        !showForm && (
          <div className="mt-5 rounded-lg border border-slate-700 bg-slate-950/50 p-3 text-sm text-slate-400">
            Não existem novos recursos ativos disponíveis para
            associação. Cadastre ou ative recursos no menu Recursos.
          </div>
        )}

    </section>
  );
}
