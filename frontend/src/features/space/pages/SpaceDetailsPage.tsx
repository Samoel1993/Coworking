
import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { useNavigate, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  Pencil,
  MapPin,
  Users,
} from 'lucide-react';

import SpaceResourceSection from '../components/SpaceResourceSection';
import { spaceService } from '../spaceService';
import type { SpaceUnitStatus } from '../types';

const spaceTypeLabels = {
  OFFICE: 'Escritório',
  MEETING_ROOM: 'Sala de reunião',
  COWORKING_AREA: 'Área de coworking',
  AUDITORIUM: 'Auditório',
  OTHER: 'Outro',
};

const unitStatusLabels = {
  AVAILABLE: 'Disponível',
  MAINTENANCE: 'Em manutenção',
  INACTIVE: 'Inativa',
};

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export default function SpaceDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const spaceQuery = useQuery({
    queryKey: ['spaces', id],
    queryFn: () => spaceService.findById(id!),
    enabled: Boolean(id),
  });

  const unitsQuery = useQuery({
    queryKey: ['spaces', id, 'units'],
    queryFn: () => spaceService.findUnits(id!),
    enabled: Boolean(id),
  });

  const unitStatusMutation = useMutation({
    mutationFn: ({
      unitId,
      status,
    }: {
      unitId: string;
      status: SpaceUnitStatus;
    }) => spaceService.updateUnitStatus(unitId, status),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['spaces', id, 'units'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['space-unit', variables.unitId],
        }),
      ]);
    },
  });

  const unitActiveMutation = useMutation({
    mutationFn: ({
      unitId,
      active,
    }: {
      unitId: string;
      active: boolean;
    }) => spaceService.updateUnitActive(unitId, active),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['spaces', id, 'units'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['space-unit', variables.unitId],
        }),
      ]);
    },
  });

  const isUpdatingUnit =
    unitStatusMutation.isPending ||
    unitActiveMutation.isPending;

  function handleUnitStatusChange(
    unitId: string,
    status: SpaceUnitStatus,
  ) {
    unitActiveMutation.reset();

    unitStatusMutation.mutate({
      unitId,
      status,
    });
  }

  function handleUnitActiveChange(
    unitId: string,
    active: boolean,
  ) {
    unitStatusMutation.reset();

    unitActiveMutation.mutate({
      unitId,
      active,
    });
  }

  if (
    spaceQuery.isLoading ||
    unitsQuery.isLoading
  ) {
    return (
      <div className="p-6 text-slate-300">
        Carregando informações do espaço...
      </div>
    );
  }

  if (
    spaceQuery.isError ||
    unitsQuery.isError ||
    !spaceQuery.data
  ) {
    return (
      <div className="p-6 text-red-400">
        Não foi possível carregar os dados do espaço.

        <button
          type="button"
          onClick={() => navigate('/spaces')}
          className="mt-4 block text-blue-400 hover:text-blue-300"
        >
          Voltar para espaços
        </button>
      </div>
    );
  }

  const space = spaceQuery.data;
  const units = unitsQuery.data ?? [];

  return (
    <div className="min-h-full bg-slate-950 p-6 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* Cabeçalho */}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate('/spaces')}
              className="mb-3 flex items-center gap-2 text-sm text-slate-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Voltar para espaços
            </button>

            <h1 className="text-2xl font-bold">
              {space.name}
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              {spaceTypeLabels[space.type]}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(`/spaces/${space.id}/edit`)
            }
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
          >
            <Pencil size={16} />
            Editar espaço
          </button>
        </div>

        {/* Dados do espaço */}

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 text-lg font-semibold">
            Dados do espaço
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm text-slate-400">
                Nome
              </p>

              <p className="mt-1">
                {space.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-400">
                Tipo
              </p>

              <p className="mt-1">
                {spaceTypeLabels[space.type]}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-400">
                Situação
              </p>

              <p
                className={`mt-1 ${
                  space.active
                    ? 'text-green-400'
                    : 'text-red-400'
                }`}
              >
                {space.active ? 'Ativo' : 'Inativo'}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-400">
                Localização
              </p>

              <p className="mt-1 flex items-center gap-2">
                <MapPin
                  size={16}
                  className="text-slate-400"
                />

                {space.locationDescription ||
                  'Não informada'}
              </p>
            </div>

            <div className="md:col-span-2">
              <p className="text-sm text-slate-400">
                Descrição
              </p>

              <p className="mt-1 whitespace-pre-wrap">
                {space.description ||
                  'Nenhuma descrição informada'}
              </p>
            </div>
          </div>
        </section>

        {/* Unidades */}

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Users size={19} />
              Unidades
            </h2>

            <button
              type="button"
              onClick={() =>
                navigate(`/spaces/${space.id}/units/new`)
              }
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
            >
              Nova unidade
            </button>
          </div>

          {(unitStatusMutation.isError ||
            unitActiveMutation.isError) && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
            >
              Não foi possível atualizar a unidade.
              Tente novamente.
            </p>
          )}

          {isUpdatingUnit && (
            <p className="mb-4 text-sm text-cyan-400">
              Atualizando unidade...
            </p>
          )}

          {units.length === 0 ? (
            <p className="text-sm text-slate-400">
              Nenhuma unidade cadastrada neste espaço.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="px-3 py-3">
                      Nome
                    </th>

                    <th className="px-3 py-3">
                      Capacidade
                    </th>

                    <th className="px-3 py-3">
                      Preço por hora
                    </th>

                    <th className="px-3 py-3">
                      Preço por dia
                    </th>

                    <th className="px-3 py-3">
                      Status
                    </th>

                    <th className="px-3 py-3">
                      Situação
                    </th>

                    <th className="px-3 py-3">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {units.map((unit) => (
                    <tr
                      key={unit.id}
                      className="border-b border-slate-800 last:border-0"
                    >
                      <td className="px-3 py-3">
                        <p className="font-medium">
                          {unit.name}
                        </p>

                        {unit.description && (
                          <p className="mt-1 text-xs text-slate-400">
                            {unit.description}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        {unit.capacity} pessoas
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        {currencyFormatter.format(
                          unit.hourlyPrice,
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        {currencyFormatter.format(
                          unit.dailyPrice,
                        )}
                      </td>

                      <td className="px-3 py-3">
                        <select
                          aria-label={`Status de ${unit.name}`}
                          value={unit.status}
                          disabled={
                            isUpdatingUnit || !unit.active
                          }
                          onChange={(event) =>
                            handleUnitStatusChange(
                              unit.id,
                              event.target.value as SpaceUnitStatus,
                            )
                          }
                          className={`rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-50 ${
                            unit.status === 'AVAILABLE'
                              ? 'text-green-400'
                              : unit.status === 'MAINTENANCE'
                                ? 'text-yellow-400'
                                : 'text-red-400'
                          }`}
                        >
                          <option value="AVAILABLE">
                            {unitStatusLabels.AVAILABLE}
                          </option>

                          <option value="MAINTENANCE">
                            {unitStatusLabels.MAINTENANCE}
                          </option>

                          <option value="INACTIVE">
                            {unitStatusLabels.INACTIVE}
                          </option>
                        </select>
                      </td>

                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                            unit.active
                              ? 'bg-green-500/10 text-green-400'
                              : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          {unit.active
                            ? 'Ativa'
                            : 'Inativa'}
                        </span>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            disabled={isUpdatingUnit}
                            onClick={() =>
                              navigate(
                                `/spaces/${space.id}/units/${unit.id}/edit`,
                              )
                            }
                            className="text-blue-400 hover:text-blue-300 disabled:opacity-50"
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            disabled={isUpdatingUnit}
                            onClick={() =>
                              handleUnitActiveChange(
                                unit.id,
                                !unit.active,
                              )
                            }
                            className={`text-sm disabled:opacity-50 ${
                              unit.active
                                ? 'text-red-400 hover:text-red-300'
                                : 'text-green-400 hover:text-green-300'
                            }`}
                          >
                            {unit.active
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
        </section>

        {/* Recursos associados */}

        <SpaceResourceSection spaceId={space.id} />

      </div>
    </div>
  );
}