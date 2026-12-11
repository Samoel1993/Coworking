
import { useEffect, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';

import {
  brDateToIso,
  isoDateToBr,
  maskBrDate,
} from '../../utils/dateTime';

interface DateInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

const DEFAULT_FIELD_CLASS = `
  w-full rounded-lg border border-slate-700
  bg-slate-950 px-4 py-3 text-sm text-slate-200
  outline-none focus:border-cyan-500
  disabled:cursor-not-allowed disabled:opacity-50
`;

export default function DateInput({
  id,
  value,
  onChange,
  onBlur,
  min,
  max,
  disabled = false,
  required = false,
  className = DEFAULT_FIELD_CLASS,
}: DateInputProps) {
  const [displayValue, setDisplayValue] = useState(
    isoDateToBr(value),
  );

  const [touched, setTouched] = useState(false);

  const calendarRef = useRef<HTMLInputElement>(null);

  const lastEmittedValue = useRef(value);

  useEffect(() => {
    if (value !== lastEmittedValue.current) {
      lastEmittedValue.current = value;
      setDisplayValue(isoDateToBr(value));
      setTouched(false);
    }
  }, [value]);

  const isoDate = brDateToIso(displayValue);

  const belowMinimum = Boolean(
    isoDate && min && isoDate < min,
  );

  const aboveMaximum = Boolean(
    isoDate && max && isoDate > max,
  );

  const invalidDate = Boolean(
    displayValue && !isoDate,
  );

  const errorMessage =
    touched && invalidDate
      ? 'Informe uma data válida no formato dd/mm/aaaa.'
      : touched && belowMinimum
        ? `A data mínima é ${isoDateToBr(min!)}.`
        : touched && aboveMaximum
          ? `A data máxima é ${isoDateToBr(max!)}.`
          : touched && required && !displayValue
            ? 'A data é obrigatória.'
            : '';

  function emitValue(nextValue: string) {
    lastEmittedValue.current = nextValue;
    onChange(nextValue);
  }

  function handleTextChange(rawValue: string) {
    const maskedValue = maskBrDate(rawValue);

    setDisplayValue(maskedValue);

    const parsedValue = brDateToIso(maskedValue);

    emitValue(parsedValue);
  }

  function handleCalendarChange(nextValue: string) {
    setDisplayValue(isoDateToBr(nextValue));
    setTouched(true);
    emitValue(nextValue);
    onBlur?.();
  }

  function handleBlur() {
    setTouched(true);
    onBlur?.();
  }

  function openCalendar() {
    const calendar = calendarRef.current;

    if (!calendar || disabled) {
      return;
    }

    try {
      if (typeof calendar.showPicker === 'function') {
        calendar.showPicker();
      } else {
        calendar.focus();
        calendar.click();
      }
    } catch {
      calendar.focus();
      calendar.click();
    }
  }

  return (
    <div className="space-y-1">
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="dd/mm/aaaa"
          maxLength={10}
          value={displayValue}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={
            errorMessage ? `${id}-error` : undefined
          }
          onChange={(event) =>
            handleTextChange(event.target.value)
          }
          onBlur={handleBlur}
          className={`
            ${className}
            pr-12
            tabular-nums
            ${
              errorMessage
                ? 'border-red-500 focus:border-red-500'
                : ''
            }
          `}
        />

        <button
          type="button"
          disabled={disabled}
          onClick={openCalendar}
          aria-label="Abrir calendário"
          title="Selecionar data"
          className="
            absolute right-3 top-1/2
            flex h-8 w-8 -translate-y-1/2
            items-center justify-center
            rounded-md text-slate-400
            transition-colors
            hover:bg-slate-800 hover:text-cyan-400
            focus:outline-none focus:ring-2
            focus:ring-cyan-500
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <CalendarDays size={19} />
        </button>

        <input
          ref={calendarRef}
          type="date"
          value={isoDate}
          min={min}
          max={max}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) =>
            handleCalendarChange(event.target.value)
          }
          className="
            pointer-events-none absolute
            bottom-0 right-0 h-px w-px
            opacity-0 [color-scheme:dark]
          "
        />
      </div>

      {errorMessage && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm text-red-400"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
