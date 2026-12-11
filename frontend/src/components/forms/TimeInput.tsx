
import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

import {
  isValidTime,
  maskTime,
} from '../../utils/dateTime';

interface TimeInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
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

export default function TimeInput({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  required = false,
  className = DEFAULT_FIELD_CLASS,
}: TimeInputProps) {
  const [displayValue, setDisplayValue] = useState(
    isValidTime(value) ? value : '',
  );

  const [touched, setTouched] = useState(false);

  const lastEmittedValue = useRef(value);

  useEffect(() => {
    if (value !== lastEmittedValue.current) {
      lastEmittedValue.current = value;

      setDisplayValue(
        isValidTime(value) ? value : '',
      );

      setTouched(false);
    }
  }, [value]);

  const invalidTime = Boolean(
    displayValue && !isValidTime(displayValue),
  );

  const errorMessage =
    touched && invalidTime
      ? 'Informe um horário válido entre 00:00 e 23:59.'
      : touched && required && !displayValue
        ? 'O horário é obrigatório.'
        : '';

  function emitValue(nextValue: string) {
    lastEmittedValue.current = nextValue;
    onChange(nextValue);
  }

  function handleTextChange(rawValue: string) {
    const maskedValue = maskTime(rawValue);

    setDisplayValue(maskedValue);

    emitValue(
      isValidTime(maskedValue)
        ? maskedValue
        : '',
    );
  }

  function handleBlur() {
    setTouched(true);
    onBlur?.();
  }

  return (
    <div className="space-y-1">
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="hh:mm"
          maxLength={5}
          value={displayValue}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={
            errorMessage
              ? `${id}-error`
              : undefined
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

        <Clock
          size={19}
          aria-hidden="true"
          className="
            pointer-events-none absolute
            right-4 top-1/2
            -translate-y-1/2
            text-slate-400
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
