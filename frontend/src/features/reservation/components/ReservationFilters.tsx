import { useState } from 'react';
import DateInput from '../../../components/forms/DateInput';

import {
  Search,
  ListFilter,
  RotateCcw,
} from 'lucide-react';

import type {
  ReservationFilters as ReservationFiltersValue,
  ReservationStatus,
} from '../types';

import {
  RESERVATION_STATUS_LABELS,
} from '../utils/reservationUtils';

interface FilterOption {
  id: string;
  name: string;
}

interface SpaceUnitFilterOption extends FilterOption {
  spaceId: string;
}

interface ReservationFiltersProps {
  filters: ReservationFiltersValue;

  customers: FilterOption[];
  spaces: FilterOption[];
  spaceUnits: SpaceUnitFilterOption[];

  onChange: (filters: ReservationFiltersValue) => void;
}

export const DEFAULT_RESERVATION_FILTERS: ReservationFiltersValue = {
  search: '',
  status: 'ALL',
  customerId: '',
  spaceId: '',
  spaceUnitId: '',
  startAt: '',
  endAt: '',
};

const FIELD_CLASS = `
  w-full rounded-lg border border-slate-700
  bg-slate-950 px-3 py-2.5 text-sm text-slate-200
  outline-none transition-colors
  focus:border-cyan-500
  focus:ring-1 focus:ring-cyan-500
`;

const LABEL_CLASS = `
  mb-1.5 block text-sm font-medium text-slate-300
`;

const STATUS_OPTIONS: ReservationStatus[] = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
];

export default function ReservationFilters({
  filters,
  customers,
  spaces,
  spaceUnits,
  onChange,
}: ReservationFiltersProps) {
  const [dateResetKey, setDateResetKey] = useState(0);
  const [dateEdited, setDateEdited] = useState(false);

  function updateFilter<
    K extends keyof ReservationFiltersValue
  >(
    field: K,
    value: ReservationFiltersValue[K],
  ) {
    onChange({
      ...filters,
      [field]: value,
    });
  }

  function handleSpaceChange(spaceId: string) {
    onChange({
      ...filters,
      spaceId,
      spaceUnitId: '',
    });
  }

  function clearFilters() {
    setDateResetKey((key) => key + 1);
    setDateEdited(false);
    onChange({
      ...DEFAULT_RESERVATION_FILTERS,
    });
  }

  const filteredUnits = filters.spaceId
    ? spaceUnits.filter(
        (unit) => unit.spaceId === filters.spaceId,
      )
    : spaceUnits;

  const invalidPeriod = Boolean(
    filters.startAt &&
    filters.endAt &&
    filters.endAt < filters.startAt,
  );

  const hasActiveFilters =
    dateEdited ||
    filters.search !== '' ||
    filters.status !== 'ALL' ||
    filters.customerId !== '' ||
    filters.spaceId !== '' ||
    filters.spaceUnitId !== '' ||
    filters.startAt !== '' ||
    filters.endAt !== '';

  return (
    <section
      className="
        rounded-xl border border-slate-800
        bg-slate-900 p-5
      "
    >
      <div
        className="
          mb-5 flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <div className="flex items-center gap-2">
          <ListFilter
            size={20}
            className="text-cyan-400"
          />

          <h2 className="font-semibold text-slate-100">
            Filtros de reservas
          </h2>
        </div>

        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
          className="
            inline-flex items-center gap-2
            rounded-lg border border-slate-700
            px-3 py-2 text-sm text-slate-300
            transition-colors
            hover:bg-slate-800
            disabled:cursor-not-allowed
            disabled:opacity-40
          "
        >
          <RotateCcw size={16} />

          Limpar filtros
        </button>
      </div>

      <div className="mb-4">
        <label
          htmlFor="reservation-search"
          className={LABEL_CLASS}
        >
          Pesquisar
        </label>

        <div className="relative">
          <Search
            size={18}
            className="
              pointer-events-none absolute
              left-3 top-1/2 -translate-y-1/2
              text-slate-500
            "
          />

          <input
            id="reservation-search"
            type="search"
            value={filters.search}
            onChange={(event) =>
              updateFilter(
                'search',
                event.target.value,
              )
            }
            placeholder="Cliente, espaço ou unidade..."
            className={`${FIELD_CLASS} pl-10`}
          />
        </div>
      </div>

      <div
        className="
          grid grid-cols-1 gap-4
          sm:grid-cols-2 xl:grid-cols-3
        "
      >
        <div>
          <label
            htmlFor="reservation-status"
            className={LABEL_CLASS}
          >
            Status
          </label>

          <select
            id="reservation-status"
            value={filters.status}
            onChange={(event) =>
              updateFilter(
                'status',
                event.target.value as
                  ReservationFiltersValue['status'],
              )
            }
            className={FIELD_CLASS}
          >
            <option value="ALL">
              Todos os status
            </option>

            {STATUS_OPTIONS.map((status) => (
              <option
                key={status}
                value={status}
              >
                {RESERVATION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="reservation-customer"
            className={LABEL_CLASS}
          >
            Cliente
          </label>

          <select
            id="reservation-customer"
            value={filters.customerId}
            onChange={(event) =>
              updateFilter(
                'customerId',
                event.target.value,
              )
            }
            className={FIELD_CLASS}
          >
            <option value="">
              Todos os clientes
            </option>

            {customers.map((customer) => (
              <option
                key={customer.id}
                value={customer.id}
              >
                {customer.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="reservation-space"
            className={LABEL_CLASS}
          >
            Espaço
          </label>

          <select
            id="reservation-space"
            value={filters.spaceId}
            onChange={(event) =>
              handleSpaceChange(event.target.value)
            }
            className={FIELD_CLASS}
          >
            <option value="">
              Todos os espaços
            </option>

            {spaces.map((space) => (
              <option
                key={space.id}
                value={space.id}
              >
                {space.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="reservation-unit"
            className={LABEL_CLASS}
          >
            Unidade
          </label>

          <select
            id="reservation-unit"
            value={filters.spaceUnitId}
            onChange={(event) =>
              updateFilter(
                'spaceUnitId',
                event.target.value,
              )
            }
            className={FIELD_CLASS}
          >
            <option value="">
              Todas as unidades
            </option>

            {filteredUnits.map((unit) => (
              <option
                key={unit.id}
                value={unit.id}
              >
                {unit.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="reservation-start"
            className={LABEL_CLASS}
          >
            Data inicial
          </label>

          <DateInput
            key={`start-${dateResetKey}`}
            id="reservation-start"
            value={filters.startAt}
            max={filters.endAt || undefined}
            onChange={(value) => {
              setDateEdited(true);
              updateFilter('startAt', value);
            }}
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="reservation-end"
            className={LABEL_CLASS}
          >
            Data final
          </label>

          <DateInput
            key={`end-${dateResetKey}`}
            id="reservation-end"
            value={filters.endAt}
            min={filters.startAt || undefined}
            onChange={(value) => {
              setDateEdited(true);
              updateFilter('endAt', value);
            }}
            className={FIELD_CLASS}
          />
        </div>
      </div>

      {invalidPeriod && (
        <p
          role="alert"
          className="mt-3 text-sm text-red-400"
        >
          A data final não pode ser anterior
          à data inicial.
        </p>
      )}
    </section>
  );
}
